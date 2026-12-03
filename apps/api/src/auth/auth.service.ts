import {
  ConflictException,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import type { AuthResponseDto, LoginDto, RegisterDto } from "@english-learning/contracts";
import * as argon2 from "argon2";
import { createHash, randomBytes } from "crypto";
import { PrismaService } from "../prisma/prisma.service";
import { toUserProfileDto } from "../users/users.service";

const REFRESH_TTL_DAYS = 30;

export interface IssuedTokensResult {
  response: AuthResponseDto;
  refreshToken: string;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  private hashToken(rawToken: string): string {
    return createHash("sha256").update(rawToken).digest("hex");
  }

  private generateRandomToken(bytes = 48): string {
    return randomBytes(bytes).toString("hex");
  }

  async register(dto: RegisterDto): Promise<IssuedTokensResult> {
    const normalizedEmail = dto.email.toLowerCase();
    const existing = await this.prisma.user.findUnique({
      where: { email: normalizedEmail },
      select: { id: true },
    });

    if (existing) {
      throw new ConflictException("Email is already registered");
    }

    const passwordHash = await argon2.hash(dto.password, {
      type: argon2.argon2id,
    });

    const user = await this.prisma.user.create({
      data: {
        email: normalizedEmail,
        passwordHash,
        fullName: dto.fullName,
        preference: {
          create: {
            uiLanguage: "vi",
            theme: "light",
            cefrLevel: "B1",
            dailyGoalMinutes: 30,
          },
        },
      },
      include: { preference: true },
    });

    return this.issueTokenPair(user);
  }

  async login(dto: LoginDto): Promise<IssuedTokensResult> {
    const normalizedEmail = dto.email.toLowerCase();
    const user = await this.prisma.user.findUnique({
      where: { email: normalizedEmail },
      include: { preference: true },
    });

    if (!user || !user.isActive) {
      throw new UnauthorizedException("Invalid email or password");
    }

    if (!user.passwordHash) {
      throw new UnauthorizedException("This account uses Google Sign-In");
    }

    const validPassword = await argon2.verify(user.passwordHash, dto.password);
    if (!validPassword) {
      throw new UnauthorizedException("Invalid email or password");
    }

    return this.issueTokenPair(user);
  }

  async loginWithGoogle(params: {
    googleId: string;
    email: string;
    fullName: string;
    avatarUrl?: string | null;
  }): Promise<IssuedTokensResult> {
    const normalizedEmail = params.email.toLowerCase();

    let user = await this.prisma.user.findFirst({
      where: {
        OR: [{ googleId: params.googleId }, { email: normalizedEmail }],
      },
      include: { preference: true },
    });

    if (user) {
      if (!user.isActive) {
        throw new UnauthorizedException("Account is disabled");
      }
      const needsUpdate =
        !user.googleId ||
        (params.avatarUrl && user.avatarUrl !== params.avatarUrl);
      if (needsUpdate) {
        user = await this.prisma.user.update({
          where: { id: user.id },
          data: {
            ...(user.googleId ? {} : { googleId: params.googleId }),
            ...(params.avatarUrl ? { avatarUrl: params.avatarUrl } : {}),
          },
          include: { preference: true },
        });
      }
      return this.issueTokenPair(user);
    }

    const created = await this.prisma.user.create({
      data: {
        email: normalizedEmail,
        googleId: params.googleId,
        passwordHash: null,
        fullName: params.fullName || normalizedEmail.split("@")[0] || "Learner",
        avatarUrl: params.avatarUrl ?? null,
        preference: {
          create: {
            uiLanguage: "vi",
            theme: "light",
            cefrLevel: "B1",
            dailyGoalMinutes: 30,
          },
        },
      },
      include: { preference: true },
    });

    return this.issueTokenPair(created);
  }

  async refresh(rawRefreshToken: string): Promise<IssuedTokensResult> {
    if (!rawRefreshToken) {
      throw new UnauthorizedException("Refresh token missing");
    }

    const tokenHash = this.hashToken(rawRefreshToken);
    const existing = await this.prisma.refreshToken.findUnique({
      where: { tokenHash },
      include: {
        user: {
          include: { preference: true },
        },
      },
    });

    if (!existing) {
      throw new UnauthorizedException("Invalid refresh token");
    }

    // Reuse detection: if a previously rotated/revoked token is replayed, revoke entire family
    if (existing.revokedAt) {
      await this.prisma.refreshToken.updateMany({
        where: { familyId: existing.familyId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      throw new ForbiddenException("Refresh token reuse detected; session revoked");
    }

    if (existing.expiresAt <= new Date() || !existing.user.isActive) {
      await this.prisma.refreshToken.update({
        where: { id: existing.id },
        data: { revokedAt: new Date() },
      });
      throw new UnauthorizedException("Refresh token expired");
    }

    const nextRefreshToken = this.generateRandomToken();
    const nextTokenHash = this.hashToken(nextRefreshToken);
    const expiresAt = new Date(Date.now() + REFRESH_TTL_DAYS * 24 * 60 * 60 * 1000);

    await this.prisma.$transaction(async (tx) => {
      const created = await tx.refreshToken.create({
        data: {
          userId: existing.userId,
          tokenHash: nextTokenHash,
          familyId: existing.familyId,
          expiresAt,
        },
      });

      await tx.refreshToken.update({
        where: { id: existing.id },
        data: {
          revokedAt: new Date(),
          replacedBy: created.id,
        },
      });
    });

    const accessToken = await this.jwtService.signAsync({
      sub: existing.user.id,
      email: existing.user.email,
      role: existing.user.role,
    });

    return {
      refreshToken: nextRefreshToken,
      response: {
        accessToken,
        csrfToken: this.generateRandomToken(24),
        user: toUserProfileDto(existing.user),
      },
    };
  }

  async logout(rawRefreshToken: string | undefined): Promise<void> {
    if (!rawRefreshToken) {
      return;
    }

    const tokenHash = this.hashToken(rawRefreshToken);
    await this.prisma.refreshToken.updateMany({
      where: { tokenHash, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  async logoutAll(userId: string): Promise<void> {
    await this.prisma.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  private async issueTokenPair(
    user: Parameters<typeof toUserProfileDto>[0],
  ): Promise<IssuedTokensResult> {
    const refreshToken = this.generateRandomToken();
    const tokenHash = this.hashToken(refreshToken);
    const familyId = this.generateRandomToken(16);
    const expiresAt = new Date(Date.now() + REFRESH_TTL_DAYS * 24 * 60 * 60 * 1000);

    await this.prisma.refreshToken.create({
      data: {
        userId: user.id,
        tokenHash,
        familyId,
        expiresAt,
      },
    });

    const accessToken = await this.jwtService.signAsync({
      sub: user.id,
      email: user.email,
      role: user.role,
    });

    return {
      refreshToken,
      response: {
        accessToken,
        csrfToken: this.generateRandomToken(24),
        user: toUserProfileDto(user),
      },
    };
  }
}
