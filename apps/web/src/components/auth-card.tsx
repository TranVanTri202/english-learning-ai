"use client";

import { useState, type FormEvent } from "react";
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
    </div>
  );
}
