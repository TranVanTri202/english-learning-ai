"use client";

import React from "react";

export type ClayIconName =
  | "heart"
  | "sparkles"
  | "bookmark"
  | "coffee"
  | "briefcase"
  | "plane"
  | "play"
  | "book"
  | "headphones"
  | "target"
  | "chart"
  | "trophy"
  | "gift";

interface ClayIconProps {
  name: ClayIconName;
  className?: string;
}

/**
 * Glossy 3D clay-style mini-illustration icons (32x32 / 36x36) replacing flat monochrome
 * section icons across Dashboard, Listening, Speaking, TOEIC, and Vocabulary.
 */
export function ClayIcon({ name, className = "h-7 w-7 shrink-0" }: ClayIconProps) {
  switch (name) {
    case "heart":
      return (
        <svg viewBox="0 0 40 40" className={className} fill="none" aria-hidden="true">
          <defs>
            <radialGradient id="clayHeart" cx="35%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#FDA4AF" />
              <stop offset="50%" stopColor="#F43F5E" />
              <stop offset="100%" stopColor="#BE123C" />
            </radialGradient>
          </defs>
          <rect width="40" height="40" rx="12" fill="#FFE4E6" fillOpacity="0.75" />
          <path
            d="M20 31.5C20 31.5 9.5 24.8 9.5 17.2C9.5 13.5 12.4 10.5 16 10.5C18.1 10.5 19.4 11.6 20 12.7C20.6 11.6 21.9 10.5 24 10.5C27.6 10.5 30.5 13.5 30.5 17.2C30.5 24.8 20 31.5 20 31.5Z"
            fill="url(#clayHeart)"
          />
          <ellipse cx="15" cy="15.5" rx="2.5" ry="1.4" transform="rotate(-30 15 15.5)" fill="#FFFFFF" fillOpacity="0.65" />
        </svg>
      );

    case "sparkles":
      return (
        <svg viewBox="0 0 40 40" className={className} fill="none" aria-hidden="true">
          <defs>
            <linearGradient id="claySpark" x1="8" y1="6" x2="32" y2="34" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FDE047" />
              <stop offset="55%" stopColor="#F59E0B" />
              <stop offset="100%" stopColor="#D97706" />
            </linearGradient>
          </defs>
          <rect width="40" height="40" rx="12" fill="#FEF3C7" fillOpacity="0.8" />
          <path
            d="M19 7L22.2 15.8L31 19L22.2 22.2L19 31L15.8 22.2L7 19L15.8 15.8L19 7Z"
            fill="url(#claySpark)"
          />
          <path
            d="M29.5 9L30.8 12.2L34 13.5L30.8 14.8L29.5 18L28.2 14.8L25 13.5L28.2 12.2L29.5 9Z"
            fill="#8B5CF6"
          />
          <circle cx="16.5" cy="16.5" r="2" fill="#FFFFFF" fillOpacity="0.65" />
        </svg>
      );

    case "bookmark":
      return (
        <svg viewBox="0 0 40 40" className={className} fill="none" aria-hidden="true">
          <defs>
            <linearGradient id="clayBm" x1="12" y1="8" x2="28" y2="32" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#A78BFA" />
              <stop offset="100%" stopColor="#6D28D9" />
            </linearGradient>
          </defs>
          <rect width="40" height="40" rx="12" fill="#EDE9FE" fillOpacity="0.8" />
          <path
            d="M13 10.5C13 9.1 14.1 8 15.5 8H24.5C25.9 8 27 9.1 27 10.5V31.5L20 26.8L13 31.5V10.5Z"
            fill="url(#clayBm)"
          />
          <rect x="16" y="11" width="3" height="10" rx="1.5" fill="#FFFFFF" fillOpacity="0.4" />
        </svg>
      );

    case "coffee":
      return (
        <svg viewBox="0 0 40 40" className={className} fill="none" aria-hidden="true">
          <defs>
            <linearGradient id="clayCup" x1="10" y1="14" x2="28" y2="32" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FDBA74" />
              <stop offset="100%" stopColor="#EA580C" />
            </linearGradient>
          </defs>
          <rect width="40" height="40" rx="12" fill="#FFEDD5" fillOpacity="0.85" />
          <path d="M15.5 11.5C15.5 9.8 17 9.5 17 8" stroke="#F97316" strokeWidth="2" strokeLinecap="round" />
          <path d="M21 11.5C21 9.8 22.5 9.5 22.5 8" stroke="#F97316" strokeWidth="2" strokeLinecap="round" />
          <path d="M26 18H28.5C30.4 18 32 19.6 32 21.5C32 23.4 30.4 25 28.5 25H26" stroke="#C2410C" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M10.5 15.5H26.5V24.5C26.5 28.6 23.1 32 19 32H18C13.9 32 10.5 28.6 10.5 24.5V15.5Z" fill="url(#clayCup)" />
          <rect x="13" y="18.5" width="3" height="9" rx="1.5" fill="#FFFFFF" fillOpacity="0.45" />
        </svg>
      );

    case "briefcase":
      return (
        <svg viewBox="0 0 40 40" className={className} fill="none" aria-hidden="true">
          <defs>
            <linearGradient id="clayCase" x1="8" y1="14" x2="32" y2="32" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#60A5FA" />
              <stop offset="100%" stopColor="#2563EB" />
            </linearGradient>
          </defs>
          <rect width="40" height="40" rx="12" fill="#DBEAFE" fillOpacity="0.85" />
          <path d="M15.5 14V12C15.5 10.6 16.6 9.5 18 9.5H22C23.4 9.5 24.5 10.6 24.5 12V14" stroke="#1D4ED8" strokeWidth="2.4" strokeLinecap="round" />
          <rect x="8.5" y="14" width="23" height="17" rx="5" fill="url(#clayCase)" />
          <path d="M8.5 20.5H31.5" stroke="#1E40AF" strokeOpacity="0.3" strokeWidth="2" />
          <rect x="17.5" y="18.5" width="5" height="4" rx="1.5" fill="#FDE047" />
        </svg>
      );

    case "plane":
      return (
        <svg viewBox="0 0 40 40" className={className} fill="none" aria-hidden="true">
          <defs>
            <linearGradient id="clayPlane" x1="8" y1="8" x2="32" y2="32" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#38BDF8" />
              <stop offset="100%" stopColor="#0284C7" />
            </linearGradient>
          </defs>
          <rect width="40" height="40" rx="12" fill="#E0F2FE" fillOpacity="0.85" />
          <path
            d="M31.5 9.5L24.5 30.5L20 22L11.5 17.5L31.5 9.5Z"
            fill="url(#clayPlane)"
            stroke="#0369A1"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <path d="M31.5 9.5L20 22" stroke="#FFFFFF" strokeOpacity="0.65" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );

    case "play":
      return (
        <svg viewBox="0 0 40 40" className={className} fill="none" aria-hidden="true">
          <rect width="40" height="40" rx="12" fill="var(--brand-primary-soft)" />
          <circle cx="20" cy="20" r="12" fill="var(--brand-primary-action)" />
          <polygon points="17.5,14.5 26.5,20 17.5,25.5" fill="#FFFFFF" />
        </svg>
      );

    case "book":
      return (
        <svg viewBox="0 0 40 40" className={className} fill="none" aria-hidden="true">
          <defs>
            <linearGradient id="clayBook" x1="8" y1="10" x2="32" y2="30" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#34D399" />
              <stop offset="100%" stopColor="#059669" />
            </linearGradient>
          </defs>
          <rect width="40" height="40" rx="12" fill="#D1FAE5" fillOpacity="0.8" />
          <path d="M9 13C9 11.3 10.3 10 12 10H19V29H12C10.3 29 9 27.7 9 26V13Z" fill="url(#clayBook)" />
          <path d="M31 13C31 11.3 29.7 10 28 10H21V29H28C29.7 29 31 27.7 31 26V13Z" fill="#10B981" />
          <rect x="12" y="14" width="4.5" height="2" rx="1" fill="#FFFFFF" fillOpacity="0.7" />
          <rect x="12" y="18.5" width="4.5" height="2" rx="1" fill="#FFFFFF" fillOpacity="0.5" />
          <rect x="23.5" y="14" width="4.5" height="2" rx="1" fill="#FFFFFF" fillOpacity="0.7" />
          <rect x="23.5" y="18.5" width="4.5" height="2" rx="1" fill="#FFFFFF" fillOpacity="0.5" />
        </svg>
      );

    case "headphones":
      return (
        <svg viewBox="0 0 40 40" className={className} fill="none" aria-hidden="true">
          <defs>
            <linearGradient id="clayHp" x1="8" y1="8" x2="32" y2="32" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#818CF8" />
              <stop offset="100%" stopColor="#4F46E5" />
            </linearGradient>
          </defs>
          <rect width="40" height="40" rx="12" fill="#E0E7FF" fillOpacity="0.85" />
          <path d="M11 23V20C11 15 15 11 20 11C25 11 29 15 29 20V23" stroke="url(#clayHp)" strokeWidth="3.2" strokeLinecap="round" />
          <rect x="8.5" y="20" width="5.5" height="10" rx="2.75" fill="url(#clayHp)" />
          <rect x="26" y="20" width="5.5" height="10" rx="2.75" fill="url(#clayHp)" />
          <rect x="10.2" y="22.5" width="1.6" height="5" rx="0.8" fill="#FFFFFF" fillOpacity="0.6" />
          <rect x="28.2" y="22.5" width="1.6" height="5" rx="0.8" fill="#FFFFFF" fillOpacity="0.6" />
        </svg>
      );

    case "target":
      return (
        <svg viewBox="0 0 40 40" className={className} fill="none" aria-hidden="true">
          <rect width="40" height="40" rx="12" fill="#D1FAE5" fillOpacity="0.85" />
          <circle cx="20" cy="20" r="11" fill="#10B981" />
          <circle cx="20" cy="20" r="7" fill="#FFFFFF" />
          <circle cx="20" cy="20" r="3.5" fill="#F43F5E" />
        </svg>
      );

    case "chart":
      return (
        <svg viewBox="0 0 40 40" className={className} fill="none" aria-hidden="true">
          <rect width="40" height="40" rx="12" fill="#E0E7FF" fillOpacity="0.85" />
          <rect x="10" y="21" width="5" height="10" rx="2.5" fill="#38BDF8" />
          <rect x="17.5" y="15" width="5" height="16" rx="2.5" fill="#818CF8" />
          <rect x="25" y="10" width="5" height="21" rx="2.5" fill="#6366F1" />
        </svg>
      );

    case "trophy":
      return (
        <svg viewBox="0 0 40 40" className={className} fill="none" aria-hidden="true">
          <defs>
            <linearGradient id="clayTrophy" x1="12" y1="8" x2="28" y2="30" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FDE047" />
              <stop offset="100%" stopColor="#D97706" />
            </linearGradient>
          </defs>
          <rect width="40" height="40" rx="12" fill="#FEF3C7" fillOpacity="0.85" />
          <path d="M13 11H27V18C27 21.9 23.9 25 20 25C16.1 25 13 21.9 13 18V11Z" fill="url(#clayTrophy)" />
          <path d="M13 13H10C10 16.5 11 18.5 13 18.5" stroke="#F59E0B" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M27 13H30C30 16.5 29 18.5 27 18.5" stroke="#F59E0B" strokeWidth="2.2" strokeLinecap="round" />
          <rect x="18.2" y="24.5" width="3.6" height="4.5" fill="#D97706" />
          <rect x="14.5" y="28.5" width="11" height="3" rx="1.5" fill="#B45309" />
        </svg>
      );

    case "gift":
      return (
        <svg viewBox="0 0 40 40" className={className} fill="none" aria-hidden="true">
          <defs>
            <linearGradient id="clayGift" x1="10" y1="14" x2="30" y2="32" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#F87171" />
              <stop offset="100%" stopColor="#DC2626" />
            </linearGradient>
          </defs>
          <rect width="40" height="40" rx="12" fill="#FEE2E2" fillOpacity="0.85" />
          <rect x="9.5" y="16" width="21" height="15.5" rx="3.5" fill="url(#clayGift)" />
          <rect x="8" y="13" width="24" height="5" rx="2" fill="#EF4444" />
          <rect x="17.8" y="13" width="4.4" height="18.5" fill="#FDE047" />
          <path d="M20 13C17.2 8.5 12.5 9.2 13.5 12.5C14.2 14.2 17.5 13.5 20 13Z" fill="#FBBF24" />
          <path d="M20 13C22.8 8.5 27.5 9.2 26.5 12.5C25.8 14.2 22.5 13.5 20 13Z" fill="#FDE047" />
        </svg>
      );
  }
}
