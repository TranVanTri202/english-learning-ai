import { BadRequestException, Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { createHash } from "crypto";
import { mkdir, rm, stat, writeFile } from "fs/promises";
import { isAbsolute, join, relative, resolve } from "path";

@Injectable()
export class StorageService {
  private readonly rootDir: string;

  constructor(configService: ConfigService) {
    const configured = configService.get<string>("STORAGE_ROOT") ?? "./storage";
    this.rootDir = resolve(process.cwd(), configured);
  }

  getRootDir(): string {
    return this.rootDir;
  }

  resolveSafePath(relativePath: string): string {
    if (!relativePath || isAbsolute(relativePath)) {
      throw new BadRequestException("Invalid storage path");
    }
    const target = resolve(this.rootDir, relativePath);
    const rel = relative(this.rootDir, target);
    if (rel.startsWith("..") || rel === "") {
      throw new BadRequestException("Invalid storage path");
    }
    return target;
  }

  async ensureDir(relativeDir: string): Promise<string> {
    const target = this.resolveSafePath(relativeDir);
    await mkdir(target, { recursive: true });
    return target;
  }

  async saveBuffer(
    relativePath: string,
    buffer: Buffer,
  ): Promise<{ fullPath: string; sizeBytes: number; sha256: string }> {
    const fullPath = this.resolveSafePath(relativePath);
    const parent = join(fullPath, "..");
    await mkdir(parent, { recursive: true });
    await writeFile(fullPath, buffer);
    const info = await stat(fullPath);
    const sha256 = createHash("sha256").update(buffer).digest("hex");
    return {
      fullPath,
      sizeBytes: info.size,
      sha256,
    };
  }

  async deleteRelativePath(relativePath: string): Promise<void> {
    const fullPath = this.resolveSafePath(relativePath);
    await rm(fullPath, { recursive: true, force: true });
  }
}
