"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Loader2, LogIn, Sparkles, UserPlus } from "lucide-react";
import { UiLanguage } from "@english-learning/shared";
import { apiClient } from "@/lib/api";
import { useAuthStore } from "@/stores/auth-store";
import { useUiStore } from "@/stores/ui-store";

export function AuthCard({ onSuccess }: { onSuccess?: () => void }) {
  const { lang, setLang, setDarkMode } = useUiStore();
  const setSession = useAuthStore((s) => s.setSession);

  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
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
      onSuccess?.();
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
    <div className="luma-card p-6 md:p-8 max-w-md w-full mx-auto space-y-5">
      <div className="flex items-center gap-3">
        <div
          className="w-10 h-10 rounded-xl flex items-center justify-center"
          style={{ backgroundColor: "var(--brand-primary-action)", color: "#FFFFFF" }}
        >
          <Sparkles className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-lg font-bold">
            {mode === "login"
              ? t("Sign in to Luma AI", "Đăng nhập Luma AI")
              : t("Create your Luma account", "Tạo tài khoản Luma AI")}
          </h2>
          <p className="text-[12.5px]" style={{ color: "var(--text-muted)" }}>
            {t("Sync lessons, vocabulary & progress", "Đồng bộ bài học, từ vựng và tiến độ")}
          </p>
        </div>
      </div>

      <div
        className="grid grid-cols-2 p-1 rounded-xl gap-1"
        style={{ backgroundColor: "var(--bg-elevated)" }}
      >
        <button
          type="button"
          onClick={() => {
            setMode("login");
            setError(null);
          }}
          className="py-2 rounded-lg text-[13px] font-semibold transition-colors"
          style={{
            backgroundColor: mode === "login" ? "var(--bg-surface)" : "transparent",
            color: mode === "login" ? "var(--text-primary)" : "var(--text-muted)",
          }}
        >
          {t("Sign In", "Đăng nhập")}
        </button>
        <button
          type="button"
          onClick={() => {
            setMode("register");
            setError(null);
          }}
          className="py-2 rounded-lg text-[13px] font-semibold transition-colors"
          style={{
            backgroundColor: mode === "register" ? "var(--bg-surface)" : "transparent",
            color: mode === "register" ? "var(--text-primary)" : "var(--text-muted)",
          }}
        >
          {t("Register", "Đăng ký")}
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3.5">
        {mode === "register" && (
          <div className="space-y-1">
            <label className="text-[12.5px] font-medium">
              {t("Full Name", "Họ và tên")}
            </label>
            <input
              type="text"
              required
              minLength={2}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Minh Anh"
              className="w-full px-3.5 py-2.5 rounded-xl border text-[13.5px] outline-none"
              style={{
                backgroundColor: "var(--bg-canvas)",
                borderColor: "var(--border-subtle)",
              }}
            />
          </div>
        )}

        <div className="space-y-1">
          <label className="text-[12.5px] font-medium">Email</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="learner@example.com"
            className="w-full px-3.5 py-2.5 rounded-xl border text-[13.5px] outline-none"
            style={{
              backgroundColor: "var(--bg-canvas)",
              borderColor: "var(--border-subtle)",
            }}
          />
        </div>

        <div className="space-y-1">
          <label className="text-[12.5px] font-medium">
            {t("Password", "Mật khẩu")}
          </label>
          <input
            type="password"
            required
            minLength={mode === "register" ? 8 : 1}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            className="w-full px-3.5 py-2.5 rounded-xl border text-[13.5px] outline-none"
            style={{
              backgroundColor: "var(--bg-canvas)",
              borderColor: "var(--border-subtle)",
            }}
          />
        </div>

        {error && (
          <div
            className="px-3.5 py-2.5 rounded-xl text-[12.5px] font-medium"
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
          className="w-full py-2.5 px-4 rounded-xl font-semibold text-[13.5px] flex items-center justify-center gap-2 disabled:opacity-60"
          style={{ backgroundColor: "var(--brand-primary-action)", color: "#FFFFFF" }}
        >
          {loading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : mode === "login" ? (
            <LogIn className="w-4 h-4" />
          ) : (
            <UserPlus className="w-4 h-4" />
          )}
          <span>
            {mode === "login" ? t("Sign In", "Đăng nhập") : t("Create Account", "Tạo tài khoản")}
          </span>
        </button>
      </form>

      <div className="relative flex items-center py-1">
        <div
          className="flex-grow border-t"
          style={{ borderColor: "var(--border-subtle)" }}
        />
        <span
          className="mx-3 shrink-0 text-[11.5px] font-medium uppercase"
          style={{ color: "var(--text-muted)" }}
        >
          {t("or", "hoặc")}
        </span>
        <div
          className="flex-grow border-t"
          style={{ borderColor: "var(--border-subtle)" }}
        />
      </div>

      <button
        type="button"
        onClick={handleGoogleLogin}
        className="w-full py-2.5 px-4 rounded-xl border font-semibold text-[13.5px] flex items-center justify-center gap-2.5 transition-colors hover:opacity-90"
        style={{
          backgroundColor: "var(--bg-canvas)",
          borderColor: "var(--border-subtle)",
          color: "var(--text-primary)",
        }}
      >
        <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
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
        <span>{t("Continue with Google", "Tiếp tục với Google")}</span>
      </button>
    </div>
  );
}
