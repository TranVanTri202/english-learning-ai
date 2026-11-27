import { BadRequestException, Injectable } from "@nestjs/common";
import { lookup } from "dns/promises";
import { createWriteStream } from "fs";
import { isIP } from "net";
import { Readable } from "stream";
import { pipeline } from "stream/promises";

@Injectable()
export class UrlSecurityService {
  isPrivateOrReservedIp(ip: string): boolean {
    const version = isIP(ip);
    if (version === 4) {
      const parts = ip.split(".").map(Number);
      if (parts.length !== 4 || parts.some((n) => Number.isNaN(n))) return true;
      const [a, b] = parts;
      if (a === 0 || a === 10 || a === 127) return true;
      if (a === 169 && b === 254) return true;
      if (a === 172 && b >= 16 && b <= 31) return true;
      if (a === 192 && b === 168) return true;
      if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT
      if (a >= 224) return true; // Multicast / Reserved
      return false;
    }

    if (version === 6) {
      const lower = ip.toLowerCase();
      if (lower === "::" || lower === "::1") return true;
      if (lower.startsWith("fe80:") || lower.startsWith("fc") || lower.startsWith("fd")) {
        return true;
      }
      if (lower.startsWith("::ffff:")) {
        return this.isPrivateOrReservedIp(lower.slice("::ffff:".length));
      }
      return false;
    }

    return true;
  }

  async assertSafePublicUrl(rawUrl: string): Promise<URL> {
    let parsed: URL;
    try {
      parsed = new URL(rawUrl);
    } catch {
      throw new BadRequestException("Invalid URL format");
    }

    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      throw new BadRequestException("Only HTTP and HTTPS URLs are supported");
    }

    const hostname = parsed.hostname.replace(/^\[|\]$/g, "").toLowerCase();
    if (!hostname || hostname === "localhost" || hostname.endsWith(".local")) {
      throw new BadRequestException("Localhost and internal hostnames are not allowed");
    }

    if (isIP(hostname) !== 0) {
      if (this.isPrivateOrReservedIp(hostname)) {
        throw new BadRequestException("Private or reserved IP addresses are not allowed");
      }
      return parsed;
    }

    const records = await lookup(hostname, { all: true });
    if (!records || records.length === 0) {
      throw new BadRequestException("Could not resolve URL hostname");
    }

    for (const record of records) {
      if (this.isPrivateOrReservedIp(record.address)) {
        throw new BadRequestException("URL resolves to a private or reserved IP address");
      }
    }

    return parsed;
  }

  async safeDownloadToFile(
    rawUrl: string,
    destPath: string,
    maxBytes: number,
    timeoutMs = 120_000,
  ): Promise<{ contentType: string; sizeBytes: number }> {
    let currentUrl = await this.assertSafePublicUrl(rawUrl);
    const maxRedirects = 3;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      let response: Response | null = null;

      for (let hop = 0; hop <= maxRedirects; hop++) {
        response = await fetch(currentUrl.toString(), {
          method: "GET",
          redirect: "manual",
          signal: controller.signal,
        });

        if (response.status >= 300 && response.status < 400) {
          const location = response.headers.get("location");
          if (!location) {
            throw new BadRequestException("Redirect response missing Location header");
          }
          const nextUrl = new URL(location, currentUrl);
          currentUrl = await this.assertSafePublicUrl(nextUrl.toString());
          continue;
        }
        break;
      }

      if (!response || !response.ok || !response.body) {
        throw new BadRequestException(
          `Failed to download media URL (status ${response?.status ?? "unknown"})`,
        );
      }

      const contentLength = Number(response.headers.get("content-length") ?? "0");
      if (contentLength > maxBytes) {
        throw new BadRequestException("Remote media file exceeds maximum allowed size");
      }

      let downloaded = 0;
      const bodyStream = Readable.fromWeb(
        response.body as unknown as import("stream/web").ReadableStream,
      );

      bodyStream.on("data", (chunk: Buffer) => {
        downloaded += chunk.length;
        if (downloaded > maxBytes) {
          bodyStream.destroy(new BadRequestException("Remote media exceeds max size limit"));
        }
      });

      await pipeline(bodyStream, createWriteStream(destPath));

      return {
        contentType: response.headers.get("content-type") ?? "application/octet-stream",
        sizeBytes: downloaded,
      };
    } finally {
      clearTimeout(timer);
    }
  }
}
