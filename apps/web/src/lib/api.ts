import { createApiClient } from "@english-learning/api-client";
import { useAuthStore } from "@/stores/auth-store";

function readCsrfCookie(): string | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie.match(/(?:^|;\s*)luma_csrf_token=([^;]+)/);
  return match ? decodeURIComponent(match[1]) : null;
}

export const apiClient = createApiClient({
  baseUrl: process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001/api/v1",
  getAccessToken: () => useAuthStore.getState().accessToken,
  getCsrfToken: () => useAuthStore.getState().csrfToken ?? readCsrfCookie(),
  onSessionRefreshed: (auth) => {
    useAuthStore.getState().setSession(auth);
  },
  onAuthExpired: () => {
    useAuthStore.getState().clearSession();
  },
});
