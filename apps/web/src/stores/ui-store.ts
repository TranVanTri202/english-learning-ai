import { create } from "zustand";
import { UiLanguage } from "@english-learning/shared";

interface UiState {
  lang: UiLanguage;
  darkMode: boolean;
  sidebarCollapsed: boolean;
  setLang: (lang: UiLanguage) => void;
  setDarkMode: (darkMode: boolean) => void;
  toggleLang: () => void;
  toggleDarkMode: () => void;
  toggleSidebar: () => void;
}

export const useUiStore = create<UiState>((set) => ({
  lang: UiLanguage.VI,
  darkMode: false,
  sidebarCollapsed: false,
  setLang: (lang) => set({ lang }),
  setDarkMode: (darkMode) => set({ darkMode }),
  toggleLang: () =>
    set((state) => ({
      lang: state.lang === UiLanguage.VI ? UiLanguage.EN : UiLanguage.VI,
    })),
  toggleDarkMode: () => set((state) => ({ darkMode: !state.darkMode })),
  toggleSidebar: () => set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
}));
