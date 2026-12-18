import { describe, expect, it } from "vitest";
import { UiLanguage } from "@english-learning/shared";
import { useUiStore } from "./ui-store";

describe("useUiStore", () => {
  it("defaults to Vietnamese and dark mode, and toggles cleanly", () => {
    const initial = useUiStore.getState();
    expect(initial.lang).toBe(UiLanguage.VI);
    expect(initial.darkMode).toBe(true);

    initial.toggleLang();
    expect(useUiStore.getState().lang).toBe(UiLanguage.EN);

    initial.toggleDarkMode();
    expect(useUiStore.getState().darkMode).toBe(false);
  });
});
