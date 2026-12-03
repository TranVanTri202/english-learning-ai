import { create } from "zustand";
import { UiLanguage } from "@english-learning/shared";

export type ThemeAccent = "sage" | "noel";

interface UiState {
  lang: UiLanguage;
  darkMode: boolean;
  accent: ThemeAccent;
  noelDecor: boolean;
  sidebarCollapsed: boolean;
  setLang: (lang: UiLanguage) => void;
  setDarkMode: (darkMode: boolean) => void;
  setAccent: (accent: ThemeAccent) => void;
  setNoelDecor: (noelDecor: boolean) => void;
  toggleLang: () => void;
  toggleDarkMode: () => void;
  toggleNoelDecor: () => void;
  toggleSidebar: () => void;
}

export const useUiStore = create<UiState>((set) => ({
  lang: UiLanguage.VI,
  darkMode: false,
  accent: "sage",
  noelDecor: false,
  sidebarCollapsed: false,
  setLang: (lang) => set({ lang }),
  setDarkMode: (darkMode) => set({ darkMode }),
  setAccent: (accent) => set({ accent }),
  setNoelDecor: (noelDecor) => set({ noelDecor }),
  toggleLang: () =>
    set((state) => ({
      lang: state.lang === UiLanguage.VI ? UiLanguage.EN : UiLanguage.VI,
    })),
  toggleDarkMode: () => set((state) => ({ darkMode: !state.darkMode })),
  toggleNoelDecor: () => set((state) => ({ noelDecor: !state.noelDecor })),
  toggleSidebar: () => set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
}));
