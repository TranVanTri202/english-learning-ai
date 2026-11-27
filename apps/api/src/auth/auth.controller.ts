import {
  Body,
  Controller,
  ForbiddenException,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  Res,
  UseGuards,
} from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import {
  loginSchema,
  registerSchema,
  type AuthResponseDto,
  type LoginDto,
  type RegisterDto,
} from "@english-learning/contracts";
import type { Request, Response } from "express";
import {
  CurrentUser,
  type AuthenticatedUser,
} from "../common/decorators/current-user.decorator";
import { ZodValidationPipe } from "../common/pipes/zod-validation.pipe";
import { AuthService } from "./auth.service";
import { JwtAuthGuard } from "./guards/jwt-auth.guard";

const REFRESH_COOKIE_NAME = "luma_refresh_token";
const CSRF_COOKIE_NAME = "luma_csrf_token";
const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

@ApiTags("auth")
@Controller("auth")
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  private setAuthCookies(res: Response, refreshToken: string, csrfToken: string): void {
    const isProd = process.env.NODE_ENV === "production";

    res.cookie(REFRESH_COOKIE_NAME, refreshToken, {
      httpOnly: true,
      secure: isProd,
      sameSite: "lax",
      path: "/api/v1/auth",
      maxAge: THIRTY_DAYS_MS,
    });

    res.cookie(CSRF_COOKIE_NAME, csrfToken, {
      httpOnly: false,
      secure: isProd,
      sameSite: "lax",
      path: "/",
      maxAge: THIRTY_DAYS_MS,
    });
  }

  private clearAuthCookies(res: Response): void {
    res.clearCookie(REFRESH_COOKIE_NAME, { path: "/api/v1/auth" });
    res.clearCookie(CSRF_COOKIE_NAME, { path: "/" });
  }

  private assertCsrf(req: Request): void {
    const cookieCsrf = req.cookies?.[CSRF_COOKIE_NAME] as string | undefined;
    const headerCsrf = req.headers["x-csrf-token"];
    if (!cookieCsrf || typeof headerCsrf !== "string" || cookieCsrf !== headerCsrf) {
      throw new ForbiddenException("Invalid CSRF token");
    }
  }

  @Post("register")
  @ApiOperation({ summary: "Register a new learner account" })
  async register(
    @Body(new ZodValidationPipe(registerSchema)) dto: RegisterDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<AuthResponseDto> {
    const result = await this.authService.register(dto);
    this.setAuthCookies(res, result.refreshToken, result.response.csrfToken);
    return result.response;
  }

  @Post("login")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Login with email and password" })
  async login(
    @Body(new ZodValidationPipe(loginSchema)) dto: LoginDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<AuthResponseDto> {
    const result = await this.authService.login(dto);
    this.setAuthCookies(res, result.refreshToken, result.response.csrfToken);
    return result.response;
  }

  @Post("refresh")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Rotate refresh token and issue a new access token" })
  async refresh(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<AuthResponseDto> {
    this.assertCsrf(req);
    const rawRefreshToken = req.cookies?.[REFRESH_COOKIE_NAME] as string | undefined;
    const result = await this.authService.refresh(rawRefreshToken ?? "");
    this.setAuthCookies(res, result.refreshToken, result.response.csrfToken);
    return result.response;
  }

  @Post("logout")
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: "Logout and revoke current refresh token" })
  async logout(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<void> {
    const rawRefreshToken = req.cookies?.[REFRESH_COOKIE_NAME] as string | undefined;
    if (rawRefreshToken) {
      this.assertCsrf(req);
    }
    await this.authService.logout(rawRefreshToken);
    this.clearAuthCookies(res);
  }

  @Post("logout-all")
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: "Revoke all active refresh tokens for current user" })
  async logoutAll(
    @CurrentUser() user: AuthenticatedUser,
    @Res({ passthrough: true }) res: Response,
  ): Promise<void> {
    await this.authService.logoutAll(user.id);
    this.clearAuthCookies(res);
  }
}
