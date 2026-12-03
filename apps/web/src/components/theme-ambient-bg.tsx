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
      const flakes: Flake[] = Array.from({ length: 42 }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        r: 1.8 + Math.random() * 2.8,
        vy: 0.45 + Math.random() * 0.75,
        vx: (Math.random() - 0.5) * 0.3,
        wobble: Math.random() * Math.PI * 2,
        wobbleSpeed: 0.01 + Math.random() * 0.015,
        alpha: darkMode ? 0.35 + Math.random() * 0.4 : 0.45 + Math.random() * 0.35,
      }));

      const tickSnow = () => {
        if (document.visibilityState === "visible") {
          ctx.clearRect(0, 0, width, height);
          for (const f of flakes) {
            f.wobble += f.wobbleSpeed;
            f.x += f.vx + Math.sin(f.wobble) * 0.35;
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
              : `rgba(186, 214, 232, ${f.alpha})`;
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

    // Warm golden fireflies for Dark Mode (Default Luma Green)
    const fireflies: Firefly[] = Array.from({ length: 22 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 1.5 + Math.random() * 2.2,
      vx: (Math.random() - 0.5) * 0.28,
      vy: (Math.random() - 0.5) * 0.24,
      phase: Math.random() * Math.PI * 2,
      phaseSpeed: 0.015 + Math.random() * 0.02,
    }));

    const tickFireflies = () => {
      if (document.visibilityState === "visible") {
        ctx.clearRect(0, 0, width, height);
        for (const ff of fireflies) {
          ff.phase += ff.phaseSpeed;
          ff.x += ff.vx + Math.sin(ff.phase * 0.7) * 0.15;
          ff.y += ff.vy + Math.cos(ff.phase * 0.5) * 0.15;

          if (ff.x < -10) ff.x = width + 10;
          if (ff.x > width + 10) ff.x = -10;
          if (ff.y < -10) ff.y = height + 10;
          if (ff.y > height + 10) ff.y = -10;

          const glow = 0.18 + (Math.sin(ff.phase) + 1) * 0.22;
          const grad = ctx.createRadialGradient(ff.x, ff.y, 0, ff.x, ff.y, ff.r * 3.5);
          grad.addColorStop(0, `rgba(245, 217, 155, ${glow})`);
          grad.addColorStop(0.5, `rgba(107, 157, 137, ${glow * 0.45})`);
          grad.addColorStop(1, "rgba(245, 217, 155, 0)");

          ctx.beginPath();
          ctx.arc(ff.x, ff.y, ff.r * 3.5, 0, Math.PI * 2);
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
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 h-full w-full"
    />
  );
}
