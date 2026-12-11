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
  const mode =
    accent === "noel"
      ? "snow"
      : accent === "tet"
        ? "petals"
        : darkMode
          ? "fireflies"
          : "none";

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

    if (mode === "petals") {
      const petals = Array.from({ length: 28 }, (_, idx) => ({
        x: Math.random() * width,
        y: Math.random() * height,
        rx: 3.4 + Math.random() * 2.8,
        ry: 1.9 + Math.random() * 1.4,
        vy: 0.38 + Math.random() * 0.52,
        vx: (Math.random() - 0.5) * 0.35,
        rot: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.025,
        wobble: Math.random() * Math.PI * 2,
        wobbleSpeed: 0.012 + Math.random() * 0.015,
        // Alternate golden Hoa Mai petals & soft pink Hoa Đào petals
        color:
          idx % 2 === 0
            ? darkMode
              ? "rgba(250, 204, 21, 0.72)"
              : "rgba(245, 180, 15, 0.78)"
            : darkMode
              ? "rgba(244, 114, 182, 0.65)"
              : "rgba(244, 114, 182, 0.7)",
      }));

      const tickPetals = () => {
        if (document.visibilityState === "visible") {
          ctx.clearRect(0, 0, width, height);
          for (const p of petals) {
            p.wobble += p.wobbleSpeed;
            p.rot += p.rotSpeed;
            p.x += p.vx + Math.sin(p.wobble) * 0.55;
            p.y += p.vy;

            if (p.y > height + 12) {
              p.y = -12;
              p.x = Math.random() * width;
            }
            if (p.x > width + 12) p.x = -12;
            if (p.x < -12) p.x = width + 12;

            ctx.save();
            ctx.translate(p.x, p.y);
            ctx.rotate(p.rot);
            ctx.beginPath();
            ctx.ellipse(0, 0, p.rx, p.ry, 0, 0, Math.PI * 2);
            ctx.fillStyle = p.color;
            ctx.fill();
            ctx.restore();
          }
        }
        frameId = window.requestAnimationFrame(tickPetals);
      };

      frameId = window.requestAnimationFrame(tickPetals);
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

      {/* Nordic Winter Wonderland 3D Rendered Corner Decorations (Tablet/Laptop/Desktop only — keeps mobile ultra-clean) */}
      {accent === "noel" && (
        <div className="hidden sm:block pointer-events-none fixed inset-0 z-0 overflow-hidden select-none" aria-hidden="true">
          {/* Top-Left: Real 3D Pine Garland, Warm Fairy Lights & Hanging Red/Gold Baubles */}
          <img
            src="/illustrations/noel-garland-left.png"
            alt=""
            className="absolute left-0 top-14 h-16 w-auto sm:h-24 xl:h-36 2xl:h-48 object-contain opacity-35 sm:opacity-50 xl:opacity-80 2xl:opacity-95 drop-shadow-md"
          />

          {/* Top-Right: Real 3D Glowing Winter Moon + Santa's Sleigh & Reindeer + Pine */}
          <img
            src="/illustrations/noel-moon-right.png"
            alt=""
            className="absolute right-0 top-14 h-16 w-auto sm:h-24 xl:h-36 2xl:h-48 object-contain opacity-35 sm:opacity-50 xl:opacity-80 2xl:opacity-95 drop-shadow-md"
          />

          {/* Bottom-Left: Real 3D Smiling Snowman + Wrapped Gift Boxes */}
          <img
            src="/illustrations/noel-snowman.png"
            alt=""
            className="absolute bottom-14 lg:bottom-0 left-0 h-20 w-auto sm:h-28 xl:h-44 2xl:h-56 object-contain opacity-35 sm:opacity-55 xl:opacity-85 2xl:opacity-100 drop-shadow-lg"
          />

          {/* Bottom-Right: Real 3D Glowing Christmas Tree + Gift Boxes */}
          <img
            src="/illustrations/noel-tree.png"
            alt=""
            className="absolute bottom-14 lg:bottom-0 right-0 h-24 w-auto sm:h-36 xl:h-60 2xl:h-[340px] object-contain opacity-35 sm:opacity-55 xl:opacity-85 2xl:opacity-100 drop-shadow-lg"
          />
        </div>
      )}

      {/* Tết Nguyên Đán 3D Rendered Corner Decorations (Tablet/Laptop/Desktop only — keeps mobile ultra-clean) */}
      {accent === "tet" && (
        <div className="hidden sm:block pointer-events-none fixed inset-0 z-0 overflow-hidden select-none" aria-hidden="true">
          {/* Top-Left: 3D Golden Hoa Mai Branch + Red Lantern */}
          <img
            src="/illustrations/tet-mai-left.png"
            alt=""
            className="absolute left-0 top-14 h-16 w-auto sm:h-24 xl:h-36 2xl:h-52 object-contain opacity-35 sm:opacity-50 xl:opacity-80 2xl:opacity-95 drop-shadow-md"
          />

          {/* Top-Right: 3D Pink Hoa Đào Branch + Red Lantern */}
          <img
            src="/illustrations/tet-dao-right.png"
            alt=""
            className="absolute right-0 top-14 h-16 w-auto sm:h-24 xl:h-36 2xl:h-52 object-contain opacity-35 sm:opacity-50 xl:opacity-80 2xl:opacity-95 drop-shadow-md"
          />

          {/* Bottom-Left: 3D Bánh Chưng + Watermelon + Tết Sign + Hoa Mai */}
          <img
            src="/illustrations/tet-banhchung-left.png"
            alt=""
            className="absolute bottom-14 lg:bottom-0 left-0 h-20 w-auto sm:h-28 xl:h-44 2xl:h-60 object-contain opacity-35 sm:opacity-55 xl:opacity-85 2xl:opacity-100 drop-shadow-lg"
          />

          {/* Bottom-Right: 3D Festive Lion Dance + Hoa Mai + Red Clouds */}
          <img
            src="/illustrations/tet-lion-right.png"
            alt=""
            className="absolute bottom-14 lg:bottom-0 right-0 h-20 w-auto sm:h-32 xl:h-48 2xl:h-64 object-contain opacity-35 sm:opacity-55 xl:opacity-85 2xl:opacity-100 drop-shadow-lg"
          />
        </div>
      )}
    </>
  );
}
