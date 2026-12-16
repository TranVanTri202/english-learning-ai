"use client";

import type { ReactNode } from "react";

export type TrackIllustrationId = "basic" | "toeic" | "ielts" | "common" | "communication";

export type TopicIllustrationId =
  | "office"
  | "finance"
  | "hr"
  | "business-travel"
  | "environment"
  | "education"
  | "technology"
  | "society"
  | "routine"
  | "emotion"
  | "health"
  | "mindset"
  | "cafe"
  | "social"
  | "meeting"
  | "travel";

export function TrackIllustration({
  id,
  className = "w-24 h-24",
}: {
  id: TrackIllustrationId;
  className?: string;
}) {
  switch (id) {
    case "toeic":
      return (
        <svg viewBox="0 0 120 120" fill="none" className={className} aria-hidden="true">
          <circle cx="60" cy="60" r="52" fill="#6B9D89" fillOpacity="0.14" />
          <rect x="24" y="42" width="72" height="50" rx="12" fill="#6B9D89" />
          <rect x="24" y="42" width="72" height="22" rx="10" fill="#4E7E6A" />
          <path
            d="M46 42V34C46 30.686 48.686 28 52 28H68C71.314 28 74 30.686 74 34V42"
            stroke="#4E7E6A"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <rect x="52" y="57" width="16" height="10" rx="4" fill="#F5D99B" />
          <circle cx="92" cy="30" r="9" fill="#F5D99B" />
          <path d="M88.5 30L91 32.5L96 27.5" stroke="#4E7E6A" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "ielts":
      return (
        <svg viewBox="0 0 120 120" fill="none" className={className} aria-hidden="true">
          <circle cx="60" cy="60" r="52" fill="#A6A1D9" fillOpacity="0.16" />
          <path d="M60 28L100 46L60 64L20 46L60 28Z" fill="#7C74C7" />
          <path d="M34 54V74C34 80 46 86 60 86C74 86 86 80 86 74V54" fill="#A6A1D9" />
          <path d="M94 49V72" stroke="#F5D99B" strokeWidth="4" strokeLinecap="round" />
          <circle cx="94" cy="76" r="5" fill="#F5D99B" />
          <rect x="47" y="68" width="26" height="4" rx="2" fill="#ffffff" fillOpacity="0.8" />
          <rect x="52" y="75" width="16" height="3.5" rx="1.75" fill="#ffffff" fillOpacity="0.55" />
        </svg>
      );
    case "common":
      return (
        <svg viewBox="0 0 120 120" fill="none" className={className} aria-hidden="true">
          <circle cx="60" cy="60" r="52" fill="#F5D99B" fillOpacity="0.22" />
          <rect x="28" y="28" width="54" height="68" rx="10" fill="#E8B85C" />
          <rect x="34" y="34" width="48" height="62" rx="8" fill="#FFFDF8" />
          <rect x="43" y="46" width="28" height="5" rx="2.5" fill="#6B9D89" />
          <rect x="43" y="57" width="32" height="4" rx="2" fill="#D4CFC4" />
          <rect x="43" y="66" width="24" height="4" rx="2" fill="#D4CFC4" />
          <circle cx="86" cy="36" r="14" fill="#6B9D89" />
          <path d="M86 28V36L91 39" stroke="#FFFDF8" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "communication":
      return (
        <svg viewBox="0 0 120 120" fill="none" className={className} aria-hidden="true">
          <circle cx="60" cy="60" r="52" fill="#E07A5F" fillOpacity="0.15" />
          <rect x="22" y="30" width="56" height="38" rx="14" fill="#E07A5F" />
          <path d="M34 68L26 78L44 68H34Z" fill="#E07A5F" />
          <circle cx="39" cy="49" r="3.5" fill="#FFF8F5" />
          <circle cx="50" cy="49" r="3.5" fill="#FFF8F5" />
          <circle cx="61" cy="49" r="3.5" fill="#FFF8F5" />
          <rect x="44" y="56" width="54" height="34" rx="14" fill="#6B9D89" />
          <path d="M84 90L94 98L76 90H84Z" fill="#6B9D89" />
          <rect x="56" y="69" width="30" height="4" rx="2" fill="#FFFDF8" />
          <rect x="56" y="77" width="20" height="4" rx="2" fill="#FFFDF8" fillOpacity="0.7" />
        </svg>
      );
  }
}

export function TopicIllustration({
  id,
  className = "w-14 h-14",
}: {
  id: TopicIllustrationId;
  className?: string;
}) {
  const wrap = (bg: string, children: ReactNode) => (
    <svg viewBox="0 0 72 72" fill="none" className={className} aria-hidden="true">
      <rect width="72" height="72" rx="20" fill={bg} fillOpacity="0.16" />
      {children}
    </svg>
  );

  switch (id) {
    case "office":
      return wrap("#6B9D89", <>
        <rect x="18" y="16" width="36" height="42" rx="6" fill="#6B9D89" />
        <rect x="24" y="24" width="24" height="4" rx="2" fill="#FFFDF8" />
        <rect x="24" y="33" width="18" height="3.5" rx="1.75" fill="#FFFDF8" fillOpacity="0.8" />
        <rect x="24" y="41" width="22" height="3.5" rx="1.75" fill="#FFFDF8" fillOpacity="0.8" />
        <circle cx="48" cy="50" r="8" fill="#F5D99B" />
        <path d="M45 50L47.2 52.2L51.5 47.8" stroke="#4E7E6A" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      </>);
    case "finance":
      return wrap("#E8B85C", <>
        <rect x="16" y="40" width="9" height="16" rx="3" fill="#6B9D89" />
        <rect x="31" y="30" width="9" height="26" rx="3" fill="#4E7E6A" />
        <rect x="46" y="20" width="9" height="36" rx="3" fill="#E8B85C" />
        <path d="M18 30L34 22L50 15" stroke="#E07A5F" strokeWidth="3" strokeLinecap="round" />
      </>);
    case "hr":
      return wrap("#A6A1D9", <>
        <circle cx="36" cy="26" r="10" fill="#7C74C7" />
        <path d="M20 54C20 45.163 27.163 38 36 38C44.837 38 52 45.163 52 54" fill="#A6A1D9" />
        <circle cx="54" cy="24" r="6" fill="#F5D99B" />
      </>);
    case "business-travel":
      return wrap("#5B9BD5", <>
        <path d="M16 42L56 22L44 54L36 42L16 42Z" fill="#5B9BD5" />
        <path d="M36 42L56 22" stroke="#FFFDF8" strokeWidth="2.2" strokeLinecap="round" />
      </>);
    case "environment":
      return wrap("#6B9D89", <>
        <path d="M22 50C22 30 36 18 54 18C54 36 44 52 24 52" fill="#6B9D89" />
        <path d="M20 54C28 46 38 36 48 26" stroke="#FFFDF8" strokeWidth="2.8" strokeLinecap="round" />
      </>);
    case "education":
      return wrap("#7C74C7", <>
        <rect x="16" y="24" width="18" height="28" rx="4" fill="#7C74C7" />
        <rect x="38" y="24" width="18" height="28" rx="4" fill="#A6A1D9" />
        <circle cx="36" cy="20" r="6" fill="#F5D99B" />
      </>);
    case "technology":
      return wrap("#4E7E6A", <>
        <rect x="22" y="22" width="28" height="28" rx="7" fill="#4E7E6A" />
        <rect x="29" y="29" width="14" height="14" rx="3" fill="#F5D99B" />
        <path d="M30 14V22M42 14V22M30 50V58M42 50V58M14 30H22M14 42H22M50 30H58M50 42H58" stroke="#6B9D89" strokeWidth="3" strokeLinecap="round" />
      </>);
    case "society":
      return wrap("#E07A5F", <>
        <rect x="16" y="30" width="14" height="26" rx="3" fill="#E07A5F" />
        <rect x="33" y="18" width="16" height="38" rx="3" fill="#6B9D89" />
        <rect x="52" y="36" width="8" height="20" rx="2" fill="#F5D99B" />
      </>);
    case "routine":
      return wrap("#E8B85C", <>
        <circle cx="36" cy="36" r="19" fill="#E8B85C" />
        <circle cx="36" cy="36" r="14" fill="#FFFDF8" />
        <path d="M36 27V36L43 40" stroke="#4E7E6A" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
      </>);
    case "emotion":
      return wrap("#E07A5F", <>
        <path d="M36 54C36 54 18 42.5 18 29.5C18 23.5 22.5 19 28 19C31.5 19 34.5 21 36 23.8C37.5 21 40.5 19 44 19C49.5 19 54 23.5 54 29.5C54 42.5 36 54 36 54Z" fill="#E07A5F" />
      </>);
    case "health":
      return wrap("#6B9D89", <>
        <circle cx="36" cy="36" r="18" fill="#6B9D89" />
        <path d="M22 37H29L33 28L39 45L43 37H50" stroke="#FFFDF8" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      </>);
    case "mindset":
      return wrap("#A6A1D9", <>
        <circle cx="36" cy="31" r="14" fill="#F5D99B" />
        <rect x="29" y="45" width="14" height="5" rx="2.5" fill="#7C74C7" />
        <rect x="31" y="52" width="10" height="4" rx="2" fill="#A6A1D9" />
      </>);
    case "cafe":
      return wrap("#E07A5F", <>
        <path d="M20 30H48V44C48 50.627 42.627 56 36 56H32C25.373 56 20 50.627 20 44V30Z" fill="#E07A5F" />
        <path d="M48 34H53C55.761 34 58 36.239 58 39C58 41.761 55.761 44 53 44H48" stroke="#E07A5F" strokeWidth="3.5" />
        <path d="M28 22C28 19 30 19 30 16M36 22C36 19 38 19 38 16M44 22C44 19 46 19 46 16" stroke="#E8B85C" strokeWidth="2.5" strokeLinecap="round" />
      </>);
    case "social":
      return wrap("#6B9D89", <>
        <rect x="16" y="22" width="30" height="22" rx="9" fill="#6B9D89" />
        <rect x="28" y="34" width="28" height="20" rx="9" fill="#F5D99B" />
      </>);
    case "meeting":
      return wrap("#7C74C7", <>
        <rect x="16" y="20" width="40" height="28" rx="6" fill="#7C74C7" />
        <path d="M24 38L32 30L39 35L48 26" stroke="#F5D99B" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M36 48V56M28 56H44" stroke="#A6A1D9" strokeWidth="3" strokeLinecap="round" />
      </>);
    case "travel":
      return wrap("#5B9BD5", <>
        <path d="M36 16C27.163 16 20 23.163 20 32C20 43.5 36 56 36 56C36 56 52 43.5 52 32C52 23.163 44.837 16 36 16Z" fill="#5B9BD5" />
        <circle cx="36" cy="31" r="6" fill="#FFFDF8" />
      </>);
  }
}

export function HeroStudyIllustration({ className = "w-40 h-32" }: { className?: string }) {
  return (
    <svg viewBox="0 0 220 150" fill="none" className={className} aria-hidden="true">
      <ellipse cx="110" cy="132" rx="84" ry="10" fill="#6FB89D" fillOpacity="0.12" />
      <rect x="34" y="24" width="152" height="96" rx="22" fill="#488C73" fillOpacity="0.16" />
      <rect x="46" y="34" width="90" height="72" rx="14" fill="#488C73" />
      <rect x="56" y="46" width="52" height="7" rx="3.5" fill="#F5D08A" />
      <rect x="56" y="60" width="66" height="5" rx="2.5" fill="#EFF4F1" fillOpacity="0.85" />
      <rect x="56" y="71" width="48" height="5" rx="2.5" fill="#EFF4F1" fillOpacity="0.6" />
      <circle cx="152" cy="70" r="28" fill="#B5AEEB" />
      <path d="M145 58L164 70L145 82V58Z" fill="#FFFDF8" />
      <circle cx="174" cy="34" r="11" fill="#F5D08A" />
      <circle cx="38" cy="108" r="8" fill="#E8886F" />
    </svg>
  );
}

export function LessonCoverIllustration({
  seed,
  sourceType,
  className = "w-full h-full",
}: {
  seed: string;
  sourceType?: string;
  className?: string;
}) {
  const hash = seed.split("").reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const variant = hash % 4;
  const palettes = [
    { bg: "#1c332b", accent: "#6FB89D", pop: "#F5D08A" },
    { bg: "#24203b", accent: "#B5AEEB", pop: "#F5D08A" },
    { bg: "#35261e", accent: "#E8886F", pop: "#F5D08A" },
    { bg: "#1d2d3a", accent: "#78B7D0", pop: "#6FB89D" },
  ];
  const p = palettes[variant];
  const isAudio = sourceType === "UPLOAD_MP3";

  return (
    <svg viewBox="0 0 320 180" fill="none" className={className} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="320" height="180" fill={p.bg} />
      <circle cx="270" cy="36" r="64" fill={p.accent} fillOpacity="0.16" />
      <circle cx="48" cy="156" r="54" fill={p.pop} fillOpacity="0.12" />
      {isAudio ? (
        <>
          <rect x="108" y="68" width="12" height="44" rx="6" fill={p.accent} />
          <rect x="130" y="50" width="12" height="80" rx="6" fill={p.pop} />
          <rect x="152" y="60" width="12" height="60" rx="6" fill={p.accent} />
          <rect x="174" y="42" width="12" height="96" rx="6" fill="#EFF4F1" fillOpacity="0.9" />
          <rect x="196" y="64" width="12" height="52" rx="6" fill={p.accent} />
        </>
      ) : (
        <>
          <rect x="96" y="46" width="128" height="88" rx="18" fill={p.accent} fillOpacity="0.22" stroke={p.accent} strokeWidth="2" />
          <circle cx="160" cy="90" r="24" fill={p.accent} />
          <path d="M154 79L172 90L154 101V79Z" fill="#0E1412" />
          <rect x="114" y="120" width="44" height="5" rx="2.5" fill={p.pop} fillOpacity="0.85" />
          <rect x="164" y="120" width="42" height="5" rx="2.5" fill="#EFF4F1" fillOpacity="0.35" />
        </>
      )}
    </svg>
  );
}
