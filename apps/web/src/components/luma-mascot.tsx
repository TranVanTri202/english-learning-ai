"use client";

import React from "react";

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
