import { Module } from "@nestjs/common";
import { FfmpegService } from "./ffmpeg.service";
import { MediaController } from "./media.controller";
import { UrlSecurityService } from "./url-security.service";
import { YouTubeService } from "./youtube.service";

@Module({
  controllers: [MediaController],
  providers: [UrlSecurityService, FfmpegService, YouTubeService],
  exports: [UrlSecurityService, FfmpegService, YouTubeService],
})
export class MediaModule {}
