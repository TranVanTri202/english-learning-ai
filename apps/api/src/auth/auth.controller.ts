import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Query,
  Req,
  Res,
  UnauthorizedException,
  UseGuards,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import {
  loginSchema,
  registerSchema,
  type AuthResponseDto,
  type LoginDto,
  type RegisterDto,
} from "@english-learning/contracts";
import { randomBytes } from "crypto";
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
const OAUTH_STATE_COOKIE_NAME = "luma_oauth_state";
const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

@ApiTags("auth")
@Controller("auth")
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly configService: ConfigService,
  ) {}

  private setAuthCookies(
    req: Request,
    res: Response,
    refreshToken: string,
    csrfToken: string,
  ): void {
    const isHttps =
      req.secure ||
      req.headers["x-forwarded-proto"] === "https" ||
      (this.configService.get<string>("CORS_ORIGIN") ?? "").startsWith("https://");

    res.cookie(REFRESH_COOKIE_NAME, refreshToken, {
      httpOnly: true,
      secure: isHttps,
      sameSite: "lax",
      path: "/api/v1/auth",
      maxAge: THIRTY_DAYS_MS,
    });

    res.cookie(CSRF_COOKIE_NAME, csrfToken, {
      httpOnly: false,
      secure: isHttps,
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
  @ApiOperation({ summary: "Disabled — Google Sign-In only" })
  async register(
    @Body(new ZodValidationPipe(registerSchema)) _dto: RegisterDto,
  ): Promise<AuthResponseDto> {
    throw new ForbiddenException(
      "Đăng ký bằng email đã tắt. Vui lòng đăng nhập bằng Google.",
    );
  }

  @Post("login")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Disabled — Google Sign-In only" })
  async login(
    @Body(new ZodValidationPipe(loginSchema)) _dto: LoginDto,
  ): Promise<AuthResponseDto> {
    throw new ForbiddenException(
      "Đăng nhập bằng mật khẩu đã tắt. Vui lòng đăng nhập bằng Google.",
    );
  }

  @Post("google/credential")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Sign in with Google Identity Services ID token" })
  async googleCredential(
    @Body() body: { credential?: unknown },
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<AuthResponseDto> {
    const credential = typeof body?.credential === "string" ? body.credential.trim() : "";
    if (!credential) {
      throw new ForbiddenException("Missing Google credential");
    }

    const clientId = this.configService.get<string>("GOOGLE_CLIENT_ID");
    if (!clientId) {
      throw new ForbiddenException("GOOGLE_CLIENT_ID is not configured on the server");
    }

    const tokenInfoRes = await fetch(
      `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`,
    );
    if (!tokenInfoRes.ok) {
      throw new ForbiddenException("Invalid Google ID token");
    }

    const payload = (await tokenInfoRes.json()) as {
      aud?: string;
      sub?: string;
      email?: string;
      email_verified?: string | boolean;
      name?: string;
      picture?: string;
    };

    const emailVerified =
      payload.email_verified === true || payload.email_verified === "true";

    if (payload.aud !== clientId || !payload.sub || !payload.email || !emailVerified) {
      throw new ForbiddenException("Google token verification failed");
    }

    const result = await this.authService.loginWithGoogle({
      googleId: payload.sub,
      email: payload.email,
      fullName: payload.name ?? payload.email.split("@")[0] ?? "Learner",
      avatarUrl: payload.picture ?? null,
    });

    this.setAuthCookies(req, res, result.refreshToken, result.response.csrfToken);
    return result.response;
  }

  @Post("refresh")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Rotate refresh token and issue a new access token" })
  async refresh(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<AuthResponseDto> {
    const rawRefreshToken = req.cookies?.[REFRESH_COOKIE_NAME] as string | undefined;
    if (!rawRefreshToken) {
      throw new UnauthorizedException("No active session");
    }
    this.assertCsrf(req);
    const result = await this.authService.refresh(rawRefreshToken);
    this.setAuthCookies(req, res, result.refreshToken, result.response.csrfToken);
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

  @Get("google")
  @ApiOperation({ summary: "Initiate Google OAuth 2.0 login flow" })
  googleAuth(@Res() res: Response): void {
    const clientId = this.configService.get<string>("GOOGLE_CLIENT_ID");
    const clientSecret = this.configService.get<string>("GOOGLE_CLIENT_SECRET");
    const webUrl =
      this.configService.get<string>("WEB_APP_URL") ?? "http://localhost:3002";
    const callbackUrl =
      this.configService.get<string>("GOOGLE_CALLBACK_URL") ??
      "http://localhost:3001/api/v1/auth/google/callback";

    if (!clientId || !clientSecret) {
      res.redirect(`${webUrl}/?auth_error=google_not_configured`);
      return;
    }

    const state = randomBytes(24).toString("hex");
    res.cookie(OAUTH_STATE_COOKIE_NAME, state, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/api/v1/auth",
      maxAge: 10 * 60 * 1000,
    });

    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: callbackUrl,
      response_type: "code",
      scope: "openid email profile",
      state,
      access_type: "online",
      prompt: "select_account",
    });

    res.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`);
  }

  @Get("google/callback")
  @ApiOperation({ summary: "Handle Google OAuth 2.0 callback" })
  async googleCallback(
    @Query("code") code: string | undefined,
    @Query("state") state: string | undefined,
    @Query("error") oauthError: string | undefined,
    @Req() req: Request,
    @Res() res: Response,
  ): Promise<void> {
    const webUrl =
      this.configService.get<string>("WEB_APP_URL") ?? "http://localhost:3002";
    const storedState = req.cookies?.[OAUTH_STATE_COOKIE_NAME] as
      | string
      | undefined;
    res.clearCookie(OAUTH_STATE_COOKIE_NAME, { path: "/api/v1/auth" });

    if (oauthError || !code || !state || !storedState || state !== storedState) {
      res.redirect(`${webUrl}/?auth_error=google_failed`);
      return;
    }

    const clientId = this.configService.get<string>("GOOGLE_CLIENT_ID");
    const clientSecret = this.configService.get<string>("GOOGLE_CLIENT_SECRET");
    const callbackUrl =
      this.configService.get<string>("GOOGLE_CALLBACK_URL") ??
      "http://localhost:3001/api/v1/auth/google/callback";

    if (!clientId || !clientSecret) {
      res.redirect(`${webUrl}/?auth_error=google_not_configured`);
      return;
    }

    try {
      const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          code,
          client_id: clientId,
          client_secret: clientSecret,
          redirect_uri: callbackUrl,
          grant_type: "authorization_code",
        }),
      });

      if (!tokenRes.ok) {
        res.redirect(`${webUrl}/?auth_error=google_failed`);
        return;
      }

      const tokenData = (await tokenRes.json()) as { access_token?: string };
      if (!tokenData.access_token) {
        res.redirect(`${webUrl}/?auth_error=google_failed`);
        return;
      }

      const userInfoRes = await fetch(
        "https://www.googleapis.com/oauth2/v3/userinfo",
        {
          headers: { Authorization: `Bearer ${tokenData.access_token}` },
        },
      );
      if (!userInfoRes.ok) {
        res.redirect(`${webUrl}/?auth_error=google_failed`);
        return;
      }

      const profile = (await userInfoRes.json()) as {
        sub?: string;
        email?: string;
        email_verified?: boolean;
        name?: string;
      };

      if (!profile.sub || !profile.email || profile.email_verified !== true) {
        res.redirect(`${webUrl}/?auth_error=google_failed`);
        return;
      }

      const result = await this.authService.loginWithGoogle({
        googleId: profile.sub,
        email: profile.email,
        fullName: profile.name ?? profile.email.split("@")[0] ?? "Learner",
      });

      this.setAuthCookies(req, res, result.refreshToken, result.response.csrfToken);
      res.redirect(`${webUrl}/?google_auth=1`);
    } catch {
      res.redirect(`${webUrl}/?auth_error=google_failed`);
    }
  }
}
