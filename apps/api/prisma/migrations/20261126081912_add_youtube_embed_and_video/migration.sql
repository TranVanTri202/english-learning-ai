-- AlterEnum
ALTER TYPE "MediaSourceType" ADD VALUE 'YOUTUBE_EMBED';

-- AlterTable
ALTER TABLE "Lesson" ADD COLUMN     "subtitleText" TEXT,
ADD COLUMN     "youtubeVideoId" TEXT;
