import { createApiClient } from "@english-learning/api-client";
import { useAuthStore } from "@/stores/auth-store";

export const apiClient = createApiClient({
  baseUrl: process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001/api/v1",
  getAccessToken: () => useAuthStore.getState().accessToken,
  getCsrfToken: () => useAuthStore.getState().csrfToken,
});
