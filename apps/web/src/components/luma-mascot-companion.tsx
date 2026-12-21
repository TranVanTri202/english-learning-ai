"use client";

import { useEffect, useState } from "react";
import { Flame, Trophy } from "lucide-react";
import { LumaMascot } from "@/components/luma-mascot";
import {
  useGamificationStore,
  type LumaMood,
} from "@/stores/gamification-store";

const PANDA_ART_BY_MOOD: Record<LumaMood, string> = {
  idle: "/illustrations/panda/panda-speaking-chat.png",
  happy: "/illustrations/panda/panda-speaking-chat.png",
  hyped: "/illustrations/panda/panda-star.png",
  celebrate: "/illustrations/panda/panda-star.png",
  encourage: "/illustrations/panda/panda-study.png",
  thinking: "/illustrations/panda/panda-study.png",
};

/**
 * Animated Luma Panda Avatar that swaps expression poses dynamically with CSS float/bounce/shake
 * and falls back cleanly to LumaMascot if an image fails to load.
 */
export function LumaAnimatedAvatar({
  mood = "idle",
  className = "h-12 w-12",
  rounded = "rounded-2xl",
}: {
  mood?: LumaMood;
  className?: string;
  rounded?: string;
}) {
  const [failedSrc, setFailedSrc] = useState<Record<string, boolean>>({});
  const src = PANDA_ART_BY_MOOD[mood] ?? PANDA_ART_BY_MOOD.happy;

  if (failedSrc[src]) {
    return <LumaMascot className={className} mood={mood} animated={mood === "celebrate"} />;
  }

  const animClass =
    mood === "celebrate"
      ? "animate-bounce [animation-duration:0.75s]"
      : mood === "hyped"
        ? "luma-combo-pulse"
        : mood === "encourage"
          ? "luma-shake"
          : "luma-float";

  return (
    <div
      className={`relative shrink-0 overflow-hidden border shadow-md ${rounded} ${className} ${animClass}`}
      style={{
        borderColor:
          mood === "hyped" || mood === "celebrate"
            ? "#F59E0B"
            : mood === "encourage"
              ? "#38BDF8"
              : "var(--brand-primary)",
      }}
    >
      <img
        src={src}
        alt={`Luma ${mood}`}
        onError={() => setFailedSrc((prev) => ({ ...prev, [src]: true }))}
        className="h-full w-full object-cover"
      />
    </div>
  );
}

interface LumaFeedbackOverlayProps {
  t: (en: string, vi: string) => string;
}

/**
 * Global non-blocking floating Mascot Reaction + Combo 🔥 Popup HUD.
 */
export function LumaFeedbackOverlay({ t }: LumaFeedbackOverlayProps) {
  const lastEvent = useGamificationStore((s) => s.lastEvent);
  const clearEvent = useGamificationStore((s) => s.clearEvent);
  const hydrate = useGamificationStore((s) => s.hydrate);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  useEffect(() => {
    if (!lastEvent) return;
    const id = lastEvent.id;
    const timer = window.setTimeout(() => clearEvent(id), 2400);
    return () => window.clearTimeout(timer);
  }, [lastEvent, clearEvent]);

  if (!lastEvent) return null;

  const isEncourage = lastEvent.mood === "encourage";
  const isHotCombo = lastEvent.combo >= 3;

  return (
    <div
      key={lastEvent.id}
      className="pointer-events-none fixed top-14 sm:top-auto sm:bottom-10 inset-x-3 z-[75] flex flex-col items-center gap-1.5 luma-pop-in"
      aria-live="polite"
    >
      <div
        className="flex items-center gap-3 rounded-2xl border px-3.5 py-2.5 shadow-2xl backdrop-blur-md w-fit max-w-full sm:max-w-[340px]"
        style={{
          backgroundColor: isHotCombo
            ? "rgba(249, 115, 22, 0.18)"
            : "var(--bg-surface)",
          borderColor: isHotCombo
            ? "#F97316"
            : isEncourage
              ? "#38BDF8"
              : "var(--brand-primary)",
        }}
      >
        <LumaAnimatedAvatar mood={lastEvent.mood} className="h-12 w-12" />

        <div className="min-w-0 flex-1 space-y-1">
          {lastEvent.combo >= 2 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className="inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[11px] font-extrabold luma-combo-pulse"
                style={{
                  backgroundColor: lastEvent.combo >= 5 ? "#EA580C" : "#F59E0B",
                  color: "#FFFFFF",
                }}
              >
                <Flame className="h-3 w-3 fill-current" />
                Combo x{lastEvent.combo}
              </span>
            </div>
          )}
          <p className="text-[12.5px] font-bold leading-snug" style={{ color: "var(--text-primary)" }}>
            {t(lastEvent.messageEn, lastEvent.messageVi)}
          </p>
        </div>
      </div>
    </div>
  );
}

/**
 * Inline live Combo & Mascot cheer strip used inside game arenas.
 */
export function InlineMascotComboBar({
  t,
  extraLabel,
}: {
  t: (en: string, vi: string) => string;
  extraLabel?: string;
}) {
  const combo = useGamificationStore((s) => s.combo);
  const bestCombo = useGamificationStore((s) => s.bestCombo);
  const mood = useGamificationStore((s) => s.mood);

  return (
    <div
      className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border px-3.5 py-2"
      style={{
        backgroundColor: combo >= 3 ? "rgba(249, 115, 22, 0.1)" : "var(--bg-elevated)",
        borderColor: combo >= 3 ? "rgba(249, 115, 22, 0.45)" : "var(--border-subtle)",
      }}
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <LumaAnimatedAvatar mood={mood} className="h-9 w-9" rounded="rounded-xl" />
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-[12.5px] font-extrabold">
            {combo >= 2 ? (
              <span className="inline-flex items-center gap-1 text-orange-500">
                <Flame className="h-3.5 w-3.5 fill-current" />
                {t(`Combo x${combo}!`, `Chuỗi đúng x${combo}!`)}
              </span>
            ) : (
              <span style={{ color: "var(--text-primary)" }}>
                {extraLabel ?? t("Luma is cheering you on!", "Luma đang đồng hành cùng bạn!")}
              </span>
            )}
          </div>
        </div>
      </div>

      {bestCombo > 0 && (
        <div className="flex items-center gap-1 text-[11.5px] font-extrabold text-amber-500">
          <Trophy className="h-3.5 w-3.5" />
          <span>{t("Best Combo", "Kỷ lục Combo")}: x{bestCombo}</span>
        </div>
      )}
    </div>
  );
}
