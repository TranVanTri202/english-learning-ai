import { create } from "zustand";
import { UiLanguage } from "@english-learning/shared";

export type ThemeAccent = "sage" | "ocean" | "indigo" | "amber" | "rose";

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
  darkMode: false,
  accent: "sage",
  sidebarCollapsed: false,
  setLang: (lang) => set({ lang }),
  setDarkMode: (darkMode) => set({ darkMode }),
  setAccent: (accent) => set({ accent }),
  toggleLang: () =>
    set((state) => ({
      lang: state.lang === UiLanguage.VI ? UiLanguage.EN : UiLanguage.VI,
    })),
  toggleDarkMode: () => set((state) => ({ darkMode: !state.darkMode })),
  toggleSidebar: () => set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
}));
