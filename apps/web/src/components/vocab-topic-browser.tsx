"use client";

import { useMemo, useState } from "react";
import {
  ArrowLeft,
  Award,
  Bookmark,
  Briefcase,
  Building2,
  Calendar,
  Compass,
  FileSignature,
  GraduationCap,
  Headphones,
  HeartPulse,
  Laptop,
  Leaf,
  Mail,
  Megaphone,
  MessageSquare,
  Package,
  Plane,
  Printer,
  RotateCw,
  ShieldCheck,
  ShoppingBag,
  Star,
  UserPlus,
  Utensils,
  Volume2,
  Wallet,
  Wifi,
} from "lucide-react";

import { apiClient } from "@/lib/api";
import { speakText } from "@/lib/speech";
import {
  VOCAB_TOPIC_PACKS,
  type VocabTopicPack,
} from "@/lib/toeic-vocab-packs";

interface VocabTopicBrowserProps {
  t: (en: string, vi: string) => string;
  onToast: (msg: string) => void;
  onSavedWords: () => void;
}

const ICON_MAP: Record<VocabTopicPack["iconKey"], typeof FileSignature> = {
  contract: FileSignature,
  marketing: Megaphone,
  warranty: ShieldCheck,
  strategy: Compass,
  conference: Calendar,
  computer: Laptop,
  office: Printer,
  package: Package,
  software: Wifi,
  mail: Mail,
  recruit: UserPlus,
  interview: MessageSquare,
  training: GraduationCap,
  salary: Wallet,
  travel: Plane,
  health: HeartPulse,
  shopping: ShoppingBag,
  food: Utensils,
  finance: Briefcase,
  environment: Leaf,
  education: Award,
  media: Megaphone,
  housing: Building2,
  support: Headphones,
};

export function VocabTopicBrowser({
  t,
  onToast,
  onSavedWords,
}: VocabTopicBrowserProps) {
  const [collection, setCollection] = useState<"toeic600" | "common2000">(
    "toeic600",
  );
  const [selectedPackId, setSelectedPackId] = useState<string | null>(null);
  const [favorites, setFavorites] = useState<Record<string, boolean>>({});
  const [savedTerms, setSavedTerms] = useState<Record<string, boolean>>({});
  const [savingTerm, setSavingTerm] = useState<string | null>(null);
  const [studyMode, setStudyMode] = useState<"list" | "flashcard">("list");
  const [cardIndex, setCardIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);

  const visiblePacks = useMemo(
    () => VOCAB_TOPIC_PACKS.filter((p) => p.collection === collection),
    [collection],
  );

  const activePack = useMemo(
    () => VOCAB_TOPIC_PACKS.find((p) => p.id === selectedPackId) ?? null,
    [selectedPackId],
  );

  const handleSaveWord = async (term: string) => {
    setSavingTerm(term);
    try {
      const res = await apiClient.quickAddVocabulary({ term });
      setSavedTerms((prev) => ({ ...prev, [term]: true }));
      onSavedWords();
      if (res.alreadyExisted) {
        onToast(
          t(
            `"${term}" is already in your vocabulary.`,
            `Từ "${term}" đã có trong Sổ từ của bạn.`,
          ),
        );
      } else {
        onToast(
          t(
            `Saved "${term}" to your vocabulary!`,
            `Đã lưu "${term}" vào Sổ từ để ôn tập FSRS!`,
          ),
        );
      }
    } catch (error) {
      onToast(
        error instanceof Error
          ? error.message
          : t("Could not save word.", "Không lưu được từ này."),
      );
    } finally {
      setSavingTerm(null);
    }
  };

  if (activePack) {
    const words = activePack.words;
    const currentCard = words[Math.min(cardIndex, Math.max(0, words.length - 1))];

    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-200/80 bg-white p-4 shadow-sm dark:border-[var(--border-subtle)] dark:bg-[var(--bg-surface)]">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setSelectedPackId(null);
                setStudyMode("list");
                setCardIndex(0);
                setFlipped(false);
              }}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-stone-200 bg-stone-50 px-3 text-xs font-semibold text-stone-700 hover:bg-stone-100 dark:border-[var(--border-subtle)] dark:bg-[var(--bg-elevated)] dark:text-zinc-200"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              {t("All Topics", "Tất cả chủ đề")}
            </button>
            <div>
              <h3 className="text-base font-bold text-stone-900 dark:text-zinc-100">
                {activePack.titleEn}
              </h3>
              <p className="text-xs text-stone-500 dark:text-zinc-400">
                {activePack.titleVi} · {words.length} {t("words", "từ")}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setStudyMode("list");
                setFlipped(false);
              }}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                studyMode === "list"
                  ? "bg-[var(--brand-primary-action)] text-white"
                  : "bg-stone-100 text-stone-600 dark:bg-[var(--bg-elevated)] dark:text-zinc-300"
              }`}
            >
              {t("Word List", "Danh sách từ")}
            </button>
            <button
              type="button"
              onClick={() => {
                setStudyMode("flashcard");
                setCardIndex(0);
                setFlipped(false);
              }}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                studyMode === "flashcard"
                  ? "bg-[var(--brand-primary-action)] text-white"
                  : "bg-stone-100 text-stone-600 dark:bg-[var(--bg-elevated)] dark:text-zinc-300"
              }`}
            >
              {t("Flashcards", "Thẻ ghi nhớ")}
            </button>
          </div>
        </div>

        {studyMode === "list" ? (
          <div className="grid gap-3 md:grid-cols-2">
            {words.map((w) => {
              const isSaved = Boolean(savedTerms[w.term]);
              return (
                <div
                  key={w.term}
                  className="flex flex-col justify-between rounded-2xl border border-stone-200/80 bg-white p-4 shadow-sm transition hover:border-[var(--brand-primary)]/60 dark:border-[var(--border-subtle)] dark:bg-[var(--bg-surface)]"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-base font-bold text-stone-900 dark:text-zinc-100">
                            {w.term}
                          </span>
                          <span className="rounded-md bg-stone-100 px-1.5 py-0.5 text-[11px] font-semibold text-stone-600 dark:bg-[var(--bg-elevated)] dark:text-zinc-300">
                            {w.pos}
                          </span>
                          <span className="text-xs text-stone-500 dark:text-zinc-400">
                            {w.ipa}
                          </span>
                        </div>
                        <p className="mt-1 text-sm font-semibold text-[var(--brand-primary-action)] dark:text-[var(--brand-primary-text)]">
                          {w.meaningVi}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            speakText(w.term, 0.95, "en-US-AriaNeural")
                          }
                          className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--brand-primary)]/15 text-[var(--brand-primary-action)] hover:bg-[var(--brand-primary)]/25 dark:text-[var(--brand-primary-text)]"
                          title={t("Pronounce", "Phát âm")}
                        >
                          <Volume2 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          disabled={savingTerm === w.term || isSaved}
                          onClick={() => void handleSaveWord(w.term)}
                          className={`inline-flex h-8 items-center gap-1 rounded-xl px-2.5 text-xs font-semibold transition ${
                            isSaved
                              ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300"
                              : "border border-stone-200 bg-stone-50 text-stone-700 hover:border-[var(--brand-primary)] dark:border-[var(--border-subtle)] dark:bg-[var(--bg-elevated)] dark:text-zinc-200"
                          }`}
                        >
                          <Bookmark className="h-3.5 w-3.5" />
                          {isSaved ? t("Saved", "Đã lưu") : t("Save", "Lưu")}
                        </button>
                      </div>
                    </div>

                    <div className="mt-3 rounded-xl bg-stone-50 p-3 text-xs dark:bg-[var(--bg-canvas)]">
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-medium text-stone-800 dark:text-zinc-200">
                          {w.exampleEn}
                        </p>
                        <button
                          type="button"
                          onClick={() =>
                            speakText(w.exampleEn, 0.95, "en-GB-RyanNeural")
                          }
                          className="shrink-0 text-stone-400 hover:text-[var(--brand-primary-action)]"
                          title={t("Listen example", "Nghe câu ví dụ")}
                        >
                          <Volume2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <p className="mt-1 text-stone-500 dark:text-zinc-400">
                        {w.exampleVi}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          currentCard && (
            <div className="mx-auto max-w-xl space-y-4">
              <div
                role="button"
                tabIndex={0}
                onClick={() => setFlipped((f) => !f)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setFlipped((f) => !f);
                  }
                }}
                className="flex min-h-[260px] cursor-pointer flex-col items-center justify-center rounded-3xl border border-stone-200/80 bg-white p-8 text-center shadow-sm transition hover:border-[var(--brand-primary)] dark:border-[var(--border-subtle)] dark:bg-[var(--bg-surface)]"
              >
                {!flipped ? (
                  <>
                    <span className="rounded-full bg-[var(--brand-primary)]/15 px-3 py-1 text-xs font-semibold text-[var(--brand-primary-action)]">
                      {currentCard.pos} · {cardIndex + 1}/{words.length}
                    </span>
                    <div className="mt-4 text-3xl font-bold text-stone-900 dark:text-zinc-100">
                      {currentCard.term}
                    </div>
                    <div className="mt-1 text-sm text-stone-500">
                      {currentCard.ipa}
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        speakText(currentCard.term, 0.95, "en-US-AriaNeural");
                      }}
                      className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-stone-100 px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-200 dark:bg-[var(--bg-elevated)] dark:text-zinc-200"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                      {t("Listen", "Nghe phát âm")}
                    </button>
                    <p className="mt-5 inline-flex items-center gap-1 text-xs text-stone-400">
                      <RotateCw className="h-3 w-3" />
                      {t("Click card to see meaning", "Nhấn vào thẻ để xem nghĩa")}
                    </p>
                  </>
                ) : (
                  <>
                    <div className="text-xl font-bold text-[var(--brand-primary-action)] dark:text-[var(--brand-primary-text)]">
                      {currentCard.meaningVi}
                    </div>
                    <p className="mt-3 text-sm font-medium text-stone-800 dark:text-zinc-200">
                      {currentCard.exampleEn}
                    </p>
                    <p className="mt-1 text-xs text-stone-500 dark:text-zinc-400">
                      {currentCard.exampleVi}
                    </p>
                  </>
                )}
              </div>

              <div className="flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setFlipped(false);
                    setCardIndex(
                      (prev) => (prev - 1 + words.length) % words.length,
                    );
                  }}
                  className="rounded-2xl border border-stone-200 bg-white px-4 py-2.5 text-xs font-semibold text-stone-700 hover:bg-stone-50 dark:border-[var(--border-subtle)] dark:bg-[var(--bg-surface)] dark:text-zinc-200"
                >
                  ← {t("Previous", "Từ trước")}
                </button>
                <button
                  type="button"
                  onClick={() => void handleSaveWord(currentCard.term)}
                  className="rounded-2xl bg-[var(--brand-primary)]/15 px-4 py-2.5 text-xs font-bold text-[var(--brand-primary-hover)] hover:bg-[var(--brand-primary)]/25 dark:text-[var(--brand-primary-text)]"
                >
                  + {t("Save to My Vocab", "Lưu vào Sổ từ")}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFlipped(false);
                    setCardIndex((prev) => (prev + 1) % words.length);
                  }}
                  className="rounded-2xl bg-[var(--brand-primary-action)] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[var(--brand-primary-hover)]"
                >
                  {t("Next", "Từ tiếp")} →
                </button>
              </div>
            </div>
          )
        )}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Collection Switcher Pills */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-2xl border border-stone-200/80 bg-stone-100/80 p-1 dark:border-[var(--border-subtle)] dark:bg-[var(--bg-surface)]">
          <button
            type="button"
            onClick={() => setCollection("toeic600")}
            className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
              collection === "toeic600"
                ? "bg-white text-stone-900 shadow-sm dark:bg-[var(--bg-elevated)] dark:text-zinc-100"
                : "text-stone-500 hover:text-stone-800 dark:text-zinc-400"
            }`}
          >
            {t("600 Essential TOEIC", "600 từ thiết yếu TOEIC")}
          </button>
          <button
            type="button"
            onClick={() => setCollection("common2000")}
            className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
              collection === "common2000"
                ? "bg-white text-stone-900 shadow-sm dark:bg-[var(--bg-elevated)] dark:text-zinc-100"
                : "text-stone-500 hover:text-stone-800 dark:text-zinc-400"
            }`}
          >
            {t("2,000+ Common Words", "2,000+ từ thông dụng")}
          </button>
        </div>

        <p className="text-xs text-stone-500 dark:text-zinc-400">
          {t(
            "Learn with IPA, native audio & real TOEIC examples.",
            "Học đúng với phiên âm IPA, phát âm chuẩn & ví dụ thực tế.",
          )}
        </p>
      </div>

      {/* Topic Cards Grid */}
      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {visiblePacks.map((pack) => {
          const Icon = ICON_MAP[pack.iconKey];
          const isFav = Boolean(favorites[pack.id]);
          return (
            <div
              key={pack.id}
              role="button"
              tabIndex={0}
              onClick={() => {
                setSelectedPackId(pack.id);
                setStudyMode("list");
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setSelectedPackId(pack.id);
                  setStudyMode("list");
                }
              }}
              className="group relative flex cursor-pointer flex-col justify-between rounded-2xl border border-stone-200/80 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-[var(--brand-primary)] hover:shadow-md dark:border-[var(--border-subtle)] dark:bg-[var(--bg-surface)]/95 dark:hover:border-[var(--brand-primary)]/60"
            >
              <div className="flex items-start justify-between">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--brand-primary)]/15 text-[var(--brand-primary-action)] transition group-hover:bg-[var(--brand-primary-action)] group-hover:text-white dark:text-[var(--brand-primary-text)]">
                  <Icon className="h-5 w-5" />
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setFavorites((prev) => ({
                      ...prev,
                      [pack.id]: !prev[pack.id],
                    }));
                  }}
                  className="rounded-lg p-1 text-stone-400 hover:bg-stone-100 hover:text-amber-500 dark:hover:bg-[var(--bg-elevated)]"
                  title={t("Favorite", "Đánh dấu yêu thích")}
                >
                  <Star
                    className={`h-4 w-4 ${
                      isFav ? "fill-amber-400 text-amber-400" : ""
                    }`}
                  />
                </button>
              </div>

              <div className="mt-4">
                <h4 className="font-bold text-stone-900 dark:text-zinc-100">
                  {pack.titleEn}
                </h4>
                <p className="mt-0.5 text-xs text-stone-500 dark:text-zinc-400">
                  {pack.titleVi}
                </p>
              </div>

              <div className="mt-3 flex items-center justify-between border-t border-stone-100 pt-2.5 text-[11px] font-semibold text-stone-400 dark:border-[var(--border-subtle)] dark:text-zinc-500">
                <span>
                  {pack.words.length} {t("words", "từ")}
                </span>
                <span className="text-[var(--brand-primary-action)] opacity-0 transition group-hover:opacity-100 dark:text-[var(--brand-primary-text)]">
                  {t("Study →", "Học ngay →")}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
