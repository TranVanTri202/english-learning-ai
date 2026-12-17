import { create } from "zustand";
import { UiLanguage } from "@english-learning/shared";

export type ThemeAccent = "sage" | "lavender" | "noel" | "tet";

interface UiState {
  lang: UiLanguage;
  darkMode: boolean;
  accent: ThemeAccent;
  sidebarCollapsed: boolean;
  setLang: (lang: UiLanguage) => void;
  setDarkMode: (darkMode: boolean) => void;
  setAccent: (accent: ThemeAccent) => void;
  toggleLang: () => void;
  toggleDarkMode: () => void;
  toggleSidebar: () => void;
}

export const useUiStore = create<UiState>((set) => ({
  lang: UiLanguage.VI,
  darkMode: true,
  accent: "lavender",
  sidebarCollapsed: false,
  setLang: (lang) => {
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem("luma_lang", lang);
      } catch {
        // Ignore storage errors
      }
    }
    set({ lang });
  },
  setDarkMode: (darkMode) => {
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem("luma_theme", darkMode ? "dark" : "light");
      } catch {
        // Ignore storage errors
      }
    }
    set({ darkMode });
  },
  setAccent: (accent) => set({ accent }),
  toggleLang: () =>
    set((state) => {
      const next = state.lang === UiLanguage.VI ? UiLanguage.EN : UiLanguage.VI;
      if (typeof window !== "undefined") {
        try {
          window.localStorage.setItem("luma_lang", next);
        } catch {
          // Ignore storage errors
        }
      }
      return { lang: next };
    }),
  toggleDarkMode: () =>
    set((state) => {
      const next = !state.darkMode;
      if (typeof window !== "undefined") {
        try {
          window.localStorage.setItem("luma_theme", next ? "dark" : "light");
        } catch {
          // Ignore storage errors
        }
      }
      return { darkMode: next };
    }),
  toggleSidebar: () => set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
}));
