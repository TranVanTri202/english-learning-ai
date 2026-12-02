const CONFETTI_COLORS = [
  "#6B9D89",
  "#4E7E6A",
  "#A6A1D9",
  "#F5D99B",
  "#F97316",
  "#38BDF8",
  "#F472B6",
];

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  rotation: number;
  vRot: number;
  life: number;
  maxLife: number;
  shape: "rect" | "circle";
}

export function fireConfetti(intensity: "normal" | "big" = "normal"): void {
  if (typeof window === "undefined" || typeof document === "undefined") return;
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;

  const canvas = document.createElement("canvas");
  canvas.style.position = "fixed";
  canvas.style.inset = "0";
  canvas.style.width = "100vw";
  canvas.style.height = "100vh";
  canvas.style.pointerEvents = "none";
  canvas.style.zIndex = "9999";

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const width = window.innerWidth;
  const height = window.innerHeight;
  canvas.width = Math.floor(width * dpr);
  canvas.height = Math.floor(height * dpr);

  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.scale(dpr, dpr);
  document.body.appendChild(canvas);

  const count = intensity === "big" ? 110 : 45;
  const particles: Particle[] = [];

  for (let i = 0; i < count; i++) {
    const fromLeft = intensity === "big" && i % 3 === 0;
    const fromRight = intensity === "big" && i % 3 === 1;
    const originX = fromLeft
      ? width * 0.15
      : fromRight
        ? width * 0.85
        : width * (0.35 + Math.random() * 0.3);
    const originY = fromLeft || fromRight ? height * 0.65 : height * 0.45;

    const angle = fromLeft
      ? -Math.PI / 3 + (Math.random() - 0.5) * 0.7
      : fromRight
        ? (-2 * Math.PI) / 3 + (Math.random() - 0.5) * 0.7
        : -Math.PI / 2 + (Math.random() - 0.5) * 1.4;
    const speed = (intensity === "big" ? 7 : 5.5) + Math.random() * 7;

    particles.push({
      x: originX,
      y: originY,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 2,
      size: 5 + Math.random() * 5,
      color: CONFETTI_COLORS[i % CONFETTI_COLORS.length]!,
      rotation: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 0.25,
      life: 0,
      maxLife: (intensity === "big" ? 85 : 60) + Math.random() * 25,
      shape: i % 4 === 0 ? "circle" : "rect",
    });
  }

  let frameId = 0;
  const tick = () => {
    ctx.clearRect(0, 0, width, height);
    let alive = 0;

    for (const p of particles) {
      p.life += 1;
      if (p.life >= p.maxLife) continue;
      alive += 1;

      p.vy += 0.22; // gravity
      p.vx *= 0.99;
      p.x += p.vx;
      p.y += p.vy;
      p.rotation += p.vRot;

      const alpha = Math.max(0, 1 - p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);
      ctx.fillStyle = p.color;
      if (p.shape === "circle") {
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 0.45, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillRect(-p.size / 2, -p.size * 0.3, p.size, p.size * 0.6);
      }
      ctx.restore();
    }

    if (alive > 0) {
      frameId = window.requestAnimationFrame(tick);
    } else {
      window.cancelAnimationFrame(frameId);
      canvas.remove();
    }
  };

  frameId = window.requestAnimationFrame(tick);
}
