import { BadRequestException } from "@nestjs/common";
import { UrlSecurityService } from "../src/media/url-security.service";

describe("UrlSecurityService", () => {
  const service = new UrlSecurityService();

  it("identifies private and reserved IPv4/IPv6 addresses", () => {
    expect(service.isPrivateOrReservedIp("127.0.0.1")).toBe(true);
    expect(service.isPrivateOrReservedIp("10.0.0.5")).toBe(true);
    expect(service.isPrivateOrReservedIp("172.16.0.1")).toBe(true);
    expect(service.isPrivateOrReservedIp("192.168.1.10")).toBe(true);
    expect(service.isPrivateOrReservedIp("169.254.169.254")).toBe(true);
    expect(service.isPrivateOrReservedIp("::1")).toBe(true);
    expect(service.isPrivateOrReservedIp("fe80::1")).toBe(true);
    expect(service.isPrivateOrReservedIp("8.8.8.8")).toBe(false);
  });

  it("blocks non-http protocols, localhost, and private IPs", async () => {
    await expect(service.assertSafePublicUrl("file:///etc/passwd")).rejects.toThrow(
      BadRequestException,
    );
    await expect(service.assertSafePublicUrl("http://localhost:3001/test")).rejects.toThrow(
      BadRequestException,
    );
    await expect(service.assertSafePublicUrl("http://127.0.0.1/audio.mp3")).rejects.toThrow(
      BadRequestException,
    );
    await expect(service.assertSafePublicUrl("http://169.254.169.254/latest")).rejects.toThrow(
      BadRequestException,
    );
  });

  it("allows TikTok/Facebook and rejects unsupported social sites and YouTube in Direct URL mode", async () => {
    const spy = jest
      .spyOn(service, "assertSafePublicUrl")
      .mockImplementation(async (raw: string) => new URL(raw));

    await expect(
      service.assertDirectMediaUrl("https://www.tiktok.com/@user/video/123", 100_000_000),
    ).resolves.toBeInstanceOf(URL);
    await expect(
      service.assertDirectMediaUrl("https://www.facebook.com/watch/?v=123", 100_000_000),
    ).resolves.toBeInstanceOf(URL);
    expect(service.isSocialVideoUrl("https://www.tiktok.com/@user/video/123")).toBe(true);
    expect(service.isSocialVideoUrl("https://fb.watch/abc123/")).toBe(true);

    await expect(
      service.assertDirectMediaUrl("https://www.instagram.com/reel/123", 100_000_000),
    ).rejects.toThrow(BadRequestException);
    await expect(
      service.assertDirectMediaUrl("https://www.youtube.com/watch?v=dQw4w9WgXcQ", 100_000_000),
    ).rejects.toThrow(BadRequestException);

    spy.mockRestore();
  });
});
