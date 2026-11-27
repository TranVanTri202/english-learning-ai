import { ConflictException, ForbiddenException, UnauthorizedException } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import * as argon2 from "argon2";
import { AuthService } from "../src/auth/auth.service";
import type { PrismaService } from "../src/prisma/prisma.service";

describe("AuthService", () => {
  const mockJwtService = {
    signAsync: jest.fn().mockResolvedValue("mock-access-token"),
  } as unknown as JwtService;

  const baseUser = {
    id: "user-1",
    email: "learner@example.com",
    passwordHash: "",
    fullName: "Minh Anh",
    role: "USER" as const,
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
    preference: {
      id: "pref-1",
      userId: "user-1",
      uiLanguage: "vi",
      theme: "light",
      cefrLevel: "B1" as const,
      dailyGoalMinutes: 30,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  };

  it("hashes password with Argon2id on register and rejects duplicate email", async () => {
    const mockPrisma = {
      user: {
        findUnique: jest.fn().mockResolvedValueOnce(null).mockResolvedValueOnce({ id: "user-1" }),
        create: jest.fn().mockImplementation(async ({ data }) => ({
          ...baseUser,
          passwordHash: data.passwordHash,
        })),
      },
      refreshToken: {
        create: jest.fn().mockResolvedValue({ id: "rt-1" }),
      },
    } as unknown as PrismaService;

    const service = new AuthService(mockPrisma, mockJwtService);
    const result = await service.register({
      email: "Learner@Example.com",
      password: "StrongPassword123!",
      fullName: "Minh Anh",
    });

    expect(result.response.accessToken).toBe("mock-access-token");
    expect(result.response.user.email).toBe("learner@example.com");
    expect(result.refreshToken).toHaveLength(96);

    const createCall = (mockPrisma.user.create as jest.Mock).mock.calls[0][0];
    expect(createCall.data.passwordHash).toMatch(/^\$argon2id\$/);

    await expect(
      service.register({
        email: "learner@example.com",
        password: "StrongPassword123!",
        fullName: "Minh Anh",
      }),
    ).rejects.toThrow(ConflictException);
  });

  it("verifies Argon2id password on login and rejects invalid password", async () => {
    const hash = await argon2.hash("CorrectPass123!", { type: argon2.argon2id });
    const mockPrisma = {
      user: {
        findUnique: jest.fn().mockResolvedValue({ ...baseUser, passwordHash: hash }),
      },
      refreshToken: {
        create: jest.fn().mockResolvedValue({ id: "rt-1" }),
      },
    } as unknown as PrismaService;

    const service = new AuthService(mockPrisma, mockJwtService);
    const ok = await service.login({
      email: "learner@example.com",
      password: "CorrectPass123!",
    });
    expect(ok.response.accessToken).toBe("mock-access-token");

    await expect(
      service.login({
        email: "learner@example.com",
        password: "WrongPassword",
      }),
    ).rejects.toThrow(UnauthorizedException);
  });

  it("revokes entire token family when a rotated refresh token is reused", async () => {
    const updateManyMock = jest.fn().mockResolvedValue({ count: 2 });
    const mockPrisma = {
      refreshToken: {
        findUnique: jest.fn().mockResolvedValue({
          id: "rt-old",
          userId: "user-1",
          familyId: "fam-1",
          revokedAt: new Date(),
          expiresAt: new Date(Date.now() + 10_000),
          user: baseUser,
        }),
        updateMany: updateManyMock,
      },
    } as unknown as PrismaService;

    const service = new AuthService(mockPrisma, mockJwtService);
    await expect(service.refresh("replayed-token")).rejects.toThrow(ForbiddenException);
    expect(updateManyMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { familyId: "fam-1", revokedAt: null },
      }),
    );
  });
});
