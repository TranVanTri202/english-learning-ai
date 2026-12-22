"use client";

import { useRef, useState } from "react";
import { Mic, Square } from "lucide-react";

interface ShadowingButtonProps {
  sentenceText: string;
  t: (en: string, vi: string) => string;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<ArrayLike<{ transcript: string }>>;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

function computeWordMatchScore(target: string, spoken: string): number {
  const norm = (str: string) =>
    str
      .toLowerCase()
      .replace(/[^a-z0-9'\s]/g, " ")
      .split(/\s+/)
      .filter(Boolean);
  const targetWords = norm(target);
  const spokenSet = new Set(norm(spoken));
  if (targetWords.length === 0) return 0;
  let matched = 0;
  for (const w of targetWords) {
    if (spokenSet.has(w)) matched += 1;
  }
  return Math.round((matched / targetWords.length) * 100);
}

/**
 * Lightweight browser-native Shadowing (speaking practice) button using Web Speech API.
 * 100% free, zero backend cost.
 */
export function ShadowingButton({ sentenceText, t }: ShadowingButtonProps) {
  const [listening, setListening] = useState(false);
  const [score, setScore] = useState<number | null>(null);
  const [spokenText, setSpokenText] = useState<string | null>(null);
  const recRef = useRef<SpeechRecognitionLike | null>(null);

  const handleToggle = (e: React.MouseEvent) => {
    e.stopPropagation();

    if (listening && recRef.current) {
      recRef.current.stop();
      setListening(false);
      return;
    }

    const SpeechRecognitionCtor =
      typeof window !== "undefined"
        ? ((window as unknown as Record<string, unknown>).SpeechRecognition ??
            (window as unknown as Record<string, unknown>).webkitSpeechRecognition)
        : undefined;

    if (!SpeechRecognitionCtor || typeof SpeechRecognitionCtor !== "function") {
      setSpokenText(
        t(
          "Your browser does not support speech recognition (try Chrome/Edge).",
          "Trình duyệt chưa hỗ trợ nhận diện giọng nói (hãy dùng Chrome/Edge).",
        ),
      );
      return;
    }

    const rec = new (SpeechRecognitionCtor as new () => SpeechRecognitionLike)();
    rec.lang = "en-US";
    rec.interimResults = false;
    rec.maxAlternatives = 1;

    rec.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript ?? "";
      setSpokenText(transcript);
      setScore(computeWordMatchScore(sentenceText, transcript));
    };
    rec.onerror = () => {
      setListening(false);
    };
    rec.onend = () => {
      setListening(false);
    };

    recRef.current = rec;
    setListening(true);
    rec.start();
  };

  return (
    <div
      className="inline-flex items-center gap-1.5"
      onClick={(e) => e.stopPropagation()}
    >
      <button
        type="button"
        onClick={handleToggle}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] font-bold border shadow-xs transition hover:opacity-90"
        style={{
          backgroundColor: listening
            ? "var(--status-error-soft)"
            : "var(--brand-primary-soft)",
          borderColor: listening
            ? "var(--status-error)"
            : "var(--brand-primary)",
          color: listening
            ? "var(--status-error-text)"
            : "var(--brand-primary-text)",
        }}
        title={t("Practice speaking this sentence (Shadowing)", "Luyện nói nhại lại câu này (Shadowing)")}
      >
        {listening ? (
          <>
            <Square className="w-3 h-3 fill-current" />
            <span>{t("Listening...", "Đang nghe...")}</span>
          </>
        ) : (
          <>
            <Mic className="w-3.5 h-3.5" />
            <span>{t("Mic — Shadow", "Micro — Đọc lại")}</span>
          </>
        )}
      </button>

      {score !== null && (
        <span
          className="px-1.5 py-0.5 rounded-full text-[10.5px] font-bold"
          style={{
            backgroundColor:
              score >= 75
                ? "var(--status-success-soft)"
                : "var(--accent-warm-soft)",
            color:
              score >= 75
                ? "var(--status-success-text)"
                : "var(--accent-warm-text)",
          }}
          title={spokenText ?? undefined}
        >
          {score}%
        </span>
      )}
    </div>
  );
}
