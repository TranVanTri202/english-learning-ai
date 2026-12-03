"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Loader2, ShieldCheck } from "lucide-react";
import { LumaMascot } from "./luma-mascot";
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
  const { lang, setLang, setDarkMode } = useUiStore();
  const setSession = useAuthStore((s) => s.setSession);
  const googleBtnRef = useRef<HTMLDivElement | null>(null);

  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [gsiReady, setGsiReady] = useState(false);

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

    const initGoogle = () => {
      const gsi = window.google?.accounts?.id;
      if (!gsi || !googleBtnRef.current) return;

      gsi.initialize({
        client_id: clientId,
        callback: (res) => {
          void handleCredential(res);
        },
      });

      googleBtnRef.current.innerHTML = "";
      gsi.renderButton(googleBtnRef.current, {
        theme: "outline",
        size: "large",
        text: "continue_with",
        shape: "pill",
        width: 320,
        locale: lang === UiLanguage.VI ? "vi" : "en",
      });
      setGsiReady(true);
    };

    if (window.google?.accounts?.id) {
      initGoogle();
      return;
    }

    const existingScript = document.querySelector<HTMLScriptElement>(
      'script[src="https://accounts.google.com/gsi/client"]',
    );
    if (existingScript) {
      existingScript.addEventListener("load", initGoogle);
      return () => existingScript.removeEventListener("load", initGoogle);
    }

    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    script.onload = initGoogle;
    script.onerror = () => {
      setError(
        lang === UiLanguage.VI
          ? "Không tải được Google Sign-In. Vui lòng kiểm tra kết nối mạng."
          : "Failed to load Google Sign-In script.",
      );
    };
    document.head.appendChild(script);
  }, [clientId, handleCredential, lang]);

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
            {t("Sign In", "Đăng nhập")}
          </h2>
          <p className="mt-1 text-[13px]" style={{ color: "var(--text-secondary)" }}>
            {t(
              "Continue with your Google account to start learning",
              "Sử dụng tài khoản Google để bắt đầu học ngay",
            )}
          </p>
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

      {/* Google Sign-In Container */}
      <div className="flex flex-col items-center justify-center space-y-3 py-2">
        {!clientId ? (
          <div
            className="w-full rounded-xl px-3.5 py-3 text-center text-[12.5px] font-medium"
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
                className="flex items-center gap-2 text-[13px] font-medium"
                style={{ color: "var(--text-secondary)" }}
              >
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>{t("Signing in...", "Đang đăng nhập...")}</span>
              </div>
            )}
            <div
              ref={googleBtnRef}
              className={`flex min-h-[44px] items-center justify-center ${
                loading ? "pointer-events-none opacity-60" : ""
              }`}
            />
            {!gsiReady && !error && (
              <div
                className="flex items-center gap-2 text-[12.5px]"
                style={{ color: "var(--text-muted)" }}
              >
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>{t("Loading Google Sign-In...", "Đang tải nút Google...")}</span>
              </div>
            )}
          </>
        )}
      </div>

      <div
        className="flex items-center justify-center gap-1.5 text-center text-[12px]"
        style={{ color: "var(--text-muted)" }}
      >
        <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
        <span>
          {t(
            "One-click sign-in — no password required",
            "Đăng nhập 1 chạm an toàn, không cần mật khẩu",
          )}
        </span>
      </div>
    </div>
  );
}
