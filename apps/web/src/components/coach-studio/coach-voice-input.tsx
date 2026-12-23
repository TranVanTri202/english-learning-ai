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
      if (ev?.error === "not-allowed") {
        setMicError(
          t(
            "Microphone permission denied. Please allow mic access or type your answer below.",
            "Trình duyệt đang chặn quyền Micro. Hãy cho phép Micro hoặc gõ câu trả lời bên dưới.",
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
      stopRecording();
    }
  };

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-xs">
        <span className="text-[var(--text-secondary)]">
          {recording
            ? t(`Recording... (${elapsedSec}s) — Tap Stop when done`, `Đang ghi âm... (${elapsedSec}s) — Bấm Dừng khi nói xong`)
            : usedVoice
              ? t(`Voice captured (${countWords(value)} words).`, `Đã thu âm giọng nói (${countWords(value)} từ).`)
              : t("Tap Record to speak, or type your response below.", "Bấm Ghi âm để nói, hoặc gõ câu trả lời bên dưới.")}
        </span>
        {recording ? (
          <button
            type="button"
            onClick={stopRecording}
            className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-1.5 font-semibold text-white transition hover:bg-rose-700"
          >
            <Square className="h-3 w-3 fill-current" />
            {t("Stop", "Dừng ghi âm")}
          </button>
        ) : (
          <button
            type="button"
            onClick={startRecording}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#4E7E6A] px-3.5 py-1.5 font-semibold text-white transition hover:bg-[#3F6A58]"
          >
            <Mic className="h-3.5 w-3.5" />
            {t("Record Voice", "Nói bằng Micro")}
          </button>
        )}
      </div>

      {micError && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-[11px] text-amber-800 dark:border-amber-600/40 dark:bg-amber-950/30 dark:text-amber-200">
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
        className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5 text-sm text-[var(--text-primary)] outline-none focus:border-[#4E7E6A]"
      />
    </div>
  );
}
