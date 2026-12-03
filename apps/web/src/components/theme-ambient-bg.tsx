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
      const flakes: Flake[] = Array.from({ length: 50 }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        r: 1.8 + Math.random() * 2.8,
        vy: 0.5 + Math.random() * 0.85,
        vx: (Math.random() - 0.5) * 0.3,
        wobble: Math.random() * Math.PI * 2,
        wobbleSpeed: 0.012 + Math.random() * 0.015,
        alpha: darkMode ? 0.45 + Math.random() * 0.4 : 0.5 + Math.random() * 0.35,
      }));

      const tickSnow = () => {
        if (document.visibilityState === "visible") {
          ctx.clearRect(0, 0, width, height);
          for (const f of flakes) {
            f.wobble += f.wobbleSpeed;
            f.x += f.vx + Math.sin(f.wobble) * 0.4;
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

    // Crisp, tiny golden fireflies for Dark Mode (Default Luma Green)
    const fireflies: Firefly[] = Array.from({ length: 30 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 1.6 + Math.random() * 1.8,
      vx: (Math.random() - 0.5) * 0.35,
      vy: (Math.random() - 0.5) * 0.28,
      phase: Math.random() * Math.PI * 2,
      phaseSpeed: 0.025 + Math.random() * 0.025,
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

          const pulse = 0.4 + (Math.sin(ff.phase) + 1) * 0.3;
          // Soft outer glow
          const grad = ctx.createRadialGradient(ff.x, ff.y, 0, ff.x, ff.y, ff.r * 5);
          grad.addColorStop(0, `rgba(255, 232, 150, ${pulse})`);
          grad.addColorStop(0.4, `rgba(245, 217, 155, ${pulse * 0.35})`);
          grad.addColorStop(1, "rgba(245, 217, 155, 0)");
          ctx.beginPath();
          ctx.arc(ff.x, ff.y, ff.r * 5, 0, Math.PI * 2);
          ctx.fillStyle = grad;
          ctx.fill();

          // Crisp bright core dot
          ctx.beginPath();
          ctx.arc(ff.x, ff.y, ff.r * 0.85, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(255, 246, 204, ${Math.min(1, pulse + 0.25)})`;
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
      className="pointer-events-none fixed inset-0 z-30 h-full w-full"
    />
  );
}
