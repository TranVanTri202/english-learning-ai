"use client";

import { useEffect, useRef } from "react";
import type { ThemeAccent } from "@/stores/ui-store";

interface ThemeAmbientBgProps {
  accent: ThemeAccent;
  darkMode: boolean;
}

interface Flake {
  x: number;
  y: number;
  r: number;
  vy: number;
  vx: number;
  wobble: number;
  wobbleSpeed: number;
  alpha: number;
}

interface Firefly {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  phase: number;
  phaseSpeed: number;
}

export function ThemeAmbientBg({ accent, darkMode }: ThemeAmbientBgProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const mode = accent === "noel" ? "snow" : darkMode ? "fireflies" : "none";

  useEffect(() => {
    if (mode === "none") return;
    if (typeof window === "undefined") return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    let frameId = 0;

    if (mode === "snow") {
      const flakes: Flake[] = Array.from({ length: 42 }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        r: 1.4 + Math.random() * 2.2,
        vy: 0.35 + Math.random() * 0.65,
        vx: (Math.random() - 0.5) * 0.25,
        wobble: Math.random() * Math.PI * 2,
        wobbleSpeed: 0.01 + Math.random() * 0.014,
        alpha: darkMode ? 0.35 + Math.random() * 0.35 : 0.45 + Math.random() * 0.4,
      }));

      const tickSnow = () => {
        if (document.visibilityState === "visible") {
          ctx.clearRect(0, 0, width, height);
          for (const f of flakes) {
            f.wobble += f.wobbleSpeed;
            f.x += f.vx + Math.sin(f.wobble) * 0.45;
            f.y += f.vy;

            if (f.y > height + 8) {
              f.y = -8;
              f.x = Math.random() * width;
            }
            if (f.x > width + 8) f.x = -8;
            if (f.x < -8) f.x = width + 8;

            ctx.beginPath();
            ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
            ctx.fillStyle = darkMode
              ? `rgba(255, 255, 255, ${f.alpha})`
              : `rgba(255, 255, 255, ${f.alpha})`;
            ctx.fill();
          }
        }
        frameId = window.requestAnimationFrame(tickSnow);
      };

      frameId = window.requestAnimationFrame(tickSnow);
      return () => {
        window.cancelAnimationFrame(frameId);
        window.removeEventListener("resize", resize);
      };
    }

    // Subtle tiny golden fireflies behind cards in Dark Mode
    const fireflies: Firefly[] = Array.from({ length: 14 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 0.9 + Math.random() * 0.8,
      vx: (Math.random() - 0.5) * 0.22,
      vy: (Math.random() - 0.5) * 0.18,
      phase: Math.random() * Math.PI * 2,
      phaseSpeed: 0.018 + Math.random() * 0.018,
    }));

    const tickFireflies = () => {
      if (document.visibilityState === "visible") {
        ctx.clearRect(0, 0, width, height);
        for (const ff of fireflies) {
          ff.phase += ff.phaseSpeed;
          ff.x += ff.vx + Math.sin(ff.phase * 0.7) * 0.12;
          ff.y += ff.vy + Math.cos(ff.phase * 0.5) * 0.12;

          if (ff.x < -12) ff.x = width + 12;
          if (ff.x > width + 12) ff.x = -12;
          if (ff.y < -12) ff.y = height + 12;
          if (ff.y > height + 12) ff.y = -12;

          const pulse = 0.22 + (Math.sin(ff.phase) + 1) * 0.18;
          const grad = ctx.createRadialGradient(ff.x, ff.y, 0, ff.x, ff.y, ff.r * 3);
          grad.addColorStop(0, `rgba(255, 232, 150, ${pulse})`);
          grad.addColorStop(0.5, `rgba(245, 217, 155, ${pulse * 0.3})`);
          grad.addColorStop(1, "rgba(245, 217, 155, 0)");
          ctx.beginPath();
          ctx.arc(ff.x, ff.y, ff.r * 3, 0, Math.PI * 2);
          ctx.fillStyle = grad;
          ctx.fill();

          ctx.beginPath();
          ctx.arc(ff.x, ff.y, ff.r * 0.7, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(255, 246, 204, ${Math.min(0.75, pulse + 0.15)})`;
          ctx.fill();
        }
      }
      frameId = window.requestAnimationFrame(tickFireflies);
    };

    frameId = window.requestAnimationFrame(tickFireflies);
    return () => {
      window.cancelAnimationFrame(frameId);
      window.removeEventListener("resize", resize);
    };
  }, [mode, darkMode]);

  if (mode === "none") return null;

  return (
    <>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 h-full w-full"
      />

      {/* Nordic Winter Wonderland Corner Decorations (Only in Noel Theme) */}
      {accent === "noel" && (
        <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none" aria-hidden="true">
          {/* Top-Left: Pine Branches, Warm Lights & Hanging Red Bauble */}
          <svg
            viewBox="0 0 220 200"
            className="absolute left-0 top-14 h-28 w-32 sm:h-44 sm:w-48 lg:h-52 lg:w-56 opacity-85 sm:opacity-95 drop-shadow-sm"
            fill="none"
          >
            <path d="M-10 0C35 8 75 26 115 48C80 42 42 36 -10 42V0Z" fill="#166534" />
            <path d="M-10 18C42 28 78 52 108 82C65 72 32 62 -10 72V18Z" fill="#15803D" />
            <path d="M-10 45C24 62 46 88 58 122C28 104 10 92 -10 98V45Z" fill="#14532D" />
            <circle cx="48" cy="24" r="5" fill="#FDE047" />
            <circle cx="48" cy="24" r="10" fill="#FDE047" fillOpacity="0.3" />
            <circle cx="88" cy="44" r="4.5" fill="#FBBF24" />
            <circle cx="88" cy="44" r="9" fill="#FBBF24" fillOpacity="0.28" />
            <circle cx="32" cy="64" r="4.5" fill="#FEF08A" />
            <line x1="28" y1="82" x2="28" y2="122" stroke="#D97706" strokeWidth="1.6" />
            <rect x="23" y="120" width="10" height="5" rx="1.5" fill="#F59E0B" />
            <circle cx="28" cy="138" r="15" fill="#DC2626" />
            <ellipse cx="22" cy="132" rx="4.5" ry="3" transform="rotate(-30 22 132)" fill="#FFFFFF" fillOpacity="0.5" />
            <line x1="74" y1="54" x2="74" y2="82" stroke="#D97706" strokeWidth="1.4" />
            <circle cx="74" cy="91" r="9.5" fill="#F59E0B" />
            <circle cx="71" cy="88" r="2.5" fill="#FFFFFF" fillOpacity="0.55" />
          </svg>

          {/* Top-Right: Glowing Winter Moon + Santa's Sleigh & Reindeer Silhouette + Pine */}
          <svg
            viewBox="0 0 240 200"
            className="absolute right-0 top-14 h-28 w-36 sm:h-44 sm:w-52 lg:h-52 lg:w-64 opacity-85 sm:opacity-95"
            fill="none"
          >
            <circle cx="176" cy="116" r="46" fill="#FEF3C7" fillOpacity="0.55" />
            <circle cx="176" cy="116" r="32" fill="#FEF9C3" fillOpacity="0.9" />
            <g fill="#0F172A" fillOpacity="0.82" transform="translate(116, 98) scale(0.82)">
              <path d="M6 26C16 26 24 22 30 16L36 18C32 25 22 30 8 30H2L6 26Z" />
              <rect x="10" y="14" width="16" height="10" rx="3" />
              <circle cx="22" cy="10" r="4" />
              <path d="M36 20H54" stroke="#0F172A" strokeWidth="1.4" />
              <ellipse cx="64" cy="19" rx="7" ry="4" />
              <circle cx="71" cy="14" r="3" />
              <path d="M71 11L74 7M70 11L68 8" stroke="#0F172A" strokeWidth="1.2" strokeLinecap="round" />
              <path d="M59 22L56 28M68 22L71 28" stroke="#0F172A" strokeWidth="1.5" strokeLinecap="round" />
              <ellipse cx="90" cy="16" rx="7" ry="4" />
              <circle cx="97" cy="11" r="3" />
              <path d="M97 8L100 4M96 8L94 5" stroke="#0F172A" strokeWidth="1.2" strokeLinecap="round" />
              <path d="M85 19L82 25M94 19L97 25" stroke="#0F172A" strokeWidth="1.5" strokeLinecap="round" />
            </g>
            <path d="M250 0C205 10 168 24 132 44C168 40 204 34 250 40V0Z" fill="#166534" />
            <path d="M250 18C210 28 182 44 156 68C192 62 218 54 250 60V18Z" fill="#15803D" />
            <circle cx="192" cy="24" r="4.5" fill="#FDE047" />
            <circle cx="164" cy="40" r="4" fill="#FBBF24" />
          </svg>

          {/* Bottom-Left: Cute Smiling Snowman + Wrapped Gift Boxes (Responsive Mobile -> Desktop) */}
          <svg
            viewBox="0 0 180 210"
            className="absolute bottom-14 lg:bottom-0 left-0 sm:left-2 h-24 w-20 sm:h-36 sm:w-32 xl:h-52 xl:w-44 opacity-65 sm:opacity-80 xl:opacity-95 drop-shadow-md"
            fill="none"
          >
            <circle cx="62" cy="156" r="34" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.5" />
            <circle cx="62" cy="108" r="24" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.5" />
            <circle cx="62" cy="144" r="3" fill="#1E293B" />
            <circle cx="62" cy="156" r="3" fill="#1E293B" />
            <circle cx="62" cy="168" r="3" fill="#1E293B" />
            <path d="M30 144L10 126M16 132L14 122" stroke="#78350F" strokeWidth="3" strokeLinecap="round" />
            <path d="M94 144L112 128" stroke="#78350F" strokeWidth="3" strokeLinecap="round" />
            <rect x="42" y="124" width="40" height="10" rx="5" fill="#DC2626" />
            <rect x="70" y="128" width="10" height="24" rx="4" fill="#B91C1C" />
            <circle cx="54" cy="103" r="2.6" fill="#0F172A" />
            <circle cx="70" cy="103" r="2.6" fill="#0F172A" />
            <polygon points="62,107 76,111 62,114" fill="#F97316" />
            <path d="M54 115C58 119 66 119 70 115" stroke="#0F172A" strokeWidth="1.8" strokeLinecap="round" />
            <path d="M40 94C42 74 56 68 74 74C82 77 86 85 84 94H40Z" fill="#DC2626" />
            <rect x="37" y="89" width="50" height="9" rx="4.5" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1" />
            <circle cx="66" cy="69" r="6" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1" />
            <rect x="16" y="170" width="44" height="36" rx="5" fill="#EF4444" />
            <rect x="34" y="170" width="8" height="36" fill="#FDE047" />
            <rect x="16" y="184" width="44" height="7" fill="#FDE047" />
            <rect x="64" y="180" width="32" height="26" rx="4" fill="#F59E0B" />
            <rect x="77" y="180" width="6" height="26" fill="#DC2626" />
          </svg>

          {/* Bottom-Right: Lush Glowing Christmas Tree + Gift Boxes (Responsive Mobile -> Desktop) */}
          <svg
            viewBox="0 0 210 290"
            className="absolute bottom-14 lg:bottom-0 right-0 sm:right-1 h-32 w-24 sm:h-48 sm:w-36 xl:h-72 xl:w-52 opacity-65 sm:opacity-80 xl:opacity-95 drop-shadow-md"
            fill="none"
          >
            <rect x="96" y="236" width="22" height="44" rx="4" fill="#78350F" />
            <path d="M107 140L32 246H182L107 140Z" fill="#166534" />
            <path d="M107 92L46 196H168L107 92Z" fill="#15803D" />
            <path d="M107 46L62 142H152L107 46Z" fill="#16A34A" />
            <path d="M107 46L86 90C96 96 118 96 128 90L107 46Z" fill="#FFFFFF" fillOpacity="0.28" />
            <path d="M107 18L112 31L126 32L115 41L119 54L107 46L95 54L99 41L88 32L102 31L107 18Z" fill="#FDE047" />
            <circle cx="107" cy="36" r="18" fill="#FDE047" fillOpacity="0.24" />
            <circle cx="94" cy="112" r="7" fill="#EF4444" />
            <circle cx="124" cy="126" r="6" fill="#FDE047" />
            <circle cx="82" cy="168" r="7.5" fill="#F59E0B" />
            <circle cx="116" cy="176" r="8" fill="#DC2626" />
            <circle cx="140" cy="210" r="7" fill="#EF4444" />
            <circle cx="72" cy="218" r="7" fill="#FDE047" />
            <circle cx="104" cy="224" r="6" fill="#38BDF8" />
            <circle cx="107" cy="148" r="6" fill="#DC2626" />
            <path d="M101 148L86 139V157L101 148Z" fill="#EF4444" />
            <path d="M113 148L128 139V157L113 148Z" fill="#EF4444" />
            <rect x="44" y="246" width="44" height="36" rx="5" fill="#DC2626" />
            <rect x="62" y="246" width="8" height="36" fill="#FDE047" />
            <rect x="44" y="260" width="44" height="7" fill="#FDE047" />
            <rect x="128" y="250" width="42" height="32" rx="5" fill="#F59E0B" />
            <rect x="146" y="250" width="7" height="32" fill="#DC2626" />
          </svg>
        </div>
      )}
    </>
  );
}
