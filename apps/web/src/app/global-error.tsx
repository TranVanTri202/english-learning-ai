"use client";

import { useEffect } from "react";

const RELOAD_GUARD_KEY = "luma_global_reload_at";

export default function GlobalError({
  error,
}: {
  error: Error & { digest?: string };
}) {
  useEffect(() => {
    const msg = `${error?.name ?? ""} ${error?.message ?? ""}`.toLowerCase();
    const isChunkErr =
      msg.includes("chunkloaderror") ||
      msg.includes("loading chunk") ||
      msg.includes("dynamically imported module");
    const lastReload = Number(sessionStorage.getItem(RELOAD_GUARD_KEY) ?? "0");
    if (isChunkErr && Date.now() - lastReload > 15_000) {
      sessionStorage.setItem(RELOAD_GUARD_KEY, String(Date.now()));
      window.location.reload();
    }
  }, [error]);

  return (
    <html lang="vi">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "24px",
          backgroundColor: "#0f111a",
          color: "#f8fafc",
          fontFamily: "system-ui, -apple-system, sans-serif",
        }}
      >
        <div
          style={{
            maxWidth: "420px",
            width: "100%",
            borderRadius: "24px",
            border: "1px solid #262b3d",
            backgroundColor: "#161925",
            padding: "32px",
            textAlign: "center",
          }}
        >
          <div style={{ fontSize: "40px", marginBottom: "16px" }}>🐼</div>
          <h1 style={{ fontSize: "20px", fontWeight: 700, margin: "0 0 8px" }}>
            Luma AI đang cập nhật hệ thống
          </h1>
          <p style={{ fontSize: "14px", color: "#94a3b8", lineHeight: 1.6, margin: "0 0 24px" }}>
            Hệ thống vừa nâng cấp lên phiên bản mới nhất. Vui lòng tải lại trang để tiếp tục học.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            style={{
              backgroundColor: "#6B9D89",
              color: "#ffffff",
              border: "none",
              borderRadius: "12px",
              padding: "10px 22px",
              fontSize: "14px",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Tải lại ngay
          </button>
        </div>
      </body>
    </html>
  );
}
