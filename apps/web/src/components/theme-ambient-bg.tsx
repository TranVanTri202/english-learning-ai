"use client";

import { useEffect, useRef } from "react";
import type { ThemeAccent } from "@/stores/ui-store";

interface ThemeAmbientBgProps {
  accent?: ThemeAccent;
  darkMode: boolean;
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

export function ThemeAmbientBg({ darkMode }: ThemeAmbientBgProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!darkMode || typeof window === "undefined") return;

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

    const fireflies: Firefly[] = Array.from({ length: 14 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 0.9 + Math.random() * 0.8,
      vx: (Math.random() - 0.5) * 0.22,
      vy: (Math.random() - 0.5) * 0.18,
      phase: Math.random() * Math.PI * 2,
      phaseSpeed: 0.018 + Math.random() * 0.018,
    }));

    let frameId = 0;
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
  }, [darkMode]);

  if (!darkMode) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 h-full w-full"
    />
  );
}
