"use client";

import React from "react";
import { useUiStore } from "@/stores/ui-store";

interface LumaMascotProps {
  className?: string;
  /** Optional subtle floating/glowing animation */
  animated?: boolean;
}

/**
 * Luma Firefly Mascot — cute round glowing firefly wearing headphones.
 * Designed to stay crisp from 24px (navbar) up to hero/card sizes.
 */
export function LumaMascot({ className = "w-7 h-7", animated = false }: LumaMascotProps) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`${className} ${animated ? "animate-bounce [animation-duration:3s]" : ""}`}
      aria-hidden="true"
    >
      <defs>
        {/* Warm firefly glow gradient */}
        <radialGradient id="lumaGlow" cx="50%" cy="68%" r="55%">
          <stop offset="0%" stopColor="#FFF7B2" />
          <stop offset="55%" stopColor="#FDE047" />
          <stop offset="100%" stopColor="#F59E0B" />
        </radialGradient>
        <radialGradient id="lumaHalo" cx="50%" cy="65%" r="50%">
          <stop offset="0%" stopColor="#FEF08A" stopOpacity="0.65" />
          <stop offset="100%" stopColor="#FEF08A" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Soft outer glow behind the lantern tail */}
      <circle cx="32" cy="40" r="22" fill="url(#lumaHalo)" />

      {/* Cute translucent wings */}
      <ellipse
        cx="16"
        cy="34"
        rx="10"
        ry="6.5"
        transform="rotate(-24 16 34)"
        fill="#FFFFFF"
        fillOpacity="0.72"
        stroke="#E2E8F0"
        strokeWidth="1.5"
      />
      <ellipse
        cx="48"
        cy="34"
        rx="10"
        ry="6.5"
        transform="rotate(24 48 34)"
        fill="#FFFFFF"
        fillOpacity="0.72"
        stroke="#E2E8F0"
        strokeWidth="1.5"
      />

      {/* Glowing antennae */}
      <path
        d="M25 17C23 11 19 9 17 10"
        stroke="#1E293B"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <circle cx="16.5" cy="10" r="2.8" fill="#FDE047" stroke="#F59E0B" strokeWidth="1" />

      <path
        d="M39 17C41 11 45 9 47 10"
        stroke="#1E293B"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <circle cx="47.5" cy="10" r="2.8" fill="#FDE047" stroke="#F59E0B" strokeWidth="1" />

      {/* Headphone band */}
      <path
        d="M15 30C15 19.5 22.6 12.5 32 12.5C41.4 12.5 49 19.5 49 30"
        stroke="#0F172A"
        strokeWidth="3.5"
        strokeLinecap="round"
      />

      {/* Firefly glowing lantern body */}
      <ellipse cx="32" cy="43" rx="13" ry="11.5" fill="url(#lumaGlow)" stroke="#D97706" strokeWidth="1.4" />
      {/* Subtle lantern highlight */}
      <ellipse cx="28" cy="46" rx="4.5" ry="2.8" fill="#FFFFFF" fillOpacity="0.55" />

      {/* Firefly cute round head */}
      <circle cx="32" cy="28" r="14" fill="#FFFDF5" stroke="#1E293B" strokeWidth="1.8" />

      {/* Headphone ear cups */}
      <rect x="12.5" y="24" width="6" height="11" rx="3" fill="#0F172A" />
      <rect x="14" y="26.5" width="2.2" height="6" rx="1.1" fill="#38BDF8" />
      <rect x="45.5" y="24" width="6" height="11" rx="3" fill="#0F172A" />
      <rect x="47.8" y="26.5" width="2.2" height="6" rx="1.1" fill="#38BDF8" />

      {/* Cute glossy eyes */}
      <circle cx="26.5" cy="27.5" r="2.7" fill="#0F172A" />
      <circle cx="25.6" cy="26.5" r="1" fill="#FFFFFF" />

      <circle cx="37.5" cy="27.5" r="2.7" fill="#0F172A" />
      <circle cx="36.6" cy="26.5" r="1" fill="#FFFFFF" />

      {/* Rosy blush cheeks */}
      <ellipse cx="22.8" cy="31" rx="2.3" ry="1.3" fill="#FDA4AF" fillOpacity="0.8" />
      <ellipse cx="41.2" cy="31" rx="2.3" ry="1.3" fill="#FDA4AF" fillOpacity="0.8" />

      {/* Happy little smile */}
      <path
        d="M29 31.8C30.2 33.4 33.8 33.4 35 31.8"
        stroke="#0F172A"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function LumaPrismLogo({ className = "w-8 h-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 36 36" className={className} fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="lumaPrismG1" x1="4" y1="4" x2="32" y2="32" gradientUnits="userSpaceOnUse">
          <stop stopColor="#38BDF8" />
          <stop offset="0.5" stopColor="#818CF8" />
          <stop offset="1" stopColor="#2DD4BF" />
        </linearGradient>
        <linearGradient id="lumaPrismG2" x1="18" y1="2" x2="32" y2="26" gradientUnits="userSpaceOnUse">
          <stop stopColor="#CCFBF1" stopOpacity="0.95" />
          <stop offset="1" stopColor="#0F766E" stopOpacity="0.85" />
        </linearGradient>
      </defs>
      <polygon points="18,3 31,10.5 31,25.5 18,33 5,25.5 5,10.5" fill="url(#lumaPrismG1)" opacity="0.94" />
      <polygon points="18,3 31,10.5 18,18 5,10.5" fill="#FFFFFF" opacity="0.48" />
      <polygon points="18,18 31,10.5 31,25.5 18,33" fill="url(#lumaPrismG2)" opacity="0.74" />
      <polygon points="18,18 5,10.5 5,25.5 18,33" fill="#0F172A" opacity="0.14" />
    </svg>
  );
}

interface LumaRobotMascotProps {
  variant?: "listening" | "speaking" | "translation";
  className?: string;
}

/**
 * Cute gender-neutral Pixar/Nordic-style AI Robot companion mascot.
 * Automatically adapts its palette between Mint Teal (default) & Lavender Purple.
 */
export function LumaRobotMascot({
  variant = "listening",
  className = "w-72 h-44",
}: LumaRobotMascotProps) {
  const accent = useUiStore((s) => s.accent);
  const isLav = accent === "lavender";
  const isNoel = accent === "noel";
  const isTet = accent === "tet";

  const primary = isLav ? "#988FD4" : isTet ? "#DC2626" : "#14B8A6";
  const primaryDark = isLav ? "#766CB8" : isTet ? "#991B1B" : "#0F766E";
  const primaryGlow = isLav ? "#D8D3F5" : isTet ? "#FBBF24" : "#5EEAD4";
  const softBlob = isLav ? "#EAE6FA" : isTet ? "#FEE2E2" : "#CCFBF1";
  const eyeColor = isLav ? "#D8D3F5" : isTet ? "#FDE047" : "#5EEAD4";
  const cheekColor = isLav ? "#F472B6" : isTet ? "#FB7185" : "#FDA4AF";

  const uid = `lumaBot_${variant}`;

  return (
    <svg
      viewBox="0 0 360 220"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Luma AI Robot Mascot"
    >
      <defs>
        <radialGradient id={`${uid}_aura`} cx="50%" cy="55%" r="50%">
          <stop offset="0%" stopColor={primaryGlow} stopOpacity="0.45" />
          <stop offset="100%" stopColor={primaryGlow} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${uid}_body`} x1="140" y1="55" x2="230" y2="205" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="65%" stopColor="#F1F5F9" />
          <stop offset="100%" stopColor="#E2E8F0" />
        </linearGradient>
        <linearGradient id={`${uid}_visor`} x1="145" y1="78" x2="215" y2="132" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1E293B" />
          <stop offset="100%" stopColor="#0F172A" />
        </linearGradient>
        <linearGradient id={`${uid}_accent`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={primaryGlow} />
          <stop offset="55%" stopColor={primary} />
          <stop offset="100%" stopColor={primaryDark} />
        </linearGradient>
        <filter id={`${uid}_shadow`} x="-15%" y="-15%" width="130%" height="135%">
          <feDropShadow dx="0" dy="8" stdDeviation="8" floodColor={primaryDark} floodOpacity="0.16" />
        </filter>
      </defs>

      {/* Soft Ambient Aura Blob */}
      <ellipse cx="185" cy="128" rx="125" ry="78" fill={`url(#${uid}_aura)`} />
      <path
        d="M80 185C75 140 112 108 165 112C210 115 268 100 288 148C302 182 276 205 230 205H115C90 205 82 198 80 185Z"
        fill={softBlob}
        fillOpacity="0.52"
      />

      {/* Variant-specific floating holographic props */}
      {variant === "listening" && (
        <>
          {/* Left Floating Video Player Card */}
          <g filter={`url(#${uid}_shadow)`}>
            <rect x="26" y="64" width="76" height="54" rx="14" fill="#FFFFFF" fillOpacity="0.92" />
            <rect x="34" y="72" width="60" height="32" rx="8" fill={softBlob} />
            <circle cx="64" cy="88" r="10" fill={primary} />
            <polygon points="61,83 70,88 61,93" fill="#FFFFFF" />
            <rect x="36" y="109" width="38" height="4" rx="2" fill={primary} fillOpacity="0.45" />
          </g>
          {/* Floating Soundwave Bars */}
          <g fill={primary} fillOpacity="0.8">
            <rect x="40" y="138" width="5" height="14" rx="2.5" />
            <rect x="50" y="130" width="5" height="28" rx="2.5" />
            <rect x="60" y="136" width="5" height="18" rx="2.5" />
            <rect x="70" y="126" width="5" height="34" rx="2.5" />
            <rect x="80" y="134" width="5" height="20" rx="2.5" />
          </g>
          {/* Right Floating AI Speech Pill */}
          <g filter={`url(#${uid}_shadow)`}>
            <rect x="260" y="56" width="66" height="40" rx="16" fill="#FFFFFF" fillOpacity="0.95" />
            <path d="M272 96L264 106L284 96H272Z" fill="#FFFFFF" fillOpacity="0.95" />
            <text x="279" y="81" fill={primaryDark} fontSize="16" fontWeight="800" fontFamily="sans-serif">AI</text>
            <circle cx="311" cy="68" r="3.5" fill={primary} />
          </g>
          {/* Cute Leaf Accent */}
          <path d="M286 196C286 164 308 144 332 146C330 174 312 196 286 196Z" fill={primary} fillOpacity="0.35" />
          <path d="M286 196C282 172 266 156 248 158C252 180 268 196 286 196Z" fill={primary} fillOpacity="0.22" />
        </>
      )}

      {variant === "speaking" && (
        <>
          {/* Right Floating "Let's practice!" Speech Bubble */}
          <g filter={`url(#${uid}_shadow)`}>
            <rect x="238" y="34" width="110" height="52" rx="18" fill="#FFFFFF" fillOpacity="0.95" />
            <path d="M254 86L242 98L268 86H254Z" fill="#FFFFFF" fillOpacity="0.95" />
            <text x="252" y="56" fill={primaryDark} fontSize="12" fontWeight="800" fontFamily="sans-serif">Let&apos;s practice</text>
            <text x="252" y="73" fill={primary} fontSize="12" fontWeight="800" fontFamily="sans-serif">English! ✨</text>
          </g>
          {/* Left Floating Mic Wave Pill */}
          <g filter={`url(#${uid}_shadow)`}>
            <rect x="34" y="96" width="68" height="42" rx="15" fill="#FFFFFF" fillOpacity="0.94" />
            <circle cx="54" cy="117" r="11" fill={softBlob} />
            <rect x="51.5" y="110" width="5" height="9" rx="2.5" fill={primaryDark} />
            <path d="M48 117C48 120.5 50.6 123 54 123C57.4 123 60 120.5 60 117" stroke={primaryDark} strokeWidth="1.8" strokeLinecap="round" />
            <rect x="72" y="111" width="4" height="12" rx="2" fill={primary} />
            <rect x="79" y="107" width="4" height="20" rx="2" fill={primary} />
            <rect x="86" y="113" width="4" height="8" rx="2" fill={primary} />
          </g>
          {/* Cute Mini Books */}
          <rect x="272" y="176" width="54" height="12" rx="4" fill={primary} fillOpacity="0.7" />
          <rect x="278" y="164" width="46" height="12" rx="4" fill={primaryGlow} />
        </>
      )}

      {variant === "translation" && (
        <>
          {/* Left Floating VI Pill */}
          <g filter={`url(#${uid}_shadow)`}>
            <rect x="28" y="66" width="70" height="40" rx="14" fill="#FFFFFF" fillOpacity="0.95" />
            <circle cx="48" cy="86" r="10" fill={softBlob} />
            <text x="41" y="90" fill={primaryDark} fontSize="10.5" fontWeight="800" fontFamily="sans-serif">VI</text>
            <rect x="64" y="81" width="24" height="4" rx="2" fill={primary} fillOpacity="0.6" />
            <rect x="64" y="89" width="16" height="4" rx="2" fill={primary} fillOpacity="0.35" />
          </g>
          {/* Right Floating EN Pill */}
          <g filter={`url(#${uid}_shadow)`}>
            <rect x="262" y="60" width="74" height="42" rx="14" fill="#FFFFFF" fillOpacity="0.95" />
            <circle cx="282" cy="81" r="10" fill={primary} />
            <text x="275" y="85" fill="#FFFFFF" fontSize="10" fontWeight="800" fontFamily="sans-serif">EN</text>
            <rect x="298" y="76" width="26" height="4" rx="2" fill={primaryDark} fillOpacity="0.55" />
            <rect x="298" y="84" width="18" height="4" rx="2" fill={primary} fillOpacity="0.35" />
          </g>
          {/* Sparkles */}
          <path d="M98 140L101 148L109 151L101 154L98 162L95 154L87 151L95 148L98 140Z" fill={primary} />
          <path d="M276 144L278 150L284 152L278 154L276 160L274 154L268 152L274 150L276 144Z" fill={primaryGlow} />
        </>
      )}

      {/* Ground Float Shadow */}
      <ellipse cx="180" cy="204" rx="52" ry="8" fill={primaryDark} fillOpacity="0.14" />

      {/* Main Cute AI Robot Character */}
      <g filter={`url(#${uid}_shadow)`}>
        {/* Floating Antenna (hidden under Santa Hat in Noel mode) */}
        {!isNoel && (
          <>
            <line x1="180" y1="54" x2="180" y2="34" stroke={primaryDark} strokeWidth="4" strokeLinecap="round" />
            <circle cx="180" cy="28" r="8.5" fill={`url(#${uid}_accent)`} />
            <circle cx="177.5" cy="25.5" r="2.8" fill="#FFFFFF" fillOpacity="0.8" />
          </>
        )}

        {/* Headphone Arch */}
        <path
          d="M126 98C126 64 149 46 180 46C211 46 234 64 234 98"
          stroke={`url(#${uid}_accent)`}
          strokeWidth="8"
          strokeLinecap="round"
        />

        {/* Robot Rounded Body */}
        <path
          d="M142 152C142 140 154 134 180 134C206 134 218 140 218 152L213 184C211 194 201 199 180 199C159 199 149 194 147 184L142 152Z"
          fill={`url(#${uid}_body)`}
          stroke="#FFFFFF"
          strokeWidth="2"
        />
        {/* Chest Glow Core (Mini Luma Prism) */}
        <circle cx="180" cy="166" r="14" fill={softBlob} />
        <polygon points="180,156 189,161 189,171 180,176 171,171 171,161" fill={`url(#${uid}_accent)`} />
        <polygon points="180,156 189,161 180,166 171,161" fill="#FFFFFF" fillOpacity="0.45" />

        {/* Left Floating Arm */}
        <rect
          x="118"
          y="144"
          width="17"
          height="34"
          rx="8.5"
          transform="rotate(20 126 161)"
          fill={`url(#${uid}_body)`}
          stroke="#FFFFFF"
          strokeWidth="1.5"
        />
        {/* Right Waving Arm */}
        <rect
          x="224"
          y="128"
          width="17"
          height="36"
          rx="8.5"
          transform="rotate(-38 232 146)"
          fill={`url(#${uid}_body)`}
          stroke="#FFFFFF"
          strokeWidth="1.5"
        />
        <circle cx="242" cy="128" r="6" fill={`url(#${uid}_accent)`} />

        {/* Cute Neck Ring */}
        <rect x="166" y="130" width="28" height="9" rx="4.5" fill={primaryDark} fillOpacity="0.75" />

        {/* Robot Glossy Pill Head */}
        <rect
          x="130"
          y="54"
          width="100"
          height="78"
          rx="34"
          fill={`url(#${uid}_body)`}
          stroke="#FFFFFF"
          strokeWidth="2.5"
        />
        {/* Head Specular Highlight */}
        <ellipse cx="164" cy="64" rx="22" ry="5" fill="#FFFFFF" fillOpacity="0.9" />

        {/* Headphone Ear Cups */}
        <rect x="118" y="78" width="16" height="34" rx="8" fill={`url(#${uid}_accent)`} />
        <rect x="122" y="85" width="5" height="20" rx="2.5" fill="#FFFFFF" fillOpacity="0.7" />
        <rect x="226" y="78" width="16" height="34" rx="8" fill={`url(#${uid}_accent)`} />
        <rect x="233" y="85" width="5" height="20" rx="2.5" fill="#FFFFFF" fillOpacity="0.7" />

        {/* OLED Visor Screen */}
        <rect x="142" y="68" width="76" height="50" rx="20" fill={`url(#${uid}_visor)`} />
        {/* Visor Glass Glare */}
        <path d="M154 74H188" stroke="#FFFFFF" strokeOpacity="0.18" strokeWidth="3.5" strokeLinecap="round" />

        {/* Cute Glowing Happy Eyes */}
        {variant === "speaking" ? (
          <>
            <path d="M156 94C158 88 166 88 168 94" stroke={eyeColor} strokeWidth="4.2" strokeLinecap="round" />
            <path d="M192 94C194 88 202 88 204 94" stroke={eyeColor} strokeWidth="4.2" strokeLinecap="round" />
          </>
        ) : (
          <>
            <circle cx="162" cy="91" r="6.5" fill={eyeColor} />
            <circle cx="160" cy="88.5" r="2.2" fill="#FFFFFF" />
            <circle cx="198" cy="91" r="6.5" fill={eyeColor} />
            <circle cx="196" cy="88.5" r="2.2" fill="#FFFFFF" />
          </>
        )}

        {/* Cute Rosy Cheeks */}
        <ellipse cx="152" cy="102" rx="5.5" ry="3" fill={cheekColor} fillOpacity="0.72" />
        <ellipse cx="208" cy="102" rx="5.5" ry="3" fill={cheekColor} fillOpacity="0.72" />

        {/* Happy Glowing Smile */}
        <path
          d="M172 103C175.5 108 184.5 108 188 103"
          stroke={eyeColor}
          strokeWidth="3.2"
          strokeLinecap="round"
        />

        {/* Festive Santa Hat on Robot Head in Noel Mode */}
        {isNoel && (
          <g>
            <path d="M142 58C148 24 180 14 214 34C223 40 228 48 223 54C208 48 196 48 186 58H142Z" fill="#DC2626" />
            <path d="M152 46C160 28 182 24 202 34" stroke="#F87171" strokeWidth="4" strokeLinecap="round" />
            <rect x="136" y="50" width="88" height="15" rx="7.5" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.5" />
            <circle cx="226" cy="46" r="10" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.5" />
          </g>
        )}
      </g>
    </svg>
  );
}

/**
 * Compact 64x64 3D-shaded AI Robot Mascot Avatar for the top Header & Floating AI Chat button.
 * Adapts seamlessly between Mint Teal & Lavender Purple themes.
 */
export function LumaRobotAvatar({
  className = "w-9 h-9",
}: {
  className?: string;
}) {
  const accent = useUiStore((s) => s.accent);
  const isLav = accent === "lavender";
  const isNoel = accent === "noel";
  const isTet = accent === "tet";

  const primary = isLav ? "#988FD4" : isTet ? "#DC2626" : "#14B8A6";
  const primaryDark = isLav ? "#766CB8" : isTet ? "#991B1B" : "#0F766E";
  const primaryGlow = isLav ? "#D8D3F5" : isTet ? "#FBBF24" : "#5EEAD4";
  const eyeColor = isLav ? "#D8D3F5" : isTet ? "#FDE047" : "#5EEAD4";
  const cheekColor = isLav ? "#F472B6" : isTet ? "#FB7185" : "#FDA4AF";

  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Luma AI Robot Avatar"
    >
      <defs>
        <linearGradient id="lumaAvBody" x1="14" y1="16" x2="50" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="68%" stopColor="#F1F5F9" />
          <stop offset="100%" stopColor="#E2E8F0" />
        </linearGradient>
        <linearGradient id="lumaAvAccent" x1="8" y1="10" x2="56" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={primaryGlow} />
          <stop offset="55%" stopColor={primary} />
          <stop offset="100%" stopColor={primaryDark} />
        </linearGradient>
        <linearGradient id="lumaAvVisor" x1="18" y1="24" x2="46" y2="46" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1E293B" />
          <stop offset="100%" stopColor="#0F172A" />
        </linearGradient>
      </defs>

      {/* Cute Antenna or Festive Santa Hat in Noel Mode */}
      {isNoel ? (
        <g>
          <path d="M18 19C20 7 32 3 44 10C47 12 49 15 47 17C42 15 38 15 35 19H18Z" fill="#DC2626" />
          <path d="M21 15C24 9 32 7 39 10" stroke="#F87171" strokeWidth="1.8" strokeLinecap="round" />
          <rect x="15.5" y="16" width="32" height="5.5" rx="2.75" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="0.8" />
          <circle cx="48.5" cy="14" r="3.8" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="0.8" />
        </g>
      ) : (
        <>
          <line x1="32" y1="16" x2="32" y2="9.5" stroke={primaryDark} strokeWidth="2.8" strokeLinecap="round" />
          <circle cx="32" cy="7.5" r="4.2" fill="url(#lumaAvAccent)" />
          <circle cx="30.8" cy="6.2" r="1.4" fill="#FFFFFF" fillOpacity="0.85" />
        </>
      )}

      {/* Headphone Band */}
      <path
        d="M11 35C11 21 20 13.5 32 13.5C44 13.5 53 21 53 35"
        stroke="url(#lumaAvAccent)"
        strokeWidth="4.2"
        strokeLinecap="round"
      />

      {/* Headphone Ear Cups */}
      <rect x="6.5" y="27" width="7.5" height="16" rx="3.75" fill="url(#lumaAvAccent)" />
      <rect x="8.5" y="30.5" width="2.2" height="9" rx="1.1" fill="#FFFFFF" fillOpacity="0.7" />
      <rect x="50" y="27" width="7.5" height="16" rx="3.75" fill="url(#lumaAvAccent)" />
      <rect x="53.3" y="30.5" width="2.2" height="9" rx="1.1" fill="#FFFFFF" fillOpacity="0.7" />

      {/* Glossy Pearl Robot Head */}
      <rect
        x="12"
        y="17"
        width="40"
        height="34"
        rx="14"
        fill="url(#lumaAvBody)"
        stroke="#FFFFFF"
        strokeWidth="1.6"
      />
      {/* Top Specular Glint */}
      <ellipse cx="26" cy="21.5" rx="9" ry="2.2" fill="#FFFFFF" fillOpacity="0.92" />

      {/* Dark OLED Visor */}
      <rect x="16.5" y="23.5" width="31" height="21.5" rx="9" fill="url(#lumaAvVisor)" />
      <path d="M21.5 26.5H35" stroke="#FFFFFF" strokeOpacity="0.18" strokeWidth="1.8" strokeLinecap="round" />

      {/* Glowing Smiling Eyes */}
      <circle cx="25" cy="33.5" r="3" fill={eyeColor} />
      <circle cx="24" cy="32.4" r="1.05" fill="#FFFFFF" />
      <circle cx="39" cy="33.5" r="3" fill={eyeColor} />
      <circle cx="38" cy="32.4" r="1.05" fill="#FFFFFF" />

      {/* Rosy Cheeks */}
      <ellipse cx="21" cy="38.2" rx="2.4" ry="1.3" fill={cheekColor} fillOpacity="0.75" />
      <ellipse cx="43" cy="38.2" rx="2.4" ry="1.3" fill={cheekColor} fillOpacity="0.75" />

      {/* Happy Glowing Smile */}
      <path
        d="M28.5 38.6C30 40.8 34 40.8 35.5 38.6"
        stroke={eyeColor}
        strokeWidth="2"
        strokeLinecap="round"
      />

      {/* Tiny Chin Collar */}
      <rect x="25" y="51.5" width="14" height="4.5" rx="2.25" fill="url(#lumaAvAccent)" />
    </svg>
  );
}
