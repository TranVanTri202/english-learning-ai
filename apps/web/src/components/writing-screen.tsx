"use client";

import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Loader2, PenTool, Sparkles } from "lucide-react";
import type {
  WritingEvaluationResultDto,
  WritingModeDto,
} from "@english-learning/contracts";
import { UiLanguage } from "@english-learning/shared";
import { apiClient } from "@/lib/api";

interface WritingScreenProps {
  t: (en: string, vi: string) => string;
  lang: UiLanguage;
  lessonId?: string | null;
}

export function WritingScreen({ t, lang, lessonId }: WritingScreenProps) {
  const [selectedMode, setSelectedMode] = useState<WritingModeDto>("SENTENCE_CONSTRUCTION");
  const [userText, setUserText] = useState("");
  const [evaluation, setEvaluation] = useState<WritingEvaluationResultDto | null>(null);

  const promptsQuery = useQuery({
    queryKey: ["writing-prompts", lessonId ?? ""],
    queryFn: () => apiClient.getWritingPrompts(lessonId ?? undefined),
  });

  const activePrompt =
    promptsQuery.data?.prompts.find((p) => p.mode === selectedMode) ??
    promptsQuery.data?.prompts[0];

  const evaluateMutation = useMutation({
    mutationFn: () =>
      apiClient.evaluateWriting({
        lessonId: lessonId ?? undefined,
        mode: selectedMode,
        promptText: activePrompt?.promptText ?? "",
        targetVocab: activePrompt?.targetVocab ?? [],
        userText,
      }),
    onSuccess: (res) => {
      setEvaluation(res);
    },
  });

  const wordCount = userText.trim() ? userText.trim().split(/\s+/).length : 0;

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      <div className="flex flex-wrap gap-2">
        {(promptsQuery.data?.prompts ?? []).map((p) => {
          const active = p.mode === selectedMode;
          return (
            <button
              key={p.mode}
              onClick={() => {
                setSelectedMode(p.mode);
                setEvaluation(null);
              }}
              className="px-3.5 py-2 rounded-xl text-[12.5px] font-semibold border transition-colors"
              style={{
                backgroundColor: active ? "var(--brand-primary-soft)" : "var(--bg-surface)",
                borderColor: active ? "var(--brand-primary)" : "var(--border-subtle)",
                color: active ? "var(--brand-primary-text)" : "var(--text-secondary)",
              }}
            >
              {lang === UiLanguage.VI ? p.titleVi : p.titleEn}
            </button>
          );
        })}
      </div>

      {activePrompt && (
        <div className="luma-card p-6 space-y-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-[12px] font-semibold" style={{ color: "var(--brand-primary-text)" }}>
              <PenTool className="w-4 h-4" />
              <span>{lang === UiLanguage.VI ? activePrompt.titleVi : activePrompt.titleEn}</span>
            </div>
            <div className="text-[15.5px] font-medium leading-relaxed">{activePrompt.promptText}</div>
            {activePrompt.targetVocab.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {activePrompt.targetVocab.map((word) => (
                  <span
                    key={word}
                    className="px-2.5 py-0.5 rounded-full text-[11.5px] font-semibold"
                    style={{
                      backgroundColor: "var(--accent-lavender-soft)",
                      color: "var(--accent-lavender-text)",
                    }}
                  >
                    {word}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            <textarea
              rows={6}
              value={userText}
              onChange={(e) => setUserText(e.target.value)}
              placeholder={t("Write your response in English...", "Viết câu trả lời bằng tiếng Anh tại đây...")}
              className="w-full p-4 rounded-xl border text-[14px] outline-none"
              style={{ backgroundColor: "var(--bg-canvas)", borderColor: "var(--border-subtle)" }}
            />
            <div className="text-[12px] text-right" style={{ color: "var(--text-muted)" }}>
              {wordCount} {t("words", "từ")}
            </div>
          </div>

          <button
            disabled={userText.trim().length < 3 || evaluateMutation.isPending}
            onClick={() => evaluateMutation.mutate()}
            className="px-5 py-2.5 rounded-xl font-semibold text-[13.5px] inline-flex items-center gap-2 disabled:opacity-50"
            style={{ backgroundColor: "var(--brand-primary-action)", color: "#FFFFFF" }}
          >
            {evaluateMutation.isPending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4" />
            )}
            <span>{t("Get AI Writing Feedback", "Nhận phản hồi AI")}</span>
          </button>

          {evaluation && (
            <div
              className="p-5 rounded-xl border space-y-4"
              style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}
            >
              <div className="flex items-center justify-between">
                <div className="font-bold text-[16px]">
                  {t("Writing Score", "Điểm bài viết")}: {evaluation.overallScore}/100
                </div>
                {evaluation.isOfflineFallback && (
                  <span className="text-[11px]" style={{ color: "var(--text-muted)" }}>
                    Offline mode
                  </span>
                )}
              </div>

              <div className="text-[13.5px]" style={{ color: "var(--text-secondary)" }}>
                {evaluation.feedbackVi}
              </div>

              <div className="space-y-1">
                <div className="text-[12.5px] font-semibold">
                  {t("Improved Version (preserving your meaning)", "Bản cải thiện (giữ nguyên ý của bạn)")}:
                </div>
                <div
                  className="p-3.5 rounded-xl text-[13.5px]"
                  style={{ backgroundColor: "var(--bg-surface)", color: "var(--brand-primary-text)" }}
                >
                  {evaluation.improvedVersion}
                </div>
              </div>

              {evaluation.mistakes.length > 0 && (
                <div className="space-y-2 text-[13px]">
                  <div className="font-semibold">{t("Detected Issues", "Lỗi cần lưu ý")}:</div>
                  {evaluation.mistakes.map((m, i) => (
                    <div
                      key={i}
                      className="p-3 rounded-lg border space-y-1"
                      style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
                    >
                      <div className="text-[11px] font-semibold uppercase" style={{ color: "var(--accent-warm-text)" }}>
                        {m.category}
                      </div>
                      <div>
                        <span className="line-through opacity-70">{m.originalText}</span> →{" "}
                        <span className="font-semibold">{m.correction}</span>
                      </div>
                      <div style={{ color: "var(--text-secondary)" }}>{m.explanationVi}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
