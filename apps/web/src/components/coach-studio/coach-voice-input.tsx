"use client";

import { useEffect, useRef, useState } from "react";
import { Mic, Square } from "lucide-react";

interface CoachVoiceInputProps {
  lang: "en" | "vi";
  itemKey: string;
  value: string;
  onChange: (nextText: string, meta: { usedVoice: boolean; durationSec: number; wordCount: number }) => void;
  placeholder?: string;
}

export function CoachVoiceInput({
  lang,
  itemKey,
  value,
  onChange,
  placeholder,
}: CoachVoiceInputProps) {
  const t = (en: string, vi: string) => (lang === "vi" ? vi : en);
  const [recording, setRecording] = useState(false);
  const [usedVoice, setUsedVoice] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [micError, setMicError] = useState<string | null>(null);

  const recognitionRef = useRef<any>(null);
  const timerRef = useRef<number | null>(null);
  const startedAtRef = useRef<number>(0);
  const activeItemKeyRef = useRef<string>(itemKey);

  // Stop any active recognition cleanly when switching questions or unmounting
  const stopRecording = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.onresult = null;
        recognitionRef.current.onerror = null;
        recognitionRef.current.onend = null;
        recognitionRef.current.stop();
      } catch {
        // Ignore already-stopped recognition
      }
      recognitionRef.current = null;
    }
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setRecording(false);
  };

  useEffect(() => {
    activeItemKeyRef.current = itemKey;
    stopRecording();
    setUsedVoice(false);
    setElapsedSec(0);
    setMicError(null);
    return () => {
      stopRecording();
    };
  }, [itemKey]);

  const countWords = (txt: string) =>
    txt
      .trim()
      .split(/\s+/)
      .filter(Boolean).length;

  const startRecording = () => {
    if (typeof window === "undefined") return;
    const SpeechRec =
      (window as unknown as { SpeechRecognition?: new () => any }).SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => any })
        .webkitSpeechRecognition;

    if (!SpeechRec) {
      setMicError(
        t(
          "Your browser does not support Speech Recognition. You can type your response below instead.",
          "Trình duyệt này chưa hỗ trợ thu âm giọng nói. Bạn có thể gõ câu trả lời bên dưới nhé.",
        ),
      );
      return;
    }

    stopRecording();
    setMicError(null);

    const rec = new SpeechRec();
    rec.lang = "en-US";
    rec.continuous = true;
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    recognitionRef.current = rec;

    const currentKey = itemKey;
    startedAtRef.current = Date.now();
    setElapsedSec(0);
    setRecording(true);

    timerRef.current = window.setInterval(() => {
      setElapsedSec(Math.floor((Date.now() - startedAtRef.current) / 1000));
    }, 500);

    rec.onresult = (event: any) => {
      // Guard against stale callback after switching questions
      if (activeItemKeyRef.current !== currentKey) return;
      let appended = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        if (event.results[i]?.isFinal) {
          const piece = event.results[i]?.[0]?.transcript?.trim();
          if (piece) appended = appended ? `${appended} ${piece}` : piece;
        }
      }
      if (appended) {
        const nextVal = value ? `${value.trim()} ${appended}` : appended;
        const dur = Math.max(1, Math.round((Date.now() - startedAtRef.current) / 1000));
        setUsedVoice(true);
        onChange(nextVal, {
          usedVoice: true,
          durationSec: dur,
          wordCount: countWords(nextVal),
        });
      }
    };

    rec.onerror = (ev: any) => {
      if (activeItemKeyRef.current !== currentKey) return;
      const code = String(ev?.error ?? "");
      if (code === "not-allowed" || code === "service-not-allowed") {
        setMicError(
          t(
            "Microphone permission denied. Please allow mic access in browser settings or type your answer below.",
            "Trình duyệt đang chặn quyền Micro. Hãy cấp quyền Micro trong cài đặt trình duyệt hoặc gõ câu trả lời bên dưới.",
          ),
        );
      } else if (code === "audio-capture") {
        setMicError(
          t(
            "No microphone detected on this device. You can type your answer below instead.",
            "Không tìm thấy thiết bị Micro trên máy này. Bạn có thể gõ câu trả lời bên dưới nhé.",
          ),
        );
      } else if (code === "no-speech") {
        setMicError(
          t(
            "No speech detected. Try speaking closer to the mic or type your answer below.",
            "Chưa nghe thấy giọng nói. Bạn thử nói gần micro hơn hoặc gõ câu trả lời bên dưới nhé.",
          ),
        );
      } else if (code !== "aborted") {
        setMicError(
          t(
            "Voice recognition is unavailable right now. You can type your answer below instead.",
            "Trình duyệt không thể khởi động nhận diện giọng nói lúc này. Bạn có thể gõ câu trả lời bên dưới nhé.",
          ),
        );
      }
      stopRecording();
    };

    rec.onend = () => {
      if (activeItemKeyRef.current !== currentKey) return;
      stopRecording();
    };

    try {
      rec.start();
    } catch {
      setMicError(
        t(
          "Could not start microphone recording. You can type your answer below instead.",
          "Không thể mở Micro lúc này. Bạn có thể gõ câu trả lời trực tiếp vào ô bên dưới nhé.",
        ),
      );
      stopRecording();
    }
  };

  return (
    <div className="overflow-hidden rounded-2xl border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-surface)]/70 transition focus-within:border-[#4E7E6A] focus-within:ring-2 focus-within:ring-[#6B9D89]/25">
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[var(--border-subtle)]/70 bg-[var(--bg-card)]/60 px-4 py-3 text-xs">
        <div className="flex flex-wrap items-center gap-2 text-[var(--text-secondary)]">
          {recording && (
            <span className="h-2.5 w-2.5 rounded-full bg-rose-500 animate-pulse" />
          )}
          <span className="font-medium">
            {recording
              ? t(`Recording... (${elapsedSec}s) — Tap Stop when done`, `Đang ghi âm... (${elapsedSec}s) — Bấm Dừng khi nói xong`)
              : usedVoice
                ? t("Voice captured.", "Đã thu âm giọng nói.")
                : t("Tap Record to speak, or type below.", "Bấm Ghi âm để nói, hoặc gõ bên dưới.")}
          </span>
          <span className="rounded-full bg-[var(--bg-surface)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--text-primary)]">
            {countWords(value)} {t("words", "từ")}
            {elapsedSec > 0 ? ` · ${elapsedSec}s` : ""}
          </span>
        </div>
        {recording ? (
          <button
            type="button"
            onClick={stopRecording}
            className="inline-flex items-center gap-1.5 rounded-full bg-rose-600 px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-rose-700"
          >
            <Square className="h-3 w-3 fill-current" />
            {t("Stop", "Dừng ghi âm")}
          </button>
        ) : (
          <button
            type="button"
            onClick={startRecording}
            className="btn-primary inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold shadow-xs transition hover:brightness-105"
          >
            <Mic className="h-3.5 w-3.5" />
            {t("Record Voice", "Nói bằng Micro")}
          </button>
        )}
      </div>

      {micError && (
        <div className="border-b border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs font-medium text-amber-700 dark:text-amber-300">
          {micError}
        </div>
      )}

      <textarea
        rows={4}
        value={value}
        onChange={(e) => {
          const next = e.target.value;
          const stillVoice = usedVoice && Boolean(next.trim());
          if (!next.trim()) setUsedVoice(false);
          onChange(next, {
            usedVoice: stillVoice,
            durationSec: stillVoice ? Math.max(1, elapsedSec) : 0,
            wordCount: countWords(next),
          });
        }}
        placeholder={
          placeholder ??
          t(
            "Your spoken transcript will appear here (or type your answer)...",
            "Nội dung bạn nói sẽ hiện tại đây (hoặc bạn có thể gõ câu trả lời)...",
          )
        }
        className="w-full resize-none bg-transparent p-4 text-[15px] leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none"
      />
    </div>
  );
}
