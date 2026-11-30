"use client";

import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Bookmark,
  Check,
  Layers,
  LayoutGrid,
  Loader2,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Volume2,
} from "lucide-react";
import type { VocabStatusDto } from "@english-learning/contracts";
import { VocabTopicBrowser } from "@/components/vocab-topic-browser";
import { apiClient } from "@/lib/api";
import { speakText } from "@/lib/speech";

interface VocabularyScreenProps {
  t: (en: string, vi: string) => string;
  onStartReview: () => void;
  onToast: (msg: string) => void;
}

export function VocabularyScreen({ t, onStartReview, onToast }: VocabularyScreenProps) {
  const queryClient = useQueryClient();
  const [subTab, setSubTab] = useState<"topics" | "mine" | "core">("topics");

  // My Vocabulary state
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<VocabStatusDto | "ALL">("ALL");
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState("");
  const [quickTerm, setQuickTerm] = useState("");

  // Core 500+ Vocabulary state
  const [coreTopic, setCoreTopic] = useState<string>("ALL");
  const [coreCefr, setCoreCefr] = useState<string>("ALL");
  const [coreSearch, setCoreSearch] = useState("");
  const [corePage, setCorePage] = useState(1);
  const CORE_PAGE_SIZE = 24;

  const vocabQuery = useQuery({
    queryKey: ["vocabulary", search, statusFilter],
    queryFn: () =>
      apiClient.listVocabulary({
        search: search.trim() || undefined,
        status: statusFilter === "ALL" ? undefined : statusFilter,
      }),
  });

  const coreQuery = useQuery({
    queryKey: ["vocabulary-core", coreTopic, coreCefr, coreSearch],
    queryFn: () =>
      apiClient.listCoreVocabulary({
        topic: coreTopic === "ALL" ? undefined : coreTopic,
        cefrLevel: coreCefr === "ALL" ? undefined : coreCefr,
        search: coreSearch.trim() || undefined,
      }),
  });

  const invalidateVocab = () => {
    void queryClient.invalidateQueries({ queryKey: ["vocabulary"] });
    void queryClient.invalidateQueries({ queryKey: ["vocabulary-core"] });
    void queryClient.invalidateQueries({ queryKey: ["review-due"] });
    void queryClient.invalidateQueries({ queryKey: ["progress-summary"] });
  };

  const quickAddMutation = useMutation({
    mutationFn: (term: string) => apiClient.quickAddVocabulary({ term }),
    onSuccess: (res) => {
      setQuickTerm("");
      invalidateVocab();
      if (res.alreadyExisted) {
        onToast(
          t(
            `"${res.item.term}" is already in your vocabulary list.`,
            `Từ "${res.item.term}" đã có trong sổ tay của bạn (đã chặn trùng).`,
          ),
        );
      } else {
        onToast(
          t(
            `Added "${res.item.term}" to your vocabulary!`,
            `Đã thêm "${res.item.term}" vào sổ tay để học!`,
          ),
        );
      }
    },
    onError: (err) => {
      onToast(err instanceof Error ? err.message : t("Failed to add word", "Không thêm được từ"));
    },
  });

  const addCoreMutation = useMutation({
    mutationFn: (terms: string[]) => apiClient.addCoreVocabulary({ terms }),
    onSuccess: (res) => {
      invalidateVocab();
      if (res.addedCount === 0 && res.skippedCount > 0) {
        onToast(
          t(
            "Selected word(s) are already in your vocabulary.",
            "Từ này đã có trong sổ tay của bạn rồi.",
          ),
        );
      } else {
        onToast(
          t(
            `Added ${res.addedCount} new word(s) to study!`,
            `Đã thêm ${res.addedCount} từ mới vào sổ tay để ôn tập!`,
          ),
        );
      }
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiClient.deleteVocabulary(id),
    onSuccess: () => {
      invalidateVocab();
      onToast(t("Removed from vocabulary", "Đã xóa khỏi từ vựng"));
    },
  });

  const updateNoteMutation = useMutation({
    mutationFn: ({ id, note }: { id: string; note: string }) =>
      apiClient.updateVocabulary(id, { note }),
    onSuccess: () => {
      setEditingNoteId(null);
      void queryClient.invalidateQueries({ queryKey: ["vocabulary"] });
      onToast(t("Note saved", "Đã lưu ghi chú"));
    },
  });

  const handleQuickAddSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = quickTerm.trim();
    if (!trimmed || quickAddMutation.isPending) return;
    quickAddMutation.mutate(trimmed);
  };

  const coreItems = coreQuery.data?.items ?? [];
  const coreTotalPages = Math.max(1, Math.ceil(coreItems.length / CORE_PAGE_SIZE));
  const safeCorePage = Math.min(corePage, coreTotalPages);
  const pagedCoreItems = coreItems.slice(
    (safeCorePage - 1) * CORE_PAGE_SIZE,
    safeCorePage * CORE_PAGE_SIZE,
  );

  const unsavedInView = coreItems
    .filter((item) => !item.alreadySaved)
    .slice(0, 10);

  return (
    <div className="space-y-5">
      {/* Top Switcher + Quick Add + Review CTA */}
      <div className="luma-card p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div
          className="grid grid-cols-2 p-1 rounded-xl gap-1 shrink-0"
          style={{ backgroundColor: "var(--bg-elevated)" }}
        >
          <button
            type="button"
            onClick={() => setSubTab(subTab === "core" ? "core" : "topics")}
            className="px-4 py-2 rounded-lg text-[13px] font-semibold inline-flex items-center justify-center gap-1.5"
            style={{
              backgroundColor: subTab !== "mine" ? "var(--bg-surface)" : "transparent",
              color: subTab !== "mine" ? "var(--brand-primary-text)" : "var(--text-muted)",
            }}
          >
            <LayoutGrid className="w-4 h-4" />
            <span>{t("Vocab Library", "Kho từ theo chủ đề")}</span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab("mine")}
            className="px-4 py-2 rounded-lg text-[13px] font-semibold inline-flex items-center justify-center gap-1.5"
            style={{
              backgroundColor: subTab === "mine" ? "var(--bg-surface)" : "transparent",
              color: subTab === "mine" ? "var(--brand-primary-text)" : "var(--text-muted)",
            }}
          >
            <Bookmark className="w-4 h-4" />
            <span>
              {t("My Vocabulary", "Sổ tay của tôi")} ({vocabQuery.data?.total ?? 0})
            </span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 flex-1 lg:justify-end">
          <form onSubmit={handleQuickAddSubmit} className="flex items-center gap-1.5 flex-1 max-w-xs">
            <input
              type="text"
              value={quickTerm}
              onChange={(e) => setQuickTerm(e.target.value)}
              placeholder={t("Quick add any word...", "Thêm nhanh từ mới...")}
              className="w-full px-3.5 py-2 rounded-xl border text-[13px] outline-none"
              style={{
                backgroundColor: "var(--bg-canvas)",
                borderColor: "var(--border-subtle)",
              }}
            />
            <button
              type="submit"
              disabled={!quickTerm.trim() || quickAddMutation.isPending}
              className="px-3 py-2 rounded-xl font-semibold text-[13px] inline-flex items-center gap-1 shrink-0 disabled:opacity-50"
              style={{
                backgroundColor: "var(--brand-primary-soft)",
                color: "var(--brand-primary-text)",
              }}
              title={t("Look up & add (deduplicated)", "Tra nghĩa & thêm vào sổ tay")}
            >
              {quickAddMutation.isPending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Plus className="w-4 h-4" />
              )}
              <span>{t("Add", "Thêm")}</span>
            </button>
          </form>

          <button
            onClick={onStartReview}
            className="px-4 py-2 rounded-xl font-semibold text-[13px] inline-flex items-center gap-1.5 shrink-0"
            style={{ backgroundColor: "var(--brand-primary-action)", color: "#FFFFFF" }}
          >
            <Layers className="w-4 h-4" />
            <span>
              {t("Review", "Ôn tập")} ({vocabQuery.data?.dueCount ?? 0})
            </span>
          </button>
        </div>
      </div>

      {/* Library sub-toggle when browsing Vocab Library */}
      {subTab !== "mine" && (
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSubTab("topics")}
            className="px-3.5 py-1.5 rounded-full text-[12.5px] font-semibold border transition-colors"
            style={{
              backgroundColor:
                subTab === "topics" ? "var(--brand-primary-soft)" : "var(--bg-surface)",
              borderColor:
                subTab === "topics" ? "var(--brand-primary)" : "var(--border-subtle)",
              color:
                subTab === "topics" ? "var(--brand-primary-text)" : "var(--text-secondary)",
            }}
          >
            {t("TOEIC & Common Topics", "Bộ chủ đề TOEIC & Thông dụng")}
          </button>
          <button
            type="button"
            onClick={() => setSubTab("core")}
            className="px-3.5 py-1.5 rounded-full text-[12.5px] font-semibold border inline-flex items-center gap-1.5 transition-colors"
            style={{
              backgroundColor:
                subTab === "core" ? "var(--brand-primary-soft)" : "var(--bg-surface)",
              borderColor:
                subTab === "core" ? "var(--brand-primary)" : "var(--border-subtle)",
              color:
                subTab === "core" ? "var(--brand-primary-text)" : "var(--text-secondary)",
            }}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>
              {t("Core 500+ Speaking", "Kho giao tiếp 500+")} (
              {coreQuery.data?.savedCount ?? 0}/{coreQuery.data?.totalAvailable ?? 500})
            </span>
          </button>
        </div>
      )}

      {/* TAB 0: VOCABULARY BY TOPIC */}
      {subTab === "topics" ? (
        <VocabTopicBrowser t={t} onToast={onToast} onSavedWords={invalidateVocab} />
      ) : subTab === "mine" ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[220px] max-w-md">
              <Search
                className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2"
                style={{ color: "var(--text-muted)" }}
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t("Search saved words or meanings...", "Tìm trong sổ tay từ vựng...")}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border text-[13.5px] outline-none"
                style={{
                  backgroundColor: "var(--bg-surface)",
                  borderColor: "var(--border-subtle)",
                }}
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as VocabStatusDto | "ALL")}
              className="px-3 py-2.5 rounded-xl border text-[13px]"
              style={{
                backgroundColor: "var(--bg-surface)",
                borderColor: "var(--border-subtle)",
              }}
            >
              <option value="ALL">{t("All statuses", "Tất cả trạng thái")}</option>
              <option value="NEW">{t("New", "Mới")}</option>
              <option value="LEARNING">{t("Learning", "Đang học")}</option>
              <option value="MASTERED">{t("Mastered", "Đã thuộc")}</option>
            </select>
          </div>

          {vocabQuery.isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[1, 2, 3].map((n) => (
                <div key={n} className="luma-card p-5 h-36 animate-pulse" />
              ))}
            </div>
          ) : (vocabQuery.data?.items.length ?? 0) === 0 ? (
            <div className="luma-card p-8 text-center space-y-3">
              <Bookmark className="w-8 h-8 mx-auto" style={{ color: "var(--text-muted)" }} />
              <div className="font-semibold">{t("Your vocabulary list is empty", "Sổ tay từ vựng chưa có từ nào")}</div>
              <p className="text-[13.5px] max-w-md mx-auto" style={{ color: "var(--text-secondary)" }}>
                {t(
                  "Pick words from the Common 500+ library or click any word while listening or translating.",
                  "Bạn có thể chọn từ ngay trong Kho giao tiếp bên cạnh, hoặc bấm vào từ mới khi Luyện nghe / Luyện dịch.",
                )}
              </p>
              <button
                type="button"
                onClick={() => setSubTab("core")}
                className="px-4 py-2 rounded-xl text-[13px] font-semibold inline-flex items-center gap-1.5"
                style={{
                  backgroundColor: "var(--brand-primary-soft)",
                  color: "var(--brand-primary-text)",
                }}
              >
                <Sparkles className="w-4 h-4" />
                <span>{t("Browse Common 500+ Words", "Mở kho từ giao tiếp")}</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {vocabQuery.data?.items.map((item) => (
                <div key={item.id} className="luma-card p-5 flex flex-col justify-between gap-3">
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="font-bold text-lg">{item.term}</h3>
                          <button
                            type="button"
                            onClick={() => speakText(item.term)}
                            className="p-1 rounded-lg"
                            style={{ color: "var(--brand-primary-text)" }}
                            title={t("Pronounce", "Phát âm")}
                          >
                            <Volume2 className="w-4 h-4" />
                          </button>
                        </div>
                        <div className="text-[12px]" style={{ color: "var(--text-muted)" }}>
                          {item.ipa ?? ""} {item.partOfSpeech ? `· ${item.partOfSpeech}` : ""}
                        </div>
                      </div>

                      <div className="flex items-center gap-1">
                        <span
                          className="px-2 py-0.5 rounded-full text-[10.5px] font-semibold"
                          style={{
                            backgroundColor:
                              item.status === "MASTERED"
                                ? "var(--status-success-soft)"
                                : "var(--accent-lavender-soft)",
                            color:
                              item.status === "MASTERED"
                                ? "var(--status-success-text)"
                                : "var(--accent-lavender-text)",
                          }}
                        >
                          {item.status === "NEW"
                            ? t("New", "Mới")
                            : item.status === "LEARNING"
                              ? t("Learning", "Đang học")
                              : t("Mastered", "Đã thuộc")}
                        </span>
                        <button
                          onClick={() => deleteMutation.mutate(item.id)}
                          className="p-1 rounded-lg"
                          style={{ color: "var(--text-muted)" }}
                          title={t("Delete", "Xóa")}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="text-[14px] font-semibold" style={{ color: "var(--brand-primary-text)" }}>
                      {item.viMeaning}
                    </div>
                    <div className="text-[12.5px]" style={{ color: "var(--text-secondary)" }}>
                      {item.enDefinition}
                    </div>

                    {item.contexts[0]?.originalSentence && (
                      <div
                        className="text-[12px] italic p-2.5 rounded-xl"
                        style={{ backgroundColor: "var(--bg-elevated)", color: "var(--text-secondary)" }}
                      >
                        “{item.contexts[0].originalSentence}”
                      </div>
                    )}
                  </div>

                  <div className="pt-2 border-t text-[12px]" style={{ borderColor: "var(--border-subtle)" }}>
                    {editingNoteId === item.id ? (
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={noteDraft}
                          onChange={(e) => setNoteDraft(e.target.value)}
                          placeholder={t("Personal note...", "Ghi chú cá nhân...")}
                          className="flex-1 px-2.5 py-1.5 rounded-lg border text-[12px]"
                          style={{ backgroundColor: "var(--bg-canvas)", borderColor: "var(--border-subtle)" }}
                        />
                        <button
                          onClick={() => updateNoteMutation.mutate({ id: item.id, note: noteDraft })}
                          className="px-2.5 py-1.5 rounded-lg font-semibold"
                          style={{ backgroundColor: "var(--brand-primary-action)", color: "#FFFFFF" }}
                        >
                          {t("Save", "Lưu")}
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => {
                          setEditingNoteId(item.id);
                          setNoteDraft(item.note ?? "");
                        }}
                        className="text-left hover:underline"
                        style={{ color: "var(--text-muted)" }}
                      >
                        {item.note ? `📝 ${item.note}` : t("+ Add personal note", "+ Thêm ghi chú")}
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        /* TAB 2: CORE 500+ CONVERSATIONAL VOCABULARY */
        <div className="space-y-4">
          <div className="luma-card p-4 space-y-3">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2 flex-1">
                <div className="relative flex-1 min-w-[200px] max-w-sm">
                  <Search
                    className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2"
                    style={{ color: "var(--text-muted)" }}
                  />
                  <input
                    type="text"
                    value={coreSearch}
                    onChange={(e) => {
                      setCoreSearch(e.target.value);
                      setCorePage(1);
                    }}
                    placeholder={t("Filter common words...", "Tìm từ tiếng Anh hoặc nghĩa Việt...")}
                    className="w-full pl-10 pr-4 py-2 rounded-xl border text-[13px] outline-none"
                    style={{
                      backgroundColor: "var(--bg-canvas)",
                      borderColor: "var(--border-subtle)",
                    }}
                  />
                </div>

                <select
                  value={coreCefr}
                  onChange={(e) => {
                    setCoreCefr(e.target.value);
                    setCorePage(1);
                  }}
                  className="px-3 py-2 rounded-xl border text-[13px] font-medium"
                  style={{
                    backgroundColor: "var(--bg-canvas)",
                    borderColor: "var(--border-subtle)",
                  }}
                >
                  <option value="ALL">{t("All levels", "Mọi cấp độ")}</option>
                  <option value="A1">A1</option>
                  <option value="A2">A2</option>
                  <option value="B1">B1</option>
                  <option value="B2">B2</option>
                </select>
              </div>

              {unsavedInView.length > 0 && (
                <button
                  type="button"
                  disabled={addCoreMutation.isPending}
                  onClick={() => addCoreMutation.mutate(unsavedInView.map((w) => w.term))}
                  className="px-4 py-2 rounded-xl font-semibold text-[13px] inline-flex items-center gap-1.5 self-start md:self-auto disabled:opacity-50"
                  style={{
                    backgroundColor: "var(--accent-lavender-action)",
                    color: "#FFFFFF",
                  }}
                >
                  {addCoreMutation.isPending ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Plus className="w-4 h-4" />
                  )}
                  <span>
                    {t(
                      `Add ${unsavedInView.length} unlearned words`,
                      `Thêm ${unsavedInView.length} từ chưa lưu để học`,
                    )}
                  </span>
                </button>
              )}
            </div>

            {/* Topic Pills */}
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setCoreTopic("ALL");
                  setCorePage(1);
                }}
                className="px-3 py-1 rounded-full text-[12px] font-semibold border transition-colors"
                style={{
                  backgroundColor:
                    coreTopic === "ALL" ? "var(--brand-primary-soft)" : "var(--bg-canvas)",
                  borderColor:
                    coreTopic === "ALL" ? "var(--brand-primary)" : "var(--border-subtle)",
                  color:
                    coreTopic === "ALL" ? "var(--brand-primary-text)" : "var(--text-secondary)",
                }}
              >
                {t("All topics", "Tất cả chủ đề")}
              </button>
              {(coreQuery.data?.topics ?? []).map((topic) => {
                const active = coreTopic === topic;
                return (
                  <button
                    key={topic}
                    type="button"
                    onClick={() => {
                      setCoreTopic(topic);
                      setCorePage(1);
                    }}
                    className="px-3 py-1 rounded-full text-[12px] font-semibold border transition-colors"
                    style={{
                      backgroundColor: active ? "var(--brand-primary-soft)" : "var(--bg-canvas)",
                      borderColor: active ? "var(--brand-primary)" : "var(--border-subtle)",
                      color: active ? "var(--brand-primary-text)" : "var(--text-secondary)",
                    }}
                  >
                    {topic}
                  </button>
                );
              })}
            </div>
          </div>

          {coreQuery.isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div key={n} className="luma-card p-5 h-36 animate-pulse" />
              ))}
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {pagedCoreItems.map((word) => (
                <div key={word.term} className="luma-card p-4 flex flex-col justify-between gap-3">
                  <div className="space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-1.5">
                          <h3 className="font-bold text-[16px]">{word.term}</h3>
                          <button
                            type="button"
                            onClick={() => speakText(word.term)}
                            className="p-1 rounded-lg"
                            style={{ color: "var(--brand-primary-text)" }}
                            title={t("Pronounce", "Phát âm")}
                          >
                            <Volume2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <div className="text-[11.5px]" style={{ color: "var(--text-muted)" }}>
                          {word.ipa ?? ""} · {word.partOfSpeech}
                        </div>
                      </div>

                      <span
                        className="px-2 py-0.5 rounded-full text-[10.5px] font-bold shrink-0"
                        style={{
                          backgroundColor: "var(--accent-lavender-soft)",
                          color: "var(--accent-lavender-text)",
                        }}
                      >
                        {word.cefrLevel}
                      </span>
                    </div>

                    <div className="text-[14px] font-semibold" style={{ color: "var(--brand-primary-text)" }}>
                      {word.viMeaning}
                    </div>
                    <div className="text-[12px] italic" style={{ color: "var(--text-secondary)" }}>
                      “{word.example}”
                    </div>
                  </div>

                  {word.alreadySaved ? (
                    <div
                      className="w-full py-2 px-3 rounded-xl text-[12.5px] font-semibold inline-flex items-center justify-center gap-1.5"
                      style={{
                        backgroundColor: "var(--status-success-soft)",
                        color: "var(--status-success-text)",
                      }}
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>{t("Saved in your list", "Đã có trong sổ tay")}</span>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={addCoreMutation.isPending}
                      onClick={() => addCoreMutation.mutate([word.term])}
                      className="w-full py-2 px-3 rounded-xl text-[12.5px] font-semibold border inline-flex items-center justify-center gap-1.5 transition-colors hover:opacity-85 disabled:opacity-50"
                      style={{
                        backgroundColor: "var(--bg-canvas)",
                        borderColor: "var(--border-subtle)",
                        color: "var(--text-primary)",
                      }}
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{t("Add to study", "Thêm vào sổ tay")}</span>
                    </button>
                  )}
                </div>
              ))}
              </div>

              {coreTotalPages > 1 && (
                <div className="flex items-center justify-between pt-2">
                  <button
                    type="button"
                    disabled={safeCorePage <= 1}
                    onClick={() => setCorePage((p) => Math.max(1, p - 1))}
                    className="px-3.5 py-2 rounded-xl border text-[13px] font-semibold disabled:opacity-40"
                    style={{
                      backgroundColor: "var(--bg-surface)",
                      borderColor: "var(--border-subtle)",
                    }}
                  >
                    ← {t("Previous", "Trang trước")}
                  </button>
                  <span className="text-[13px] font-medium" style={{ color: "var(--text-secondary)" }}>
                    {t("Page", "Trang")} {safeCorePage} / {coreTotalPages} ({coreItems.length}{" "}
                    {t("words", "từ")})
                  </span>
                  <button
                    type="button"
                    disabled={safeCorePage >= coreTotalPages}
                    onClick={() => setCorePage((p) => Math.min(coreTotalPages, p + 1))}
                    className="px-3.5 py-2 rounded-xl border text-[13px] font-semibold disabled:opacity-40"
                    style={{
                      backgroundColor: "var(--bg-surface)",
                      borderColor: "var(--border-subtle)",
                    }}
                  >
                    {t("Next", "Trang sau")} →
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
