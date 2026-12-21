"use client";

import React from "react";
import type { LumaMood } from "@/stores/gamification-store";

interface LumaMascotProps {
  className?: string;
  /** Optional subtle floating/glowing animation */
  animated?: boolean;
  /** Dynamic emotional expression for micro-interactions */
  mood?: LumaMood;
}

/**
 * Cute storybook Panda mascot avatar (Luma Panda Studio brand logo & avatar).
 */
export function LumaPandaAvatar({
  className = "w-9 h-9",
}: {
  className?: string;
  mood?: LumaMood;
}) {
  return (
    <img
      src="/illustrations/panda/panda-logo.png"
      alt="Luma Panda Mascot"
      className={`${className} object-contain select-none`}
    />
  );
}

export function LumaMascot({
  className = "w-7 h-7",
  animated = false,
  mood = "idle",
}: LumaMascotProps) {
  const isCelebrate = mood === "celebrate";
  return (
    <LumaPandaAvatar
      className={`${className} ${
        isCelebrate
          ? "animate-bounce [animation-duration:0.75s]"
          : animated
            ? "animate-bounce [animation-duration:3s]"
            : ""
      }`}
      mood={mood}
    />
  );
}

export function LumaRobotAvatar({ className = "w-9 h-9" }: { className?: string }) {
  return <LumaPandaAvatar className={className} />;
}

export function LumaPrismLogo({ className = "w-8 h-8" }: { className?: string }) {
  return <LumaPandaAvatar className={className} />;
}

const PANDA_MASCOT_BY_VARIANT: Record<
  "speaking" | "listening" | "translate" | "vocab" | "review" | "toeic" | "star" | "study",
  string
> = {
  speaking: "/illustrations/panda/panda-speaking-chat.png",
  listening: "/illustrations/panda/panda-listening-clean.png",
  translate: "/illustrations/panda/panda-translate.png",
  vocab: "/illustrations/panda/panda-vocab.png",
  review: "/illustrations/panda/panda-review-reminder.png",
  toeic: "/illustrations/panda/panda-toeic.png",
  star: "/illustrations/panda/panda-star.png",
  study: "/illustrations/panda/panda-study.png",
};

export function LumaRobotMascot({
  variant = "listening",
  className = "w-72 h-44",
}: {
  variant?: "listening" | "speaking" | "translation";
  className?: string;
}) {
  const pandaVariant = variant === "translation" ? "translate" : variant;
  return (
    <img
      src={PANDA_MASCOT_BY_VARIANT[pandaVariant]}
      alt="Luma Panda Mascot"
      className={`${className} object-contain select-none`}
    />
  );
}

/**
 * Panda Studio mascot illustration for feature hero banners and cards.
 */
export function ThemeMascotImage({
  pandaVariant = "speaking",
  alt,
  className = "",
  onError,
}: {
  robotSrc?: string;
  pandaVariant?: "speaking" | "listening" | "translate" | "vocab" | "review" | "toeic" | "star" | "study";
  alt: string;
  className?: string;
  onError?: React.ReactEventHandler<HTMLImageElement>;
}) {
  const resolvedClass = className.replace(/\bluma-robot-adaptive\b/g, "").trim();

  return (
    <img
      src={PANDA_MASCOT_BY_VARIANT[pandaVariant]}
      alt={`Luma Panda — ${alt}`}
      className={resolvedClass}
      onError={onError}
    />
  );
}
