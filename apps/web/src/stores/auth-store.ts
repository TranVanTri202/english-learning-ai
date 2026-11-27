import { create } from "zustand";
import type { UserPreferenceDto, UserProfileDto } from "@english-learning/contracts";

interface AuthState {
  accessToken: string | null;
  csrfToken: string | null;
  user: UserProfileDto | null;
  initialized: boolean;
  setSession: (payload: {
    accessToken: string;
    csrfToken: string;
    user: UserProfileDto;
  }) => void;
  setUser: (user: UserProfileDto) => void;
  setPreference: (preference: UserPreferenceDto) => void;
  setInitialized: (initialized: boolean) => void;
  clearSession: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  accessToken: null,
  csrfToken: null,
  user: null,
  initialized: false,
  setSession: ({ accessToken, csrfToken, user }) =>
    set({ accessToken, csrfToken, user, initialized: true }),
  setUser: (user) => set({ user }),
  setPreference: (preference) =>
    set((state) => ({
      user: state.user ? { ...state.user, preference } : null,
    })),
  setInitialized: (initialized) => set({ initialized }),
  clearSession: () =>
    set({ accessToken: null, csrfToken: null, user: null, initialized: true }),
}));
