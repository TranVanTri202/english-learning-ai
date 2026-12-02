"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Eye, EyeOff, Loader2, Lock, Mail, User } from "lucide-react";
import { LumaMascot } from "./luma-mascot";
import { UiLanguage } from "@english-learning/shared";
import { apiClient } from "@/lib/api";
import { useAuthStore } from "@/stores/auth-store";
import { useUiStore } from "@/stores/ui-store";

export function AuthCard({
  onSuccess,
}: {
  onSuccess?: (mode: "login" | "register") => void;
}) {
  const { lang, setLang, setDarkMode } = useUiStore();
  const setSession = useAuthStore((s) => s.setSession);

  const isDev = process.env.NODE_ENV === "development";
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState(isDev ? "test@luma.ai" : "");
  const [password, setPassword] = useState(isDev ? "Password123!" : "");
  const [showPassword, setShowPassword] = useState(false);
  const [fullName, setFullName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const t = (en: string, vi: string) => (lang === UiLanguage.VI ? vi : en);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const authErr = params.get("auth_error");
    if (authErr === "google_not_configured") {
      setError(
        lang === UiLanguage.VI
          ? "Đăng nhập Google chưa được cấu hình (thiếu GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET trong .env)."
          : "Google Sign-In is not configured yet (missing GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET).",
      );
      window.history.replaceState({}, "", window.location.pathname);
    } else if (authErr === "google_failed") {
      setError(
        lang === UiLanguage.VI
          ? "Đăng nhập bằng Google thất bại. Vui lòng thử lại."
          : "Google Sign-In failed. Please try again.",
      );
      window.history.replaceState({}, "", window.location.pathname);
    }
  }, [lang]);

  const handleGoogleLogin = () => {
    const apiBase =
      process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001/api/v1";
    window.location.href = `${apiBase}/auth/google`;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const auth =
        mode === "login"
          ? await apiClient.login({ email, password })
          : await apiClient.register({ email, password, fullName });

      setSession(auth);
      if (auth.user.preference) {
        setLang(auth.user.preference.uiLanguage === "en" ? UiLanguage.EN : UiLanguage.VI);
        setDarkMode(auth.user.preference.theme === "dark");
      }
      onSuccess?.(mode);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : t("Authentication failed", "Đăng nhập / Đăng ký thất bại"),
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="luma-card mx-auto w-full max-w-[420px] p-7 sm:p-9 space-y-6"
      style={{ backdropFilter: "blur(16px)" }}
    >
      {/* Centered Brand & Heading */}
      <div className="flex flex-col items-center text-center space-y-2.5">
        <div className="inline-flex items-center gap-2.5">
          <div
            className="flex h-10 w-10 items-center justify-center rounded-xl text-white shadow-md"
            style={{ backgroundColor: "var(--brand-primary-action)" }}
          >
            <LumaMascot className="h-9 w-9" />
          </div>
          <span className="text-xl font-extrabold tracking-tight">
            LUMA<span style={{ color: "var(--brand-primary)" }}>AI</span>
          </span>
        </div>

        <div className="pt-1">
          <h2 className="text-2xl font-extrabold tracking-tight">
            {mode === "login"
              ? t("Sign In", "Đăng nhập")
              : t("Create Account", "Đăng ký tài khoản")}
          </h2>
          <p className="mt-1 text-[13px]" style={{ color: "var(--text-secondary)" }}>
            {mode === "login"
              ? t("Welcome back! Ready to learn?", "Chào mừng bạn quay lại!")
              : t("Start your English & TOEIC journey", "Bắt đầu hành trình chinh phục Tiếng Anh & TOEIC")}
          </p>
        </div>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="space-y-4">
        {mode === "register" && (
          <div className="space-y-1.5">
            <label className="text-[12.5px] font-semibold">
              {t("Full Name", "Họ và tên")}
            </label>
            <div className="relative">
              <User
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2"
                style={{ color: "var(--text-muted)" }}
              />
              <input
                type="text"
                required
                minLength={2}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Minh Anh"
                className="w-full rounded-xl border py-2.5 pl-10 pr-3.5 text-[13.5px] outline-none transition focus:border-[var(--brand-primary)]"
                style={{
                  backgroundColor: "var(--bg-canvas)",
                  borderColor: "var(--border-subtle)",
                }}
              />
            </div>
          </div>
        )}

        <div className="space-y-1.5">
          <label className="text-[12.5px] font-semibold">Email</label>
          <div className="relative">
            <Mail
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2"
              style={{ color: "var(--text-muted)" }}
            />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="email@example.com"
              className="w-full rounded-xl border py-2.5 pl-10 pr-3.5 text-[13.5px] outline-none transition focus:border-[var(--brand-primary)]"
              style={{
                backgroundColor: "var(--bg-canvas)",
                borderColor: "var(--border-subtle)",
              }}
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label className="text-[12.5px] font-semibold">
              {t("Password", "Mật khẩu")}
            </label>
          </div>
          <div className="relative">
            <Lock
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2"
              style={{ color: "var(--text-muted)" }}
            />
            <input
              type={showPassword ? "text" : "password"}
              required
              minLength={mode === "register" ? 8 : 1}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-xl border py-2.5 pl-10 pr-10 text-[13.5px] outline-none transition focus:border-[var(--brand-primary)]"
              style={{
                backgroundColor: "var(--bg-canvas)",
                borderColor: "var(--border-subtle)",
              }}
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1 transition hover:opacity-80"
              style={{ color: "var(--text-muted)" }}
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {error && (
          <div
            className="rounded-xl px-3.5 py-2.5 text-[12.5px] font-medium"
            style={{
              backgroundColor: "var(--status-error-soft)",
              color: "var(--status-error-text)",
            }}
          >
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-[14px] font-bold text-white shadow-md transition hover:opacity-95 disabled:opacity-60"
          style={{ backgroundColor: "var(--brand-primary-action)" }}
        >
          {loading && <Loader2 className="h-4 w-4 animate-spin" />}
          <span>
            {mode === "login" ? t("Sign In", "Đăng nhập") : t("Create Account", "Đăng ký ngay")}
          </span>
        </button>
      </form>

      {/* Divider */}
      <div className="relative flex items-center">
        <div
          className="flex-grow border-t"
          style={{ borderColor: "var(--border-subtle)" }}
        />
        <span
          className="mx-3 shrink-0 text-[12px] font-medium"
          style={{ color: "var(--text-muted)" }}
        >
          {t("Or continue with", "Hoặc tiếp tục với")}
        </span>
        <div
          className="flex-grow border-t"
          style={{ borderColor: "var(--border-subtle)" }}
        />
      </div>

      {/* Google Pill Button */}
      <button
        type="button"
        onClick={handleGoogleLogin}
        className="mx-auto flex w-full items-center justify-center gap-2.5 rounded-xl border bg-white px-4 py-2.5 text-[13.5px] font-semibold text-slate-800 shadow-sm transition hover:bg-slate-50"
        style={{ borderColor: "var(--border-subtle)" }}
      >
        <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
          <path
            fill="#4285F4"
            d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
          />
          <path
            fill="#34A853"
            d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
          />
          <path
            fill="#FBBC05"
            d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
          />
          <path
            fill="#EA4335"
            d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
          />
        </svg>
        <span>{t("Continue with Google", "Đăng nhập với Google")}</span>
      </button>

      {/* Bottom Mode Switcher */}
      <div className="text-center text-[13px]" style={{ color: "var(--text-secondary)" }}>
        {mode === "login" ? (
          <>
            {t("Don't have an account?", "Chưa có tài khoản?")}{" "}
            <button
              type="button"
              onClick={() => {
                setMode("register");
                setError(null);
              }}
              className="font-bold hover:underline"
              style={{ color: "var(--brand-primary)" }}
            >
              {t("Sign up now", "Đăng ký ngay")}
            </button>
          </>
        ) : (
          <>
            {t("Already have an account?", "Đã có tài khoản?")}{" "}
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setError(null);
              }}
              className="font-bold hover:underline"
              style={{ color: "var(--brand-primary)" }}
            >
              {t("Sign in", "Đăng nhập")}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
