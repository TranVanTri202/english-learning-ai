import { Injectable, NotFoundException } from "@nestjs/common";
import type {
  UpdatePreferencesDto,
  UpdateProfileDto,
  UserPreferenceDto,
  UserProfileDto,
} from "@english-learning/contracts";
import type { CefrLevel, Prisma, User, UserPreference } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";

type TopicRatingValue =
  | "1"
  | "2"
  | "3"
  | "4"
  | { rating: "1" | "2" | "3" | "4"; nextReviewAt: string; reps: number };

function normalizeRatings(raw: unknown): Record<string, TopicRatingValue> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const out: Record<string, TopicRatingValue> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (v === "1" || v === "2" || v === "3" || v === "4") {
      out[k] = v;
    } else if (v && typeof v === "object" && !Array.isArray(v)) {
      const obj = v as Record<string, unknown>;
      if (
        (obj.rating === "1" || obj.rating === "2" || obj.rating === "3" || obj.rating === "4") &&
        typeof obj.nextReviewAt === "string"
      ) {
        out[k] = {
          rating: obj.rating,
          nextReviewAt: obj.nextReviewAt,
          reps: typeof obj.reps === "number" && obj.reps >= 0 ? Math.floor(obj.reps) : 0,
        };
      }
    }
  }
  return out;
}

function normalizeAccent(_raw: string | null | undefined): "panda" {
  return "panda";
}

function normalizeIntMap(raw: unknown): Record<string, number> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const out: Record<string, number> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof v === "number" && Number.isFinite(v) && v >= 0) {
      out[k] = Math.floor(v);
    }
  }
  return out;
}

function normalizeGameStats(raw: unknown): {
  bestCombo: number;
  bestScores: Record<string, number>;
} {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { bestCombo: 0, bestScores: {} };
  }
  const obj = raw as Record<string, unknown>;
  const bestCombo =
    typeof obj.bestCombo === "number" && Number.isFinite(obj.bestCombo) && obj.bestCombo >= 0
      ? Math.floor(obj.bestCombo)
      : 0;
  return {
    bestCombo,
    bestScores: normalizeIntMap(obj.bestScores),
  };
}

function toPreferenceDto(pref: UserPreference): UserPreferenceDto {
  return {
    uiLanguage: pref.uiLanguage as "vi" | "en",
    theme: pref.theme as "light" | "dark",
    themeAccent: normalizeAccent(pref.themeAccent),
    aiCoachHidden: Boolean(pref.aiCoachHidden),
    vocabTopicRatings: normalizeRatings(pref.vocabTopicRatings),
    studySecondsByDate: normalizeIntMap(pref.studySecondsByDate),
    gameStats: normalizeGameStats(pref.gameStats),
    listeningPositions: normalizeIntMap(pref.listeningPositions),
    coachStateJson:
      pref.coachStateJson && typeof pref.coachStateJson === "object" && !Array.isArray(pref.coachStateJson)
        ? (pref.coachStateJson as Record<string, unknown>)
        : null,
    ttsVoice: pref.ttsVoice || "en-US-AvaMultilingualNeural",
    ttsRate:
      typeof pref.ttsRate === "number" && Number.isFinite(pref.ttsRate)
        ? Math.max(0.75, Math.min(1.35, pref.ttsRate))
        : 1.0,
    ttsUseCharacterVoices:
      typeof pref.ttsUseCharacterVoices === "boolean"
        ? pref.ttsUseCharacterVoices
        : true,
    cefrLevel: pref.cefrLevel,
    dailyGoalMinutes: pref.dailyGoalMinutes,
    toeicTargetScore:
      typeof pref.toeicTargetScore === "number" && Number.isFinite(pref.toeicTargetScore)
        ? Math.max(300, Math.min(990, pref.toeicTargetScore))
        : 750,
  };
}

export function toUserProfileDto(
  user: User & { preference: UserPreference | null },
): UserProfileDto {
  return {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    avatarUrl: user.avatarUrl ?? null,
    role: user.role,
    isActive: user.isActive,
    createdAt: user.createdAt.toISOString(),
    preference: user.preference ? toPreferenceDto(user.preference) : null,
  };
}

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async getProfile(userId: string): Promise<UserProfileDto> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { preference: true },
    });
    if (!user) {
      throw new NotFoundException("User not found");
    }
    return toUserProfileDto(user);
  }

  async updateProfile(userId: string, dto: UpdateProfileDto): Promise<UserProfileDto> {
    const user = await this.prisma.user.update({
      where: { id: userId },
      data: {
        ...(dto.fullName !== undefined ? { fullName: dto.fullName } : {}),
      },
      include: { preference: true },
    });
    return toUserProfileDto(user);
  }

  async getPreferences(userId: string): Promise<UserPreferenceDto> {
    const pref = await this.prisma.userPreference.upsert({
      where: { userId },
      update: {},
      create: { userId },
    });
    return toPreferenceDto(pref);
  }

  async updatePreferences(
    userId: string,
    dto: UpdatePreferencesDto,
  ): Promise<UserPreferenceDto> {
    const pref = await this.prisma.userPreference.upsert({
      where: { userId },
      update: {
        ...(dto.uiLanguage !== undefined ? { uiLanguage: dto.uiLanguage } : {}),
        ...(dto.theme !== undefined ? { theme: dto.theme } : {}),
        ...(dto.themeAccent !== undefined ? { themeAccent: dto.themeAccent } : {}),
        ...(dto.aiCoachHidden !== undefined ? { aiCoachHidden: dto.aiCoachHidden } : {}),
        ...(dto.vocabTopicRatings !== undefined
          ? { vocabTopicRatings: dto.vocabTopicRatings }
          : {}),
        ...(dto.studySecondsByDate !== undefined
          ? { studySecondsByDate: dto.studySecondsByDate }
          : {}),
        ...(dto.gameStats !== undefined ? { gameStats: dto.gameStats } : {}),
        ...(dto.listeningPositions !== undefined
          ? { listeningPositions: dto.listeningPositions }
          : {}),
        ...(dto.coachStateJson !== undefined
          ? { coachStateJson: (dto.coachStateJson ?? undefined) as Prisma.InputJsonValue | undefined }
          : {}),
        ...(dto.ttsVoice !== undefined ? { ttsVoice: dto.ttsVoice } : {}),
        ...(dto.ttsRate !== undefined ? { ttsRate: dto.ttsRate } : {}),
        ...(dto.ttsUseCharacterVoices !== undefined
          ? { ttsUseCharacterVoices: dto.ttsUseCharacterVoices }
          : {}),
        ...(dto.cefrLevel !== undefined ? { cefrLevel: dto.cefrLevel as CefrLevel } : {}),
        ...(dto.dailyGoalMinutes !== undefined
          ? { dailyGoalMinutes: dto.dailyGoalMinutes }
          : {}),
        ...(dto.toeicTargetScore !== undefined
          ? { toeicTargetScore: dto.toeicTargetScore }
          : {}),
      },
      create: {
        userId,
        uiLanguage: dto.uiLanguage ?? "vi",
        theme: dto.theme ?? "dark",
        themeAccent: "panda",
        aiCoachHidden: dto.aiCoachHidden ?? false,
        vocabTopicRatings: dto.vocabTopicRatings ?? {},
        studySecondsByDate: dto.studySecondsByDate ?? {},
        gameStats: dto.gameStats ?? { bestCombo: 0, bestScores: {} },
        listeningPositions: dto.listeningPositions ?? {},
        ...(dto.coachStateJson !== undefined
          ? { coachStateJson: (dto.coachStateJson ?? undefined) as Prisma.InputJsonValue | undefined }
          : {}),
        ttsVoice: dto.ttsVoice ?? "en-US-AvaMultilingualNeural",
        ttsRate: dto.ttsRate ?? 1.0,
        ttsUseCharacterVoices: dto.ttsUseCharacterVoices ?? true,
        cefrLevel: (dto.cefrLevel as CefrLevel | undefined) ?? "B1",
        dailyGoalMinutes: dto.dailyGoalMinutes ?? 30,
        toeicTargetScore: dto.toeicTargetScore ?? 750,
      },
    });

    return toPreferenceDto(pref);
  }
}
