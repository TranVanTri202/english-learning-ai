"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Award,
  BookOpen,
  CheckCircle2,
  Eye,
  EyeOff,
  Headphones,
  Loader2,
  Mic,
  Moon,
  ShieldCheck,
  Sparkles,
  Sun,
} from "lucide-react";
import { LumaRobotAvatar, ThemeMascotImage } from "./luma-mascot";
import { UiLanguage } from "@english-learning/shared";
import { apiClient } from "@/lib/api";
import { useAuthStore } from "@/stores/auth-store";
import { useUiStore } from "@/stores/ui-store";

interface GoogleCredentialResponse {
  credential?: string;
}

interface GoogleAccountsId {
  initialize: (config: {
    client_id: string;
    callback: (response: GoogleCredentialResponse) => void;
    auto_select?: boolean;
  }) => void;
  renderButton: (
    parent: HTMLElement,
    options: {
      theme?: "outline" | "filled_blue" | "filled_black";
      size?: "large" | "medium" | "small";
      text?: "signin_with" | "signup_with" | "continue_with" | "signin";
      shape?: "rectangular" | "pill" | "circle" | "square";
      width?: number;
      locale?: string;
    },
  ) => void;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: GoogleAccountsId;
      };
    };
  }
}

export function AuthCard({
  onSuccess,
}: {
  onSuccess?: (mode: "login" | "register") => void;
}) {
  const { lang, setLang, darkMode, setDarkMode } = useUiStore();
  const setSession = useAuthStore((s) => s.setSession);
  const googleBtnRef = useRef<HTMLDivElement | null>(null);

  const [error, setError] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [gsiReady, setGsiReady] = useState(false);
  const [showEmailForm, setShowEmailForm] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) return;
    setError(null);
    setLoading(true);
    try {
      const auth =
        authMode === "register"
          ? await apiClient.register({
              email: email.trim(),
              password,
              fullName: displayName.trim() || email.split("@")[0] || "Learner",
            })
          : await apiClient.login({
              email: email.trim(),
              password,
            });
      setSession(auth);
      if (auth.user.preference) {
        setLang(auth.user.preference.uiLanguage === "en" ? UiLanguage.EN : UiLanguage.VI);
        setDarkMode(auth.user.preference.theme === "dark");
      }
      onSuccess?.(authMode);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : lang === UiLanguage.VI
            ? "Đăng nhập thất bại. Kiểm tra lại email và mật khẩu."
            : "Sign-in failed. Please check your email and password.",
      );
    } finally {
      setLoading(false);
    }
  };

  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? "";
  const t = (en: string, vi: string) => (lang === UiLanguage.VI ? vi : en);

  const handleCredential = useCallback(
    async (response: GoogleCredentialResponse) => {
      if (!response.credential) {
        setError(
          lang === UiLanguage.VI
            ? "Không nhận được mã xác thực từ Google. Vui lòng thử lại."
            : "No credential received from Google. Please try again.",
        );
        return;
      }

      setError(null);
      setLoading(true);
      try {
        const auth = await apiClient.loginWithGoogleCredential(response.credential);
        setSession(auth);
        if (auth.user.preference) {
          setLang(auth.user.preference.uiLanguage === "en" ? UiLanguage.EN : UiLanguage.VI);
          setDarkMode(auth.user.preference.theme === "dark");
        }
        onSuccess?.("login");
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : lang === UiLanguage.VI
              ? "Đăng nhập bằng Google thất bại. Vui lòng thử lại."
              : "Google Sign-In failed. Please try again.",
        );
      } finally {
        setLoading(false);
      }
    },
    [lang, onSuccess, setDarkMode, setLang, setSession],
  );

  useEffect(() => {
    if (!clientId) return;
    let cancelled = false;
    const fallbackTimer = window.setTimeout(() => {
      if (!cancelled) setGsiReady(true);
    }, 3000);

    const initGoogle = () => {
      const gsi = window.google?.accounts?.id;
      if (!gsi || !googleBtnRef.current || cancelled) return;

      gsi.initialize({
        client_id: clientId,
        callback: (res) => {
          void handleCredential(res);
        },
      });

      googleBtnRef.current.innerHTML = "";
      const availableWidth = googleBtnRef.current.parentElement?.clientWidth ?? 260;
      const btnWidth = Math.min(260, Math.max(200, availableWidth - 12));
      gsi.renderButton(googleBtnRef.current, {
        theme: darkMode ? "filled_black" : "outline",
        size: "large",
        text: "signin_with",
        shape: "pill",
        width: btnWidth,
        locale: lang === UiLanguage.VI ? "vi" : "en",
      });
      setGsiReady(true);
    };

    if (window.google?.accounts?.id) {
      initGoogle();
      return () => {
        cancelled = true;
        window.clearTimeout(fallbackTimer);
      };
    }

    const existingScript = document.querySelector<HTMLScriptElement>(
      'script[src="https://accounts.google.com/gsi/client"]',
    );
    if (existingScript) {
      existingScript.addEventListener("load", initGoogle);
      return () => {
        cancelled = true;
        window.clearTimeout(fallbackTimer);
        existingScript.removeEventListener("load", initGoogle);
      };
    }

    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    script.onload = initGoogle;
    script.onerror = () => {
      if (cancelled) return;
      setGsiReady(true);
      setError(
        lang === UiLanguage.VI
          ? "Không tải được Google Sign-In. Vui lòng kiểm tra kết nối mạng."
          : "Failed to load Google Sign-In script.",
      );
    };
    document.head.appendChild(script);
    return () => {
      cancelled = true;
      window.clearTimeout(fallbackTimer);
    };
  }, [clientId, darkMode, handleCredential, lang]);

  const pillars = [
    {
      icon: Headphones,
      title: t("AI Listening", "Luyện nghe AI"),
      desc: t("YouTube, TikTok & podcasts", "Từ YouTube, TikTok & video"),
    },
    {
      icon: Mic,
      title: t("AI Speaking", "Giao tiếp nhập vai"),
      desc: t("Instant turn-by-turn coaching", "Chấm điểm & sửa lỗi tức thì"),
    },
    {
      icon: Award,
      title: t("TOEIC & Translation", "TOEIC & Luyện dịch"),
      desc: t("Part 1–7, Mock Test & CEFR", "Part 1–7, Thi thử & CEFR"),
    },
    {
      icon: BookOpen,
      title: t("Vocab & Arcade", "Từ vựng & Trò chơi"),
      desc: t("FSRS review + 1v1 Boss Battle", "Ôn FSRS + Đấu Boss 1v1"),
    },
  ];

  const trustBadges = showEmailForm
    ? [
        t("Free to start", "Miễn phí bắt đầu"),
        t("Cloud progress sync", "Đồng bộ mọi thiết bị"),
      ]
    : [
        t("Free to start", "Miễn phí bắt đầu"),
        t("Cloud progress sync", "Đồng bộ mọi thiết bị"),
        t("No password needed", "Không cần mật khẩu"),
      ];

  return (
    <div className="mx-auto w-full max-w-[960px]">
      <div
        className="luma-card overflow-hidden grid grid-cols-1 lg:grid-cols-12 shadow-xl"
        style={{ backdropFilter: "blur(18px)" }}
      >
        {/* LEFT SHOWCASE PANEL */}
        <div
          className="relative lg:col-span-7 p-5 sm:p-8 lg:p-10 flex flex-col justify-between gap-5 overflow-hidden border-b lg:border-b-0 lg:border-r"
          style={{
            background:
              "linear-gradient(145deg, var(--brand-primary-soft) 0%, var(--bg-surface-strong) 62%, var(--bg-surface) 100%)",
            borderColor: "var(--border-subtle)",
          }}
        >
          {/* Decorative ambient circles */}
          <div
            className="pointer-events-none absolute -top-20 -right-20 h-64 w-64 rounded-full blur-3xl opacity-35"
            style={{ backgroundColor: "var(--brand-primary)" }}
          />
          <div
            className="pointer-events-none absolute -bottom-24 -left-16 h-56 w-56 rounded-full blur-3xl opacity-25"
            style={{ backgroundColor: "var(--accent-warm)" }}
          />

          {/* Top brand row */}
          <div className="relative z-10 flex items-center justify-between gap-3">
            <div className="inline-flex items-center gap-2.5">
              <LumaRobotAvatar className="h-9 w-9 drop-shadow-sm" />
              <div>
                <div className="text-[17px] font-extrabold tracking-tight leading-none">
                  Luma AI
                </div>
                <div
                  className="text-[11px] font-semibold mt-0.5"
                  style={{ color: "var(--text-muted)" }}
                >
                  {t("Smart English Studio", "Trợ lý học tiếng Anh AI")}
                </div>
              </div>
            </div>

            {/* Mobile-only quick toggles */}
            <div className="flex lg:hidden items-center gap-1.5">
              <button
                type="button"
                onClick={() => setLang(lang === UiLanguage.VI ? UiLanguage.EN : UiLanguage.VI)}
                className="glass-pill h-8 px-2.5 rounded-full text-[11.5px] font-bold"
              >
                {lang === UiLanguage.VI ? "VI" : "EN"}
              </button>
              <button
                type="button"
                onClick={() => setDarkMode(!darkMode)}
                className="glass-pill h-8 w-8 rounded-full inline-flex items-center justify-center"
                aria-label="Toggle theme"
              >
                {darkMode ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
              </button>
            </div>
          </div>

          {/* Center Hero Headline + 3D Robot */}
          <div className="relative z-10 flex items-center justify-between gap-4">
            <div className="space-y-2.5 max-w-[340px]">
              <div
                className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider"
                style={{
                  backgroundColor: "var(--bg-surface)",
                  color: "var(--brand-primary)",
                  border: "1px solid var(--border-subtle)",
                }}
              >
                <Sparkles className="h-3 w-3" />
                <span>{t("AI-Powered Learning", "Học tiếng Anh thế hệ mới")}</span>
              </div>
              <h1 className="text-[22px] sm:text-[28px] lg:text-[31px] font-extrabold tracking-tight leading-[1.18] [text-wrap:balance]">
                {t(
                  "Master English naturally every single day",
                  "Chinh phục tiếng Anh tự nhiên mỗi ngày",
                )}
              </h1>
              <p
                className="text-[13px] sm:text-[14px] leading-relaxed [text-wrap:balance]"
                style={{ color: "var(--text-secondary)" }}
              >
                {t(
                  "Turn real videos into interactive lessons, practice speaking with AI, and build lasting vocabulary.",
                  "Biến video thực tế thành bài học tương tác, luyện giao tiếp cùng AI và ghi nhớ từ vựng dài hạn.",
                )}
              </p>
            </div>

            <div className="relative shrink-0 hidden sm:flex flex-col items-center">
              <div
                className="mb-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold shadow-sm border whitespace-nowrap"
                style={{
                  backgroundColor: "var(--bg-surface)",
                  borderColor: "var(--border-subtle)",
                  color: "var(--text-primary)",
                }}
              >
                Let&apos;s learn! ✨
              </div>
              <ThemeMascotImage
                robotSrc="/illustrations/robots/robot-speaking.png"
                pandaVariant="speaking"
                alt="Luma AI Robot"
                className="h-32 w-32 lg:h-40 lg:w-40 object-contain drop-shadow-[0_14px_24px_rgba(15,23,42,0.18)] select-none pointer-events-none"
              />
            </div>
          </div>

          {/* 2x2 Feature Pillars (hidden on ultra-compact mobile to keep Google button above the fold) */}
          <div className="relative z-10 hidden sm:grid grid-cols-2 gap-2.5">
            {pillars.map(({ icon: Icon, title, desc }) => (
              <div
                key={title}
                className="flex items-start gap-2.5 rounded-2xl border p-3 transition"
                style={{
                  backgroundColor: "color-mix(in srgb, var(--bg-surface) 82%, transparent)",
                  borderColor: "var(--border-subtle)",
                }}
              >
                <div
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl"
                  style={{
                    backgroundColor: "color-mix(in srgb, var(--brand-primary) 15%, transparent)",
                    color: "var(--brand-primary)",
                  }}
                >
                  <Icon className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-[13px] font-bold leading-tight truncate">{title}</div>
                  <div
                    className="text-[11.5px] leading-snug mt-0.5 truncate"
                    style={{ color: "var(--text-muted)" }}
                  >
                    {desc}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* RIGHT AUTH PANEL */}
        <div
          className="lg:col-span-5 p-5 sm:p-8 lg:p-10 flex flex-col justify-between gap-6"
          style={{ backgroundColor: "var(--bg-surface)" }}
        >
          {/* Desktop top-right language & theme switches */}
          <div className="hidden lg:flex items-center justify-end gap-1.5">
            <button
              type="button"
              onClick={() => setLang(lang === UiLanguage.VI ? UiLanguage.EN : UiLanguage.VI)}
              className="glass-pill h-8 px-3 rounded-full text-[11.5px] font-bold transition hover:opacity-85"
            >
              {lang === UiLanguage.VI ? "VI" : "EN"}
            </button>
            <button
              type="button"
              onClick={() => setDarkMode(!darkMode)}
              className="glass-pill h-8 w-8 rounded-full inline-flex items-center justify-center transition hover:opacity-85"
              aria-label="Toggle theme"
            >
              {darkMode ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
            </button>
          </div>

          {/* Main Login Content */}
          <div className="space-y-6 my-auto">
            <div className="space-y-1.5 text-center lg:text-left">
              <h2 className="text-[22px] sm:text-[24px] font-extrabold tracking-tight">
                {showEmailForm && authMode === "register"
                  ? t("Create your account", "Tạo tài khoản mới")
                  : t("Welcome back", "Đăng nhập để bắt đầu")}
              </h2>
              <p className="text-[13.5px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                {showEmailForm && authMode === "register"
                  ? t(
                      "Sign up with email to save your lessons, vocabulary, and daily streaks.",
                      "Đăng ký bằng email để lưu bài học, từ vựng và chuỗi ngày học.",
                    )
                  : t(
                      "Continue with your Google account to sync lessons, vocabulary, and daily streaks.",
                      "Tiếp tục với tài khoản Google để đồng bộ bài học, từ vựng và chuỗi ngày học.",
                    )}
              </p>
            </div>

            {error && (
              <div
                className="rounded-xl px-4 py-3 text-[13px] font-medium"
                style={{
                  backgroundColor: "var(--status-error-soft)",
                  color: "var(--status-error-text)",
                }}
              >
                {error}
              </div>
            )}

            {/* Google Sign-In Action Box */}
            <div
              className="rounded-2xl border p-3 sm:p-4 flex flex-col items-center justify-center space-y-3"
              style={{
                backgroundColor: "var(--bg-canvas)",
                borderColor: "var(--border-subtle)",
              }}
            >
              {!clientId ? (
                <div
                  className="w-full rounded-xl px-4 py-3 text-center text-[13px] font-medium"
                  style={{
                    backgroundColor: "var(--status-error-soft)",
                    color: "var(--status-error-text)",
                  }}
                >
                  {t(
                    "Missing NEXT_PUBLIC_GOOGLE_CLIENT_ID in environment config.",
                    "Thiếu cấu hình NEXT_PUBLIC_GOOGLE_CLIENT_ID trong .env.",
                  )}
                </div>
              ) : (
                <>
                  {loading && (
                    <div
                      className="flex items-center gap-2 text-[13px] font-semibold"
                      style={{ color: "var(--brand-primary)" }}
                    >
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>{t("Signing in...", "Đang xác thực tài khoản...")}</span>
                    </div>
                  )}
                  <div
                    ref={googleBtnRef}
                    className={`flex min-h-[44px] w-full max-w-full overflow-hidden items-center justify-center ${
                      loading ? "pointer-events-none opacity-60" : ""
                    }`}
                  />
                  {!gsiReady && !error && (
                    <div
                      className="flex items-center gap-2 text-[12.5px]"
                      style={{ color: "var(--text-muted)" }}
                    >
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>{t("Loading Google Sign-In...", "Đang tải nút đăng nhập Google...")}</span>
                    </div>
                  )}
                </>
              )}

              <div className="w-full pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setShowEmailForm((v) => !v);
                    setError(null);
                  }}
                  className="w-full text-center text-[12.5px] font-semibold underline-offset-4 hover:underline transition-opacity"
                  style={{ color: "var(--text-secondary)" }}
                >
                  {showEmailForm
                    ? t("Hide email sign-in", "Ẩn đăng nhập bằng Email")
                    : t("Or continue with Email & Password", "Hoặc đăng nhập bằng Email & Mật khẩu")}
                </button>
              </div>

              {showEmailForm && (
                <form onSubmit={handleEmailSubmit} className="w-full space-y-2.5 pt-2 border-t" style={{ borderColor: "var(--border-subtle)" }}>
                  {authMode === "register" && (
                    <input
                      type="text"
                      required
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder={t("Display name", "Tên hiển thị")}
                      className="w-full rounded-xl border px-3.5 py-2.5 text-[13.5px] outline-none"
                      style={{
                        backgroundColor: "var(--bg-surface)",
                        borderColor: "var(--border-subtle)",
                        color: "var(--text-primary)",
                      }}
                    />
                  )}
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={t("Email address", "Địa chỉ email")}
                    className="w-full rounded-xl border px-3.5 py-2.5 text-[13.5px] outline-none"
                    style={{
                      backgroundColor: "var(--bg-surface)",
                      borderColor: "var(--border-subtle)",
                      color: "var(--text-primary)",
                    }}
                  />
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      minLength={8}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={t("Password (min 8 chars)", "Mật khẩu (tối thiểu 8 ký tự)")}
                      className="w-full rounded-xl border px-3.5 py-2.5 pr-10 text-[13.5px] outline-none"
                      style={{
                        backgroundColor: "var(--bg-surface)",
                        borderColor: "var(--border-subtle)",
                        color: "var(--text-primary)",
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? t("Hide password", "Ẩn mật khẩu") : t("Show password", "Hiện mật khẩu")}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-lg transition hover:opacity-80"
                      style={{ color: "var(--text-muted)" }}
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  {authMode === "login" && (
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() =>
                          setInfoMsg(
                            t(
                              "You can sign in instantly with Google using the same email, or contact support to reset your password.",
                              "Bạn có thể đăng nhập nhanh bằng Google cùng email, hoặc liên hệ hỗ trợ để đặt lại mật khẩu.",
                            ),
                          )
                        }
                        className="text-[11.5px] font-semibold hover:underline underline-offset-2"
                        style={{ color: "var(--brand-primary)" }}
                      >
                        {t("Forgot password?", "Quên mật khẩu?")}
                      </button>
                    </div>
                  )}
                  {infoMsg && (
                    <div
                      className="rounded-xl px-3 py-2 text-[12px] font-medium"
                      style={{
                        backgroundColor: "var(--brand-primary-soft)",
                        color: "var(--text-secondary)",
                      }}
                    >
                      {infoMsg}
                    </div>
                  )}
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full rounded-xl py-2.5 text-[13.5px] font-bold text-white transition-all disabled:opacity-60"
                    style={{ backgroundColor: "var(--brand-primary)" }}
                  >
                    {loading
                      ? t("Please wait...", "Đang xử lý...")
                      : authMode === "register"
                        ? t("Create account", "Tạo tài khoản")
                        : t("Sign in with Email", "Đăng nhập bằng Email")}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode((m) => (m === "login" ? "register" : "login"));
                      setInfoMsg(null);
                      setError(null);
                    }}
                    className="w-full text-center text-[12px] font-medium"
                    style={{ color: "var(--text-muted)" }}
                  >
                    {authMode === "login"
                      ? t("Don't have an account? Register", "Chưa có tài khoản? Đăng ký ngay")
                      : t("Already have an account? Sign in", "Đã có tài khoản? Đăng nhập")}
                  </button>
                </form>
              )}
            </div>

            {/* Trust / Benefit Pills */}
            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-2">
              {trustBadges.map((item) => (
                <span
                  key={item}
                  className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11.5px] font-semibold border"
                  style={{
                    backgroundColor: "var(--bg-canvas)",
                    borderColor: "var(--border-subtle)",
                    color: "var(--text-secondary)",
                  }}
                >
                  <CheckCircle2
                    className="h-3 w-3 shrink-0"
                    style={{ color: "var(--brand-primary)" }}
                  />
                  <span>{item}</span>
                </span>
              ))}
            </div>
          </div>

          {/* Security Footer */}
          <div
            className="flex items-center justify-center lg:justify-start gap-1.5 border-t pt-4 text-[12px]"
            style={{
              color: "var(--text-muted)",
              borderColor: "var(--border-subtle)",
            }}
          >
            <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
            <span>
              {showEmailForm
                ? t(
                    "Protected with Argon2id encryption & HTTPS",
                    "Bảo mật tài khoản với mã hóa Argon2id & HTTPS",
                  )
                : t(
                    "Secured with Google OAuth 2.0",
                    "Bảo mật 1 chạm qua Google OAuth 2.0",
                  )}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
