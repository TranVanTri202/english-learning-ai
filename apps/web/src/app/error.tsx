"use client";

import { useEffect, useState } from "react";

const RELOAD_GUARD_KEY = "luma_chunk_reload_at";

function isDeployChunkError(error: Error): boolean {
  const msg = `${error.name} ${error.message}`.toLowerCase();
  return (
    msg.includes("chunkloaderror") ||
    msg.includes("loading chunk") ||
    msg.includes("failed to fetch dynamically imported module") ||
    msg.includes("importing a module script failed")
  );
}

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const [countdown, setCountdown] = useState(4);
  const isUpdating = isDeployChunkError(error);

  useEffect(() => {
    const lastReload = Number(sessionStorage.getItem(RELOAD_GUARD_KEY) ?? "0");
    const recentlyReloaded = Date.now() - lastReload < 15_000;
    if (isUpdating && !recentlyReloaded) {
      sessionStorage.setItem(RELOAD_GUARD_KEY, String(Date.now()));
      const timer = window.setInterval(() => {
        setCountdown((c) => {
          if (c <= 1) {
            window.clearInterval(timer);
            window.location.reload();
            return 0;
          }
          return c - 1;
        });
      }, 1000);
      return () => window.clearInterval(timer);
    }
    return undefined;
  }, [isUpdating]);

  return (
    <div
      className="min-h-screen flex items-center justify-center p-6"
      style={{ backgroundColor: "var(--bg-canvas, #0f111a)", color: "var(--text-primary, #f8fafc)" }}
    >
      <div
        className="max-w-md w-full rounded-3xl border p-8 text-center space-y-5 shadow-xl"
        style={{
          backgroundColor: "var(--bg-surface, #161925)",
          borderColor: "var(--border-subtle, #262b3d)",
        }}
      >
        <div className="mx-auto w-14 h-14 rounded-2xl flex items-center justify-center text-2xl bg-[#6B9D89]/15 border border-[#6B9D89]/30">
          🐼
        </div>
        <div className="space-y-2">
          <h1 className="text-xl font-bold tracking-tight">
            {isUpdating ? "Luma AI đang cập nhật hệ thống" : "Hệ thống vừa được cập nhật"}
          </h1>
          <p className="text-sm leading-relaxed" style={{ color: "var(--text-secondary, #94a3b8)" }}>
            {isUpdating
              ? `Phiên bản mới vừa được triển khai. Trang sẽ tự động tải lại sau ${countdown} giây...`
              : "Có một cập nhật nhỏ vừa diễn ra khiến trang cần tải lại để đồng bộ phiên bản mới nhất."}
          </p>
        </div>
        <div className="flex items-center justify-center gap-3 pt-1">
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="px-5 py-2.5 rounded-xl text-sm font-semibold text-white transition hover:opacity-95"
            style={{ backgroundColor: "#6B9D89" }}
          >
            Tải lại ngay
          </button>
          <button
            type="button"
            onClick={() => reset()}
            className="px-4 py-2.5 rounded-xl text-sm font-semibold border transition hover:opacity-90"
            style={{ borderColor: "var(--border-subtle, #262b3d)" }}
          >
            Thử lại
          </button>
        </div>
      </div>
    </div>
  );
}
