"use client";

import { useEffect } from "react";
import { createPortal } from "react-dom";
import { AlertTriangle, X } from "lucide-react";
import { useUiStore } from "@/stores/ui-store";

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel: string;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel,
  loading = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const darkMode = useUiStore((s) => s.darkMode);
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !loading) {
        onCancel();
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open, loading, onCancel]);

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/55 backdrop-blur-sm"
      onClick={() => {
        if (!loading) onCancel();
      }}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="w-full max-w-sm rounded-2xl border p-5 shadow-2xl space-y-4"
        style={{
          backgroundColor: darkMode ? "#131c2e" : "#ffffff",
          borderColor: darkMode ? "rgba(255,255,255,0.12)" : "rgba(15,23,42,0.1)",
          color: darkMode ? "#f8fafc" : "#0f172a",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-500/15 text-rose-500">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div className="flex-1 min-w-0">
            <h3
              className="text-[15px] font-bold leading-snug"
              style={{ color: darkMode ? "#f8fafc" : "#0f172a" }}
            >
              {title}
            </h3>
            <p
              className="mt-1 text-[13px] leading-relaxed"
              style={{ color: darkMode ? "#cbd5e1" : "#475569" }}
            >
              {description}
            </p>
          </div>
          <button
            type="button"
            disabled={loading}
            onClick={onCancel}
            className="rounded-lg p-1 transition hover:opacity-80 disabled:opacity-40"
            style={{ color: darkMode ? "#94a3b8" : "#64748b" }}
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex items-center justify-end gap-2 pt-1">
          <button
            type="button"
            disabled={loading}
            onClick={onCancel}
            className="rounded-xl border px-4 py-2 text-[13px] font-semibold transition hover:opacity-85 disabled:opacity-50"
            style={{
              backgroundColor: darkMode ? "#1e293b" : "#f1f5f9",
              borderColor: darkMode ? "rgba(255,255,255,0.14)" : "rgba(15,23,42,0.12)",
              color: darkMode ? "#f8fafc" : "#0f172a",
            }}
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={onConfirm}
            className="rounded-xl bg-rose-600 px-4 py-2 text-[13px] font-semibold text-white shadow-sm transition hover:bg-rose-700 disabled:opacity-50"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
