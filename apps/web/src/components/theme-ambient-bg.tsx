"use client";

import { useEffect, useRef } from "react";

interface ThemeAmbientBgProps {
  noelDecor: boolean;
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

const GARLAND_ITEMS = ["🎄", "❄️", "🔔", "⭐", "🎁", "❄️", "🎅", "🔔", "❄️", "🎄"];

export function ThemeAmbientBg({ noelDecor, darkMode }: ThemeAmbientBgProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const mode = noelDecor ? "snow" : darkMode ? "fireflies" : "none";

  useEffect(() => {
    if (mode === "none") return;
    if (typeof window === "undefined") return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;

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
      const flakes: Flake[] = Array.from({ length: 55 }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        r: 2 + Math.random() * 3,
        vy: 0.55 + Math.random() * 0.9,
        vx: (Math.random() - 0.5) * 0.35,
        wobble: Math.random() * Math.PI * 2,
        wobbleSpeed: 0.012 + Math.random() * 0.018,
        alpha: darkMode ? 0.5 + Math.random() * 0.4 : 0.55 + Math.random() * 0.35,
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
              : `rgba(147, 197, 233, ${f.alpha})`;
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

    // Warm golden fireflies for Dark Mode
    const fireflies: Firefly[] = Array.from({ length: 28 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 2 + Math.random() * 2.5,
      vx: (Math.random() - 0.5) * 0.35,
      vy: (Math.random() - 0.5) * 0.3,
      phase: Math.random() * Math.PI * 2,
      phaseSpeed: 0.02 + Math.random() * 0.025,
    }));

    const tickFireflies = () => {
      if (document.visibilityState === "visible") {
        ctx.clearRect(0, 0, width, height);
        for (const ff of fireflies) {
          ff.phase += ff.phaseSpeed;
          ff.x += ff.vx + Math.sin(ff.phase * 0.7) * 0.2;
          ff.y += ff.vy + Math.cos(ff.phase * 0.5) * 0.2;

          if (ff.x < -12) ff.x = width + 12;
          if (ff.x > width + 12) ff.x = -12;
          if (ff.y < -12) ff.y = height + 12;
          if (ff.y > height + 12) ff.y = -12;

          const glow = 0.35 + (Math.sin(ff.phase) + 1) * 0.28;
          const grad = ctx.createRadialGradient(ff.x, ff.y, 0, ff.x, ff.y, ff.r * 4.5);
          grad.addColorStop(0, `rgba(253, 224, 130, ${glow})`);
          grad.addColorStop(0.45, `rgba(107, 157, 137, ${glow * 0.45})`);
          grad.addColorStop(1, "rgba(253, 224, 130, 0)");

          ctx.beginPath();
          ctx.arc(ff.x, ff.y, ff.r * 4.5, 0, Math.PI * 2);
          ctx.fillStyle = grad;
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
        className="pointer-events-none fixed inset-0 z-30 h-full w-full"
      />

      {noelDecor && (
        <>
          {/* Hanging Christmas garland right under the top navbar */}
          <div
            aria-hidden="true"
            className="pointer-events-none fixed left-0 right-0 top-[62px] z-30 flex justify-around px-6 select-none opacity-85"
          >
            {GARLAND_ITEMS.map((emoji, idx) => (
              <span
                key={idx}
                className="inline-block text-sm sm:text-base drop-shadow-sm"
                style={{
                  transform: `translateY(${idx % 2 === 0 ? "0px" : "4px"})`,
                }}
              >
                {emoji}
              </span>
            ))}
          </div>

          {/* Cozy bottom-left Christmas tree & Santa charm */}
          <div
            aria-hidden="true"
            className="pointer-events-none fixed bottom-20 left-4 lg:bottom-5 z-30 hidden sm:flex items-end gap-1.5 select-none opacity-85 text-2xl drop-shadow"
          >
            <span>🎄</span>
            <span className="text-xl">🎅</span>
            <span className="text-base">🎁</span>
          </div>
        </>
      )}
    </>
  );
}
