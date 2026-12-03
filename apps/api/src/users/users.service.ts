import { Injectable, NotFoundException } from "@nestjs/common";
import type {
  UpdatePreferencesDto,
  UpdateProfileDto,
  UserPreferenceDto,
  UserProfileDto,
} from "@english-learning/contracts";
import type { CefrLevel, User, UserPreference } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";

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
    preference: user.preference
      ? {
          uiLanguage: user.preference.uiLanguage as "vi" | "en",
          theme: user.preference.theme as "light" | "dark",
          cefrLevel: user.preference.cefrLevel,
          dailyGoalMinutes: user.preference.dailyGoalMinutes,
        }
      : null,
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
    return {
      uiLanguage: pref.uiLanguage as "vi" | "en",
      theme: pref.theme as "light" | "dark",
      cefrLevel: pref.cefrLevel,
      dailyGoalMinutes: pref.dailyGoalMinutes,
    };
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
        ...(dto.cefrLevel !== undefined ? { cefrLevel: dto.cefrLevel as CefrLevel } : {}),
        ...(dto.dailyGoalMinutes !== undefined
          ? { dailyGoalMinutes: dto.dailyGoalMinutes }
          : {}),
      },
      create: {
        userId,
        uiLanguage: dto.uiLanguage ?? "vi",
        theme: dto.theme ?? "light",
        cefrLevel: (dto.cefrLevel as CefrLevel | undefined) ?? "B1",
        dailyGoalMinutes: dto.dailyGoalMinutes ?? 30,
      },
    });

    return {
      uiLanguage: pref.uiLanguage as "vi" | "en",
      theme: pref.theme as "light" | "dark",
      cefrLevel: pref.cefrLevel,
      dailyGoalMinutes: pref.dailyGoalMinutes,
    };
  }
}
