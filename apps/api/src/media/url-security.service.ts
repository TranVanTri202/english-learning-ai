import { BadRequestException, Injectable } from "@nestjs/common";
import { execFile } from "child_process";
import { lookup } from "dns/promises";
import { existsSync, createWriteStream } from "fs";
import { stat } from "fs/promises";
import { isIP } from "net";
import { homedir } from "os";
import { join } from "path";
import { Readable } from "stream";
import { pipeline } from "stream/promises";
import { promisify } from "util";

const execFileAsync = promisify(execFile);

const YOUTUBE_HOSTS = new Set(["youtube.com", "www.youtube.com", "m.youtube.com", "youtu.be"]);
const SOCIAL_VIDEO_HOSTS = ["tiktok.com", "facebook.com", "fb.watch"];
const UNSUPPORTED_SOCIAL_HOSTS = [
  "instagram.com",
  "threads.net",
  "twitter.com",
  "x.com",
  "vimeo.com",
  "dailymotion.com",
  "bilibili.com",
];

function matchesDomain(hostname: string, domain: string): boolean {
  return hostname === domain || hostname.endsWith(`.${domain}`);
}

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

  async assertDirectMediaUrl(rawUrl: string, maxBytes: number): Promise<URL> {
    const parsed = await this.assertSafePublicUrl(rawUrl);
    const hostname = parsed.hostname.replace(/^\[|\]$/g, "").toLowerCase();

    if (YOUTUBE_HOSTS.has(hostname)) {
      throw new BadRequestException(
        "Link YouTube cần nhập ở mục 'YouTube' (không dùng mục Direct URL).",
      );
    }

    if (SOCIAL_VIDEO_HOSTS.some((domain) => matchesDomain(hostname, domain))) {
      return parsed;
    }

    if (UNSUPPORTED_SOCIAL_HOSTS.some((domain) => matchesDomain(hostname, domain))) {
      throw new BadRequestException(
        "Chưa hỗ trợ link trang này (Instagram, X/Twitter...). Vui lòng dùng link YouTube, TikTok, Facebook hoặc link file audio/video trực tiếp (.mp4, .mp3, .m4a, .wav).",
      );
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8_000);
    try {
      let currentUrl = parsed;
      let response: Response | null = null;

      for (let hop = 0; hop <= 3; hop++) {
        response = await fetch(currentUrl.toString(), {
          method: "HEAD",
          redirect: "manual",
          signal: controller.signal,
        });

        if (response.status === 405) {
          response = await fetch(currentUrl.toString(), {
            method: "GET",
            headers: { Range: "bytes=0-0" },
            redirect: "manual",
            signal: controller.signal,
          });
        }

        if (response.status >= 300 && response.status < 400) {
          const location = response.headers.get("location");
          if (!location) break;
          const nextUrl = new URL(location, currentUrl);
          currentUrl = await this.assertSafePublicUrl(nextUrl.toString());
          continue;
        }
        break;
      }

      if (response) {
        if (response.status === 404 || response.status === 403 || response.status === 410) {
          throw new BadRequestException(
            `Không thể truy cập file từ URL này (HTTP ${response.status}).`,
          );
        }

        const contentType = (response.headers.get("content-type") ?? "").toLowerCase();
        if (
          contentType.startsWith("text/html") ||
          contentType.startsWith("application/xhtml+xml") ||
          contentType.startsWith("application/json")
        ) {
          throw new BadRequestException(
            "URL này trả về trang web (HTML) chứ không phải file audio/video trực tiếp (.mp4, .mp3, .m4a, .wav).",
          );
        }

        const contentLength = Number(response.headers.get("content-length") ?? "0");
        if (contentLength > maxBytes) {
          const maxMb = Math.round(maxBytes / (1024 * 1024));
          throw new BadRequestException(
            `File vượt quá giới hạn dung lượng tối đa (${maxMb} MB).`,
          );
        }
      }
    } catch (err) {
      if (err instanceof BadRequestException) {
        throw err;
      }
      // If HEAD/Range times out or isn't supported, allow safeDownloadToFile in worker to handle it
    } finally {
      clearTimeout(timer);
    }

    return parsed;
  }

  isSocialVideoUrl(rawUrl: string): boolean {
    try {
      const hostname = new URL(rawUrl).hostname.replace(/^\[|\]$/g, "").toLowerCase();
      return SOCIAL_VIDEO_HOSTS.some((domain) => matchesDomain(hostname, domain));
    } catch {
      return false;
    }
  }

  private resolveYtDlpBinary(): string {
    if (process.env.YTDLP_PATH && existsSync(process.env.YTDLP_PATH)) {
      return process.env.YTDLP_PATH;
    }
    const localBin = join(homedir(), ".local", "bin", "yt-dlp");
    if (existsSync(localBin)) {
      return localBin;
    }
    return "yt-dlp";
  }

  async downloadSocialVideoWithYtDlp(
    rawUrl: string,
    destPath: string,
    maxBytes: number,
  ): Promise<{ contentType: string; sizeBytes: number }> {
    const parsed = await this.assertSafePublicUrl(rawUrl);
    const maxMb = Math.max(10, Math.round(maxBytes / (1024 * 1024)));
    const bin = this.resolveYtDlpBinary();

    await execFileAsync(
      bin,
      [
        "--no-playlist",
        "--no-warnings",
        "--force-overwrites",
        "-f",
        "bestaudio/best",
        "--max-filesize",
        `${maxMb}M`,
        "-o",
        destPath,
        parsed.toString(),
      ],
      { timeout: 120_000, maxBuffer: 5 * 1024 * 1024 },
    );

    const fileStat = await stat(destPath);
    if (fileStat.size > maxBytes) {
      throw new BadRequestException(`Downloaded media exceeds maximum size (${maxMb} MB)`);
    }

    return {
      contentType: "audio/mpeg",
      sizeBytes: fileStat.size,
    };
  }

  private readonly socialStreamCache = new Map<string, { url: string; expiresAt: number }>();
  private readonly socialVideoDownloads = new Map<string, Promise<void>>();

  async downloadSocialVideoMp4(
    rawUrl: string,
    destPath: string,
    maxBytes = 60 * 1024 * 1024,
  ): Promise<void> {
    if (!this.isSocialVideoUrl(rawUrl)) {
      throw new BadRequestException("URL is not a supported TikTok/Facebook video link");
    }
    const existing = this.socialVideoDownloads.get(destPath);
    if (existing) {
      return existing;
    }

    const job = (async () => {
      const parsed = await this.assertSafePublicUrl(rawUrl);
      const maxMb = Math.max(10, Math.round(maxBytes / (1024 * 1024)));
      const bin = this.resolveYtDlpBinary();

      await execFileAsync(
        bin,
        [
          "--no-playlist",
          "--no-warnings",
          "--force-overwrites",
          "-f",
          "best[ext=mp4][vcodec^=avc][acodec^=mp4a]/best[ext=mp4][vcodec^=avc]/best[ext=mp4]/best",
          "--max-filesize",
          `${maxMb}M`,
          "-o",
          destPath,
          parsed.toString(),
        ],
        { timeout: 120_000, maxBuffer: 5 * 1024 * 1024 },
      );
    })();

    this.socialVideoDownloads.set(destPath, job);
    try {
      await job;
    } finally {
      this.socialVideoDownloads.delete(destPath);
    }
  }

  async resolveSocialStreamUrl(rawUrl: string): Promise<string> {
    if (!this.isSocialVideoUrl(rawUrl)) {
      throw new BadRequestException("URL is not a supported TikTok/Facebook video link");
    }

    const now = Date.now();
    const cached = this.socialStreamCache.get(rawUrl);
    if (cached && cached.expiresAt > now) {
      return cached.url;
    }

    const parsed = await this.assertSafePublicUrl(rawUrl);
    const bin = this.resolveYtDlpBinary();

    const { stdout } = await execFileAsync(
      bin,
      [
        "--no-playlist",
        "--no-warnings",
        "-f",
        "best[ext=mp4][vcodec^=avc][acodec^=mp4a]/best[ext=mp4][vcodec^=avc]/best[ext=mp4]/best",
        "-g",
        parsed.toString(),
      ],
      { timeout: 45_000, maxBuffer: 1024 * 1024 },
    );

    const streamUrl = stdout
      .split(/\r?\n/)
      .map((line) => line.trim())
      .find((line) => line.startsWith("http://") || line.startsWith("https://"));

    if (!streamUrl) {
      throw new BadRequestException("Could not resolve playable video stream URL");
    }

    this.socialStreamCache.set(rawUrl, {
      url: streamUrl,
      expiresAt: now + 20 * 60 * 1000,
    });
    return streamUrl;
  }

  async getSocialVideoTitle(rawUrl: string): Promise<string | null> {
    if (!this.isSocialVideoUrl(rawUrl)) return null;
    try {
      const parsed = await this.assertSafePublicUrl(rawUrl);
      const bin = this.resolveYtDlpBinary();
      const { stdout } = await execFileAsync(
        bin,
        ["--no-playlist", "--no-warnings", "--print", "%(title)s", parsed.toString()],
        { timeout: 15_000, maxBuffer: 512 * 1024 },
      );
      const title = stdout.split(/\r?\n/)[0]?.trim();
      if (!title || title === "NA") return null;
      return title.slice(0, 120);
    } catch {
      return null;
    }
  }

  async downloadSocialThumbnail(rawUrl: string, destPath: string): Promise<boolean> {
    if (!this.isSocialVideoUrl(rawUrl)) return false;
    try {
      const parsed = await this.assertSafePublicUrl(rawUrl);
      const bin = this.resolveYtDlpBinary();
      const { stdout } = await execFileAsync(
        bin,
        ["--no-playlist", "--no-warnings", "--print", "%(thumbnail)s", parsed.toString()],
        { timeout: 15_000, maxBuffer: 512 * 1024 },
      );
      const thumbUrl = stdout
        .split(/\r?\n/)
        .map((line) => line.trim())
        .find((line) => line.startsWith("http://") || line.startsWith("https://"));
      if (!thumbUrl) return false;

      await this.safeDownloadToFile(thumbUrl, destPath, 2 * 1024 * 1024, 15_000);
      return true;
    } catch {
      return false;
    }
  }
}
