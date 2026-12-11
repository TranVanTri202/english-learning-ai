"use client";

import { useEffect, useMemo, useState } from "react";
import type {
  ToeicBankResponseDto,
  ToeicPart1ItemDto,
  ToeicPart2ItemDto,
  ToeicPart3ItemDto,
  ToeicPart4ItemDto,
  ToeicPart5ItemDto,
} from "@english-learning/contracts";
import {
  AlignLeft,
  ArrowRight,
  BarChart3,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  EyeOff,
  FileText,
  Headphones,
  Image as ImageIcon,
  Loader2,
  MessageSquare,
  Mic,
  Pause,
  PenTool,
  Play,
  RotateCcw,
  Sparkles,
  Target,
  Trophy,
  Volume2,
  XCircle,
} from "lucide-react";

import { ToeicMiniTest } from "@/components/toeic-mini-test";
import { apiClient } from "@/lib/api";
import { playErrorSound, playSuccessSound } from "@/lib/sound-effects";
import { type NeuralVoice, speakSequence, speakText, stopSpeech } from "@/lib/speech";

interface ToeicScreenProps {
  t: (en: string, vi: string) => string;
  onToast: (message: string) => void;
  onFocusModeChange?: (focused: boolean) => void;
}

type ToeicPartNum = 1 | 2 | 3 | 4 | 5 | 6 | 7;

const OPTION_LETTERS = ["A", "B", "C", "D"] as const;

function normalizeText(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9'\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function computeWordAccuracy(expected: string, actual: string): number {
  const expWords = normalizeText(expected).split(" ").filter(Boolean);
  const actWords = normalizeText(actual).split(" ").filter(Boolean);
  if (expWords.length === 0) return 0;
  if (actWords.length === 0) return 0;

  let matched = 0;
  const used = new Array<boolean>(actWords.length).fill(false);
  for (const w of expWords) {
    const idx = actWords.findIndex((aw, i) => !used[i] && aw === w);
    if (idx !== -1) {
      used[idx] = true;
      matched += 1;
    }
  }
  return Math.round((matched / expWords.length) * 100);
}

function formatVoiceLabel(voice: string): string {
  if (voice.startsWith("en-US")) return "US";
  if (voice.startsWith("en-GB")) return "UK";
  if (voice.startsWith("en-AU")) return "AU";
  if (voice.startsWith("en-CA")) return "CA";
  return "EN";
}

export function ToeicScreen({ t, onToast, onFocusModeChange }: ToeicScreenProps) {
  const [part, setPart] = useState<ToeicPartNum>(1);
  const [inPractice, setInPractice] = useState(false);
  const [showQuestionList, setShowQuestionList] = useState(false);
  const [bank, setBank] = useState<ToeicBankResponseDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [topicInput, setTopicInput] = useState("");
  const [rate, setRate] = useState<number>(1.0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [activeStep, setActiveStep] = useState<number | null>(null);

  // Per-part active item index & completed tracker
  const [indices, setIndices] = useState<Record<ToeicPartNum, number>>({
    1: 0,
    2: 0,
    3: 0,
    4: 0,
    5: 0,
    6: 0,
    7: 0,
  });
  const [completedIds, setCompletedIds] = useState<Record<string, boolean>>({});
  const [itemFilter, setItemFilter] = useState<"todo" | "all" | "done">("todo");

  // Part 1 state
  const [p1Choice, setP1Choice] = useState<number | null>(null);
  const [p1Dictation, setP1Dictation] = useState<[string, string, string, string]>([
    "",
    "",
    "",
    "",
  ]);
  const [p1Revealed, setP1Revealed] = useState<[boolean, boolean, boolean, boolean]>([
    false,
    false,
    false,
    false,
  ]);
  const [p1Checked, setP1Checked] = useState(false);

  // Part 2 state
  const [p2Choice, setP2Choice] = useState<number | null>(null);
  const [p2DictationQ, setP2DictationQ] = useState("");
  const [p2DictationR, setP2DictationR] = useState<[string, string, string]>(["", "", ""]);
  const [p2RevealedQ, setP2RevealedQ] = useState(false);
  const [p2RevealedR, setP2RevealedR] = useState<[boolean, boolean, boolean]>([
    false,
    false,
    false,
  ]);
  const [p2Checked, setP2Checked] = useState(false);

  // Part 3, 4, 6 & 7 state
  const [multiChoices, setMultiChoices] = useState<Record<number, number>>({});
  const [multiChecked, setMultiChecked] = useState(false);
  const [showTranscript, setShowTranscript] = useState(false);

  // Part 5 state
  const [p5Choice, setP5Choice] = useState<number | null>(null);
  const [p5Checked, setP5Checked] = useState(false);
  const [miniTestMode, setMiniTestMode] = useState(false);

  useEffect(() => {
    onFocusModeChange?.(inPractice || miniTestMode);
    return () => onFocusModeChange?.(false);
  }, [inPractice, miniTestMode, onFocusModeChange]);

  const hydrateCompleted = (ids: string[]) => {
    const map: Record<string, boolean> = {};
    for (const id of ids) map[id] = true;
    setCompletedIds((prev) => ({ ...prev, ...map }));
  };

  const loadBank = async () => {
    setLoading(true);
    try {
      const data = await apiClient.getToeicBank();
      setBank(data);
      hydrateCompleted(data.completedIds ?? []);
    } catch (error) {
      onToast(
        error instanceof Error
          ? error.message
          : t("Failed to load TOEIC exercises.", "Không tải được bài tập TOEIC."),
      );
    } finally {
      setLoading(false);
    }
  };

  const computeResumeIndices = (data: ToeicBankResponseDto): Record<ToeicPartNum, number> => {
    const doneSet = new Set(data.completedIds ?? []);
    const firstUnfinished = (items: Array<{ id: string }>) => {
      const idx = items.findIndex((item) => !doneSet.has(item.id));
      return idx === -1 ? 0 : idx;
    };
    return {
      1: firstUnfinished(data.part1),
      2: firstUnfinished(data.part2),
      3: firstUnfinished(data.part3),
      4: firstUnfinished(data.part4),
      5: firstUnfinished(data.part5),
      6: firstUnfinished(data.part6),
      7: firstUnfinished(data.part7),
    };
  };

  useEffect(() => {
    let active = true;
    setLoading(true);
    apiClient
      .getToeicBank()
      .then((data) => {
        if (active) {
          setBank(data);
          hydrateCompleted(data.completedIds ?? []);
          setIndices(computeResumeIndices(data));
        }
      })
      .catch((error: unknown) => {
        if (active) {
          onToast(
            error instanceof Error
              ? error.message
              : t("Failed to load TOEIC exercises.", "Không tải được bài tập TOEIC."),
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      stopSpeech();
    };
  }, []);

  const resetCurrentAttempt = () => {
    stopSpeech();
    setIsPlaying(false);
    setActiveStep(null);
    setP1Choice(null);
    setP1Dictation(["", "", "", ""]);
    setP1Revealed([false, false, false, false]);
    setP1Checked(false);
    setP2Choice(null);
    setP2DictationQ("");
    setP2DictationR(["", "", ""]);
    setP2RevealedQ(false);
    setP2RevealedR([false, false, false]);
    setP2Checked(false);
    setMultiChoices({});
    setMultiChecked(false);
    setShowTranscript(false);
    setP5Choice(null);
    setP5Checked(false);
  };

  const handleSelectPart = (nextPart: ToeicPartNum) => {
    resetCurrentAttempt();
    setPart(nextPart);
    setInPractice(true);
    setShowQuestionList(false);
  };

  const currentList = useMemo(() => {
    if (!bank) return [];
    if (part === 1) return bank.part1;
    if (part === 2) return bank.part2;
    if (part === 3) return bank.part3;
    if (part === 4) return bank.part4;
    if (part === 5) return bank.part5;
    if (part === 6) return bank.part6;
    return bank.part7;
  }, [bank, part]);

  const currentIndex = Math.min(
    indices[part],
    Math.max(0, currentList.length - 1),
  );

  const currentItem = currentList[currentIndex] ?? null;

  const goToIndex = (nextIdx: number) => {
    if (currentList.length === 0) return;
    const clamped = (nextIdx + currentList.length) % currentList.length;
    resetCurrentAttempt();
    setIndices((prev) => ({ ...prev, [part]: clamped }));
  };

  const handleStopAudio = () => {
    stopSpeech();
    setIsPlaying(false);
    setActiveStep(null);
  };

  const handlePlaySingle = (text: string, voice: string) => {
    stopSpeech();
    setIsPlaying(true);
    setActiveStep(null);
    speakText(text, rate, voice as NeuralVoice, () => {
      setIsPlaying(false);
    });
  };

  const handlePlayPart1Full = (item: ToeicPart1ItemDto) => {
    if (isPlaying) {
      handleStopAudio();
      return;
    }
    setIsPlaying(true);
    const segments = item.statements.map((stmt, idx) => ({
      text: `${OPTION_LETTERS[idx]}. ${stmt}`,
      voice: item.voice as NeuralVoice,
      pauseMs: 800,
    }));
    speakSequence(
      segments,
      rate,
      (idx) => setActiveStep(idx),
      () => {
        setIsPlaying(false);
        setActiveStep(null);
      },
    );
  };

  const handlePlayPart2Full = (item: ToeicPart2ItemDto) => {
    if (isPlaying) {
      handleStopAudio();
      return;
    }
    setIsPlaying(true);
    const segments = [
      {
        text: item.questionText,
        voice: item.questionVoice as NeuralVoice,
        pauseMs: 850,
      },
      ...item.responses.map((resp, idx) => ({
        text: `${OPTION_LETTERS[idx]}. ${resp}`,
        voice: item.responseVoice as NeuralVoice,
        pauseMs: 700,
      })),
    ];
    speakSequence(
      segments,
      rate,
      (idx) => setActiveStep(idx),
      () => {
        setIsPlaying(false);
        setActiveStep(null);
      },
    );
  };

  const handlePlayPart3Full = (item: ToeicPart3ItemDto) => {
    if (isPlaying) {
      handleStopAudio();
      return;
    }
    setIsPlaying(true);
    const segments = item.lines.map((line) => ({
      text: line.text,
      voice: line.voice as NeuralVoice,
      pauseMs: 350,
    }));
    speakSequence(
      segments,
      rate,
      (idx) => setActiveStep(idx),
      () => {
        setIsPlaying(false);
        setActiveStep(null);
      },
    );
  };

  const handlePlayPart4Full = (item: ToeicPart4ItemDto) => {
    if (isPlaying) {
      handleStopAudio();
      return;
    }
    setIsPlaying(true);
    speakText(item.transcript, rate, item.voice as NeuralVoice, () => {
      setIsPlaying(false);
      setActiveStep(null);
    });
  };

  const handleGenerateNew = async () => {
    setGenerating(true);
    try {
      await apiClient.generateToeicItem({
        part,
        topic: topicInput.trim() || undefined,
        count: 10,
      });
      await loadBank();
      setTopicInput("");
      resetCurrentAttempt();
      setIndices((prev) => ({
        ...prev,
        [part]: 0,
      }));
      onToast(
        t(
          `Generated 5 new Part ${part} exercises!`,
          `Đã tạo thêm 5 bài Part ${part} mới bằng AI!`,
        ),
      );
    } catch (error) {
      onToast(
        error instanceof Error
          ? error.message
          : t("Failed to generate TOEIC item.", "Không thể tạo đề mới lúc này."),
      );
    } finally {
      setGenerating(false);
    }
  };

  const checkPart1 = (item: ToeicPart1ItemDto) => {
    if (p1Choice === null && p1Dictation.every((d) => d.trim() === "")) {
      onToast(
        t(
          "Please select A/B/C/D or type what you heard first.",
          "Hãy chọn đáp án A/B/C/D hoặc gõ lại câu bạn nghe được trước nhé.",
        ),
      );
      return;
    }
    setP1Checked(true);
    setCompletedIds((prev) => ({ ...prev, [item.id]: true }));
    const isCorrect = p1Choice === item.correctIndex;
    void apiClient
      .recordToeicAttempt({
        itemId: item.id,
        part: 1,
        correctCount: isCorrect ? 1 : 0,
        totalCount: 1,
      })
      .catch(() => {});
    if (isCorrect) {
      playSuccessSound();
    } else if (p1Choice !== null) {
      playErrorSound();
    } else {
      playSuccessSound();
    }
  };

  const checkPart2 = (item: ToeicPart2ItemDto) => {
    if (p2Choice === null) {
      onToast(t("Select A, B, or C first.", "Hãy chọn đáp án A, B hoặc C trước."));
      return;
    }
    setP2Checked(true);
    setCompletedIds((prev) => ({ ...prev, [item.id]: true }));
    const isCorrect = p2Choice === item.correctIndex;
    void apiClient
      .recordToeicAttempt({
        itemId: item.id,
        part: 2,
        correctCount: isCorrect ? 1 : 0,
        totalCount: 1,
      })
      .catch(() => {});
    if (isCorrect) {
      playSuccessSound();
    } else {
      playErrorSound();
    }
  };

  const checkPart3Or4 = (questions: Array<{ correctIndex: number }>) => {
    if (Object.keys(multiChoices).length < questions.length) {
      onToast(
        t(
          "Please answer all questions before checking.",
          "Hãy chọn đáp án cho tất cả các câu hỏi trước khi kiểm tra.",
        ),
      );
      return;
    }
    setMultiChecked(true);
    const score = questions.filter(
      (q, idx) => multiChoices[idx] === q.correctIndex,
    ).length;
    if (currentItem) {
      setCompletedIds((prev) => ({ ...prev, [currentItem.id]: true }));
      void apiClient
        .recordToeicAttempt({
          itemId: currentItem.id,
          part: currentItem.part,
          correctCount: score,
          totalCount: questions.length,
        })
        .catch(() => {});
    }
    if (score >= 2) {
      playSuccessSound();
    } else {
      playErrorSound();
    }
  };

  const checkPart5 = (item: ToeicPart5ItemDto) => {
    if (p5Choice === null) {
      onToast(t("Select A, B, C, or D first.", "Hãy chọn đáp án A, B, C hoặc D trước."));
      return;
    }
    setP5Checked(true);
    setCompletedIds((prev) => ({ ...prev, [item.id]: true }));
    const isCorrect = p5Choice === item.correctIndex;
    void apiClient
      .recordToeicAttempt({
        itemId: item.id,
        part: 5,
        correctCount: isCorrect ? 1 : 0,
        totalCount: 1,
      })
      .catch(() => {});
    if (isCorrect) {
      playSuccessSound();
    } else {
      playErrorSound();
    }
  };

  const partTabs: Array<{
    id: ToeicPartNum;
    title: string;
    subtitle: string;
    icon: typeof ImageIcon;
    count: number;
  }> = [
    {
      id: 1,
      title: "Part 1",
      subtitle: t("Photographs", "Mô tả tranh"),
      icon: ImageIcon,
      count: bank?.part1.length ?? 0,
    },
    {
      id: 2,
      title: "Part 2",
      subtitle: t("Question-Response", "Hỏi - Đáp"),
      icon: MessageSquare,
      count: bank?.part2.length ?? 0,
    },
    {
      id: 3,
      title: "Part 3",
      subtitle: t("Conversations", "Hội thoại"),
      icon: Headphones,
      count: bank?.part3.length ?? 0,
    },
    {
      id: 4,
      title: "Part 4",
      subtitle: t("Talks", "Bài nói đơn"),
      icon: Mic,
      count: bank?.part4.length ?? 0,
    },
    {
      id: 5,
      title: "Part 5",
      subtitle: t("Incomplete Sentences", "Điền câu"),
      icon: PenTool,
      count: bank?.part5?.length ?? 0,
    },
    {
      id: 6,
      title: "Part 6",
      subtitle: t("Text Completion", "Điền đoạn văn"),
      icon: AlignLeft,
      count: bank?.part6?.length ?? 0,
    },
    {
      id: 7,
      title: "Part 7",
      subtitle: t("Reading Comp.", "Đọc hiểu"),
      icon: BookOpen,
      count: bank?.part7?.length ?? 0,
    },
  ];

  if (miniTestMode && bank) {
    return (
      <div className="mx-auto max-w-5xl pb-10">
        <ToeicMiniTest
          bank={bank}
          rate={rate}
          t={t}
          onExit={() => setMiniTestMode(false)}
          onCompleted={() => void loadBank()}
        />
      </div>
    );
  }

  return (
    <div className="w-full space-y-5 pb-8 page-enter">
      {/* Header & Part Tabs (only shown on Part Picker screen) — Exact Match to Reference */}
      {!inPractice && (() => {
        const allItems = bank
          ? [
              ...bank.part1,
              ...bank.part2,
              ...bank.part3,
              ...bank.part4,
              ...bank.part5,
              ...bank.part6,
              ...bank.part7,
            ]
          : [];
        const totalDone = allItems.filter((it) => Boolean(completedIds[it.id])).length;
        const totalCount = allItems.length || 1;
        const overallPct = Math.round((totalDone / totalCount) * 100);
        const estimatedToeic = totalDone === 0 ? 450 : Math.min(990, 450 + Math.round((totalDone / totalCount) * 450));

        const partItemsMap: Record<ToeicPartNum, Array<{ id: string }>> = {
          1: bank?.part1 ?? [],
          2: bank?.part2 ?? [],
          3: bank?.part3 ?? [],
          4: bank?.part4 ?? [],
          5: bank?.part5 ?? [],
          6: bank?.part6 ?? [],
          7: bank?.part7 ?? [],
        };

        const partDescMap: Record<ToeicPartNum, { vi: string; en: string }> = {
          1: { vi: "Nhận diện nội dung và tình huống trong hình ảnh.", en: "Identify actions and details in photographs." },
          2: { vi: "Nghe câu hỏi và chọn đáp án phù hợp.", en: "Listen to questions and choose the best response." },
          3: { vi: "Hiểu nội dung chính và chi tiết trong hội thoại.", en: "Understand main ideas & details in conversations." },
          4: { vi: "Nghe bài nói và trả lời các câu hỏi liên quan.", en: "Listen to short talks and answer questions." },
          5: { vi: "Chọn từ/cụm từ thích hợp để hoàn thành câu.", en: "Choose the right word or phrase to complete sentences." },
          6: { vi: "Chọn câu/từ thích hợp để hoàn thiện đoạn văn.", en: "Complete texts with grammar & context clues." },
          7: { vi: "Đọc đoạn văn, email, thông báo... và trả lời câu hỏi.", en: "Read passages, emails, and notices to answer questions." },
        };

        const listeningTotal = (bank?.part1.length ?? 0) + (bank?.part2.length ?? 0) + (bank?.part3.length ?? 0) + (bank?.part4.length ?? 0);
        const readingTotal = (bank?.part5.length ?? 0) + (bank?.part6.length ?? 0) + (bank?.part7.length ?? 0);

        const listeningDone = [...(bank?.part1 ?? []), ...(bank?.part2 ?? []), ...(bank?.part3 ?? []), ...(bank?.part4 ?? [])].filter((it) => Boolean(completedIds[it.id])).length;
        const readingDone = [...(bank?.part5 ?? []), ...(bank?.part6 ?? []), ...(bank?.part7 ?? [])].filter((it) => Boolean(completedIds[it.id])).length;
        const listeningPct = listeningTotal > 0 ? Math.round((listeningDone / listeningTotal) * 100) : 0;
        const readingPct = readingTotal > 0 ? Math.round((readingDone / readingTotal) * 100) : 0;

        const renderPartArt = (partId: ToeicPartNum) => {
          switch (partId) {
            case 1:
              return (
                <svg viewBox="0 0 48 48" className="h-12 w-12 shrink-0" fill="none" aria-hidden="true">
                  <rect width="48" height="48" rx="14" fill="#CCFBF1" fillOpacity="0.7" />
                  <rect x="10" y="12" width="28" height="24" rx="5" fill="#FFFFFF" stroke="#0F766E" strokeWidth="1.8" />
                  <circle cx="18" cy="20" r="3" fill="#F59E0B" />
                  <path d="M12 33L20 24L26 30L31 25L36 33H12Z" fill="#14B8A6" />
                </svg>
              );
            case 2:
              return (
                <svg viewBox="0 0 48 48" className="h-12 w-12 shrink-0" fill="none" aria-hidden="true">
                  <rect width="48" height="48" rx="14" fill="#E0F2FE" fillOpacity="0.8" />
                  <path d="M12 18C12 14.7 14.7 12 18 12H30C33.3 12 36 14.7 36 18V26C36 29.3 33.3 32 30 32H22L15 37V32H18C14.7 32 12 29.3 12 26V18Z" fill="#14B8A6" />
                  <text x="20" y="27" fill="#FFFFFF" fontSize="15" fontWeight="800" fontFamily="sans-serif">?</text>
                </svg>
              );
            case 3:
              return (
                <svg viewBox="0 0 48 48" className="h-12 w-12 shrink-0" fill="none" aria-hidden="true">
                  <rect width="48" height="48" rx="14" fill="#FEF3C7" fillOpacity="0.7" />
                  <rect x="15" y="9" width="18" height="12" rx="6" fill="#F59E0B" />
                  <circle cx="21" cy="15" r="1.5" fill="#FFFFFF" />
                  <circle cx="27" cy="15" r="1.5" fill="#FFFFFF" />
                  <circle cx="17" cy="27" r="4" fill="#0F766E" />
                  <path d="M11 38C11 34.5 13.7 32 17 32C20.3 32 23 34.5 23 38" fill="#0F766E" />
                  <circle cx="31" cy="27" r="4" fill="#14B8A6" />
                  <path d="M25 38C25 34.5 27.7 32 31 32C34.3 32 37 34.5 37 38" fill="#14B8A6" />
                </svg>
              );
            case 4:
              return (
                <svg viewBox="0 0 48 48" className="h-12 w-12 shrink-0" fill="none" aria-hidden="true">
                  <rect width="48" height="48" rx="14" fill="#FEF3C7" fillOpacity="0.8" />
                  <path d="M13 22L29 14V32L13 26V22Z" fill="#F59E0B" />
                  <rect x="29" y="13" width="4" height="20" rx="2" fill="#D97706" />
                  <rect x="15" y="26" width="4" height="8" rx="2" fill="#92400E" />
                  <path d="M36 18C38 20 38 26 36 28" stroke="#0F766E" strokeWidth="2.2" strokeLinecap="round" />
                </svg>
              );
            case 5:
              return (
                <svg viewBox="0 0 48 48" className="h-12 w-12 shrink-0" fill="none" aria-hidden="true">
                  <rect width="48" height="48" rx="14" fill="#E0E7FF" fillOpacity="0.75" />
                  <rect x="11" y="11" width="22" height="26" rx="4" fill="#FFFFFF" stroke="#6366F1" strokeWidth="1.6" />
                  <rect x="15" y="17" width="12" height="2.5" rx="1.2" fill="#94A3B8" />
                  <rect x="15" y="23" width="14" height="2.5" rx="1.2" fill="#94A3B8" />
                  <rect x="15" y="29" width="9" height="2.5" rx="1.2" fill="#94A3B8" />
                  <path d="M27 32L36 23L39 26L30 35L26 36L27 32Z" fill="#F59E0B" />
                </svg>
              );
            case 6:
              return (
                <svg viewBox="0 0 48 48" className="h-12 w-12 shrink-0" fill="none" aria-hidden="true">
                  <rect width="48" height="48" rx="14" fill="#CCFBF1" fillOpacity="0.75" />
                  <rect x="13" y="10" width="22" height="28" rx="5" fill="#FFFFFF" stroke="#0F766E" strokeWidth="1.8" />
                  <rect x="18" y="8" width="12" height="5" rx="2.5" fill="#0F766E" />
                  <circle cx="19" cy="20" r="2" fill="#14B8A6" />
                  <rect x="23" y="18.8" width="8" height="2.4" rx="1.2" fill="#CBD5E1" />
                  <circle cx="19" cy="26" r="2" fill="#14B8A6" />
                  <rect x="23" y="24.8" width="8" height="2.4" rx="1.2" fill="#CBD5E1" />
                  <circle cx="19" cy="32" r="2" fill="#14B8A6" />
                  <rect x="23" y="30.8" width="6" height="2.4" rx="1.2" fill="#CBD5E1" />
                </svg>
              );
            default:
              return (
                <svg viewBox="0 0 48 48" className="h-12 w-12 shrink-0" fill="none" aria-hidden="true">
                  <rect width="48" height="48" rx="14" fill="#E0F2FE" fillOpacity="0.8" />
                  <path d="M10 15C10 13.3 11.3 12 13 12H23V35H13C11.3 35 10 33.7 10 32V15Z" fill="#FFFFFF" stroke="#0284C7" strokeWidth="1.8" />
                  <path d="M38 15C38 13.3 36.7 12 35 12H25V35H35C36.7 35 38 33.7 38 32V15Z" fill="#FFFFFF" stroke="#0284C7" strokeWidth="1.8" />
                  <rect x="13" y="17" width="7" height="2.2" rx="1" fill="#38BDF8" />
                  <rect x="13" y="22" width="7" height="2.2" rx="1" fill="#BAE6FD" />
                  <rect x="28" y="17" width="7" height="2.2" rx="1" fill="#38BDF8" />
                  <rect x="28" y="22" width="7" height="2.2" rx="1" fill="#BAE6FD" />
                </svg>
              );
          }
        };

        return (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 items-start">
            {/* Left Sidebar: TOEIC Practice Studio */}
            <aside className="luma-card hidden lg:flex lg:col-span-2 flex-col justify-between p-4 gap-5">
              <div className="space-y-4">
                <div className="flex items-center gap-2.5 px-1">
                  <div
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white shadow-sm"
                    style={{ backgroundColor: "var(--brand-primary-action)" }}
                  >
                    <Headphones className="h-5 w-5" />
                  </div>
                  <div className="leading-tight">
                    <div className="text-[15px] font-extrabold">TOEIC</div>
                    <div className="text-[11px] font-medium" style={{ color: "var(--text-muted)" }}>
                      Practice Studio
                    </div>
                  </div>
                </div>

                <nav className="space-y-1 text-[13px]">
                  <button
                    type="button"
                    className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2.5 font-bold text-left"
                    style={{ backgroundColor: "var(--brand-primary-soft)", color: "var(--brand-primary-text)" }}
                  >
                    <BookOpen className="h-4 w-4 shrink-0" />
                    <span>{t("Overview", "Tổng quan")}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSelectPart(part)}
                    className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2.5 font-semibold text-left transition hover:bg-black/5 dark:hover:bg-white/5"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    <AlignLeft className="h-4 w-4 shrink-0" />
                    <span>{t("By Part", "Luyện theo Part")}</span>
                  </button>
                  <button
                    type="button"
                    disabled={!bank}
                    onClick={() => {
                      if (!bank) return;
                      stopSpeech();
                      setMiniTestMode(true);
                    }}
                    className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2.5 font-semibold text-left transition hover:bg-black/5 dark:hover:bg-white/5 disabled:opacity-50"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    <FileText className="h-4 w-4 shrink-0" />
                    <span>{t("Full Mock Exam", "Thi thử Full TOEIC")}</span>
                  </button>
                </nav>

                {/* Listening / Reading Mini Breakdown */}
                <div className="space-y-2.5 border-t pt-4" style={{ borderColor: "var(--border-subtle)" }}>
                  <div className="text-[11px] font-bold uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>
                    {t("Skill Breakdown", "Tiến độ kỹ năng")}
                  </div>
                  <div className="space-y-1">
                    <div className="flex justify-between text-[11.5px] font-semibold">
                      <span>Listening</span>
                      <span style={{ color: "var(--brand-primary-text)" }}>{listeningPct}%</span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full" style={{ backgroundColor: "var(--bg-elevated)" }}>
                      <div className="h-full rounded-full transition-all" style={{ width: `${listeningPct}%`, backgroundColor: "var(--brand-primary)" }} />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <div className="flex justify-between text-[11.5px] font-semibold">
                      <span>Reading</span>
                      <span style={{ color: "var(--brand-primary-text)" }}>{readingPct}%</span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full" style={{ backgroundColor: "var(--bg-elevated)" }}>
                      <div className="h-full rounded-full transition-all" style={{ width: `${readingPct}%`, backgroundColor: "var(--brand-primary)" }} />
                    </div>
                  </div>
                </div>

                {/* Audio Speed Quick Toggle */}
                <div className="space-y-2 border-t pt-4" style={{ borderColor: "var(--border-subtle)" }}>
                  <div className="text-[11px] font-bold uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>
                    {t("Audio Speed", "Tốc độ nghe")}
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {[0.85, 1.0].map((spd) => {
                      const active = rate === spd;
                      return (
                        <button
                          key={spd}
                          type="button"
                          onClick={() => setRate(spd)}
                          className={`rounded-lg py-1.5 text-[11.5px] font-bold transition ${
                            active ? "btn-accent shadow-sm" : "glass-pill"
                          }`}
                        >
                          {spd === 0.85 ? "0.85x" : "1.0x"}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Bottom Decorative TOEIC Books SVG */}
              <div className="pt-2 flex justify-center">
                <svg viewBox="0 0 130 96" className="w-32 h-24" fill="none" aria-hidden="true">
                  <ellipse cx="65" cy="84" rx="50" ry="8" fill="var(--brand-primary)" fillOpacity="0.14" />
                  <rect x="20" y="58" width="84" height="19" rx="6" fill="var(--brand-primary-action)" />
                  <rect x="27" y="62.5" width="70" height="10" rx="3" fill="#FFFFFF" fillOpacity="0.88" />
                  <rect x="26" y="38" width="74" height="20" rx="6" fill="var(--brand-primary)" />
                  <text x="45" y="52" fill="#FFFFFF" fontSize="11" fontWeight="800" fontFamily="sans-serif">TOEIC</text>
                  <path d="M90 38C90 23 101 15 114 15C114 28 105 38 90 38Z" fill="#34D399" />
                  <path d="M90 38C89 27 81 19 72 19C72 29 80 38 90 38Z" fill="var(--brand-primary)" fillOpacity="0.65" />
                </svg>
              </div>
            </aside>

            {/* Right Main Area (10 cols) */}
            <div className="lg:col-span-10 space-y-5">
              {/* Row 1: Hero + 3 Mini Stats + Theme-Adaptive Full TOEIC Banner */}
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-stretch">
                <div className="lg:col-span-7 flex flex-col justify-between gap-4">
                  <div className="space-y-1.5">
                    <h2 className="text-2xl sm:text-[28px] font-extrabold tracking-tight">
                      {t("Master TOEIC with AI", "Luyện thi TOEIC hiệu quả cùng AI")}
                    </h2>
                    <p className="text-[13.5px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                      {t(
                        "Complete Listening & Reading roadmap (Parts 1–7) following authentic exam format with detailed explanations.",
                        "Lộ trình luyện tập đầy đủ Listening & Reading (Part 1–7), bám sát cấu trúc đề thi thật, có giải thích chi tiết và gợi ý cải thiện.",
                      )}
                    </p>
                  </div>

                  {/* 3 Mini Stat Pills */}
                  <div className="grid grid-cols-3 gap-3">
                    <div className="luma-card px-3.5 py-3 flex items-center gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                        <Target className="h-5 w-5" />
                      </span>
                      <div className="min-w-0">
                        <div className="text-[15px] font-extrabold truncate">{totalDone} / {allItems.length}</div>
                        <div className="text-[11px] truncate" style={{ color: "var(--text-muted)" }}>{t("Completed", "Đã hoàn thành")}</div>
                      </div>
                    </div>

                    <div className="luma-card px-3.5 py-3 flex items-center gap-3">
                      <span
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                        style={{ backgroundColor: "var(--brand-primary-soft)", color: "var(--brand-primary-text)" }}
                      >
                        <BarChart3 className="h-5 w-5" />
                      </span>
                      <div className="min-w-0">
                        <div className="text-[15px] font-extrabold">{overallPct}%</div>
                        <div className="text-[11px] truncate" style={{ color: "var(--text-muted)" }}>{t("Progress", "Tiến độ tổng quan")}</div>
                      </div>
                    </div>

                    <div className="luma-card px-3.5 py-3 flex items-center gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400">
                        <Trophy className="h-5 w-5" />
                      </span>
                      <div className="min-w-0">
                        <div className="text-[15px] font-extrabold">{estimatedToeic}</div>
                        <div className="text-[11px] truncate" style={{ color: "var(--text-muted)" }}>{t("Est. Score", "Điểm dự kiến")}</div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Theme-Adaptive Full TOEIC Gradient Banner */}
                <div className="lg:col-span-5">
                  <div
                    className="relative h-full overflow-hidden rounded-3xl p-5 sm:p-6 text-white shadow-lg flex items-center justify-between gap-4"
                    style={{
                      background: "linear-gradient(135deg, var(--brand-primary-action) 0%, var(--brand-primary) 100%)",
                    }}
                  >
                    {/* Soft ambient light circles */}
                    <div className="pointer-events-none absolute -right-8 -top-10 h-36 w-36 rounded-full bg-white/15 blur-2xl" />
                    <div className="pointer-events-none absolute -bottom-10 left-10 h-28 w-28 rounded-full bg-white/10 blur-xl" />

                    <div className="relative z-10 space-y-3.5">
                      <div className="space-y-1">
                        <div className="text-[21px] font-extrabold tracking-tight leading-tight">
                          {t("Full TOEIC Mock Exam", "Thi thử Full TOEIC")}
                        </div>
                        <div className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-white/90">
                          <Clock className="h-3.5 w-3.5" />
                          <span>{t("200 questions · 2 hours", "200 câu · 2 giờ")}</span>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={!bank}
                        onClick={() => {
                          if (!bank) return;
                          stopSpeech();
                          setMiniTestMode(true);
                        }}
                        className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-white px-4.5 py-2 text-[12.5px] font-extrabold shadow-md transition hover:scale-[1.02] hover:shadow-lg active:scale-[0.98] disabled:opacity-70"
                        style={{ color: "var(--brand-primary-action)" }}
                      >
                        <span>
                          {!bank
                            ? t("Loading exam...", "Đang tải đề...")
                            : t("Start Mock Exam", "Bắt đầu thi thử")}
                        </span>
                        {bank && <ArrowRight className="h-3.5 w-3.5" />}
                      </button>
                    </div>

                    {/* Sleek 3D-Shaded Exam Sheet + Headphones Illustration */}
                    <svg viewBox="0 0 124 104" className="relative z-10 h-26 w-32 shrink-0 drop-shadow-md" fill="none" aria-hidden="true">
                      <g transform="rotate(7 74 52)">
                        <rect x="44" y="10" width="66" height="82" rx="12" fill="#FFFFFF" fillOpacity="0.96" />
                        <text x="58" y="30" fill="#0F172A" fontSize="11.5" fontWeight="800" fontFamily="sans-serif">TOEIC</text>
                        <rect x="52" y="40" width="9" height="9" rx="3" fill="#10B981" />
                        <path d="M54.5 44.5L56 46L59 43" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                        <rect x="66" y="43" width="32" height="3.5" rx="1.7" fill="#CBD5E1" />
                        <rect x="52" y="54" width="9" height="9" rx="3" fill="#10B981" />
                        <path d="M54.5 58.5L56 60L59 57" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                        <rect x="66" y="57" width="26" height="3.5" rx="1.7" fill="#CBD5E1" />
                        <rect x="52" y="68" width="9" height="9" rx="3" fill="#10B981" />
                        <path d="M54.5 72.5L56 74L59 71" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                        <rect x="66" y="71" width="22" height="3.5" rx="1.7" fill="#CBD5E1" />
                      </g>
                      {/* Glossy 3D Headphones */}
                      <path d="M16 68V56C16 42.7 26.7 32 40 32C53.3 32 64 42.7 64 56V68" stroke="#0F172A" strokeWidth="6.5" strokeLinecap="round" />
                      <path d="M16 68V56C16 42.7 26.7 32 40 32C53.3 32 64 42.7 64 56V68" stroke="#FFFFFF" strokeOpacity="0.28" strokeWidth="2" strokeLinecap="round" />
                      <rect x="8" y="58" width="14" height="26" rx="7" fill="#34D399" stroke="#0F172A" strokeWidth="2.5" />
                      <rect x="11.5" y="63" width="4" height="14" rx="2" fill="#FFFFFF" fillOpacity="0.55" />
                      <rect x="58" y="58" width="14" height="26" rx="7" fill="#34D399" stroke="#0F172A" strokeWidth="2.5" />
                      <rect x="61.5" y="63" width="4" height="14" rx="2" fill="#FFFFFF" fillOpacity="0.55" />
                    </svg>
                  </div>
                </div>
              </div>

              {/* Row 2: Listening (Part 1 – Part 4) Own Glass Panel */}
              <div className="luma-card p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <Headphones className="h-5 w-5" style={{ color: "var(--brand-primary)" }} />
                    <h3 className="text-[16px] font-extrabold">Listening (Part 1 – Part 4)</h3>
                    <span
                      className="rounded-full px-2.5 py-0.5 text-[11px] font-bold"
                      style={{ backgroundColor: "var(--brand-primary-soft)", color: "var(--brand-primary-text)" }}
                    >
                      {listeningTotal} {t("items", "bài")}
                    </span>
                  </div>
                  <span className="text-[12px]" style={{ color: "var(--text-muted)" }}>
                    {t("Build listening comprehension and key detail recognition.", "Luyện kỹ năng nghe hiểu và nắm bắt thông tin chính.")}
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
                  {partTabs.filter((tab) => tab.id <= 4).map((tab) => {
                    const items = partItemsMap[tab.id];
                    const done = items.filter((it) => Boolean(completedIds[it.id])).length;
                    const pct = items.length > 0 ? Math.round((done / items.length) * 100) : 0;
                    const desc = partDescMap[tab.id];
                    return (
                      <div
                        key={tab.id}
                        onClick={() => handleSelectPart(tab.id)}
                        className="group cursor-pointer rounded-2xl border bg-white/85 dark:bg-slate-900/50 p-4 flex flex-col justify-between gap-4 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
                        style={{ borderColor: "var(--border-subtle)" }}
                      >
                        <div className="flex items-start justify-between gap-2.5">
                          <div className="space-y-1">
                            <span
                              className="inline-block rounded-md px-2 py-0.5 text-[10.5px] font-extrabold"
                              style={{ backgroundColor: "var(--brand-primary-soft)", color: "var(--brand-primary-text)" }}
                            >
                              {tab.title}
                            </span>
                            <div className="text-[15px] font-extrabold tracking-tight">{tab.subtitle}</div>
                            <p className="text-[11.5px] leading-relaxed line-clamp-2" style={{ color: "var(--text-secondary)" }}>
                              {t(desc.en, desc.vi)}
                            </p>
                          </div>
                          {renderPartArt(tab.id)}
                        </div>

                        <div className="space-y-3">
                          <div className="space-y-1.5">
                            <div className="flex justify-between text-[11.5px] font-bold">
                              <span>{done} / {tab.count} {t("items", "bài")}</span>
                              <span style={{ color: "var(--brand-primary-text)" }}>{pct}%</span>
                            </div>
                            <div className="h-1.5 w-full overflow-hidden rounded-full" style={{ backgroundColor: "var(--bg-elevated)" }}>
                              <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, backgroundColor: "var(--brand-primary)" }} />
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleSelectPart(tab.id);
                            }}
                            className="flex w-full items-center justify-between rounded-xl px-3.5 py-2 text-[12.5px] font-bold transition-all group-hover:shadow-sm"
                            style={{
                              backgroundColor: done > 0 ? "var(--brand-primary-action)" : "var(--brand-primary-soft)",
                              color: done > 0 ? "#FFFFFF" : "var(--brand-primary-text)",
                            }}
                          >
                            <span className="inline-flex items-center gap-1.5">
                              <Play className="h-3.5 w-3.5 fill-current" />
                              <span>{done > 0 ? t("Continue", "Tiếp tục") : t("Practice", "Luyện tập")}</span>
                            </span>
                            <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Row 3: Reading (Part 5 – Part 7) Own Glass Panel */}
              <div className="luma-card p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <BookOpen className="h-5 w-5" style={{ color: "var(--brand-primary)" }} />
                    <h3 className="text-[16px] font-extrabold">Reading (Part 5 – Part 7)</h3>
                    <span
                      className="rounded-full px-2.5 py-0.5 text-[11px] font-bold"
                      style={{ backgroundColor: "var(--brand-primary-soft)", color: "var(--brand-primary-text)" }}
                    >
                      {readingTotal} {t("items", "bài")}
                    </span>
                  </div>
                  <span className="text-[12px]" style={{ color: "var(--text-muted)" }}>
                    {t("Master grammar, vocabulary in context, and reading passages.", "Rèn luyện kỹ năng đọc hiểu, ngữ pháp và từ vựng trong ngữ cảnh.")}
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
                  {partTabs.filter((tab) => tab.id >= 5).map((tab) => {
                    const items = partItemsMap[tab.id];
                    const done = items.filter((it) => Boolean(completedIds[it.id])).length;
                    const pct = items.length > 0 ? Math.round((done / items.length) * 100) : 0;
                    const desc = partDescMap[tab.id];
                    return (
                      <div
                        key={tab.id}
                        onClick={() => handleSelectPart(tab.id)}
                        className="group cursor-pointer rounded-2xl border bg-white/85 dark:bg-slate-900/50 p-4 flex flex-col justify-between gap-4 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
                        style={{ borderColor: "var(--border-subtle)" }}
                      >
                        <div className="flex items-start justify-between gap-2.5">
                          <div className="space-y-1">
                            <span
                              className="inline-block rounded-md px-2 py-0.5 text-[10.5px] font-extrabold"
                              style={{ backgroundColor: "var(--brand-primary-soft)", color: "var(--brand-primary-text)" }}
                            >
                              {tab.title}
                            </span>
                            <div className="text-[15px] font-extrabold tracking-tight">{tab.subtitle}</div>
                            <p className="text-[11.5px] leading-relaxed line-clamp-2" style={{ color: "var(--text-secondary)" }}>
                              {t(desc.en, desc.vi)}
                            </p>
                          </div>
                          {renderPartArt(tab.id)}
                        </div>

                        <div className="space-y-3">
                          <div className="space-y-1.5">
                            <div className="flex justify-between text-[11.5px] font-bold">
                              <span>{done} / {tab.count} {t("items", "bài")}</span>
                              <span style={{ color: "var(--brand-primary-text)" }}>{pct}%</span>
                            </div>
                            <div className="h-1.5 w-full overflow-hidden rounded-full" style={{ backgroundColor: "var(--bg-elevated)" }}>
                              <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, backgroundColor: "var(--brand-primary)" }} />
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleSelectPart(tab.id);
                            }}
                            className="flex w-full items-center justify-between rounded-xl px-3.5 py-2 text-[12.5px] font-bold transition-all group-hover:shadow-sm"
                            style={{
                              backgroundColor: done > 0 ? "var(--brand-primary-action)" : "var(--brand-primary-soft)",
                              color: done > 0 ? "#FFFFFF" : "var(--brand-primary-text)",
                            }}
                          >
                            <span className="inline-flex items-center gap-1.5">
                              <Play className="h-3.5 w-3.5 fill-current" />
                              <span>{done > 0 ? t("Continue", "Tiếp tục") : t("Practice", "Luyện tập")}</span>
                            </span>
                            <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Main Exercise Area (only shown after picking a Part) */}
      {inPractice && (loading ? (
        <div className="flex min-h-[300px] items-center justify-center rounded-3xl border border-stone-200/80 bg-white/90 dark:border-[var(--border-subtle)] dark:bg-[var(--bg-surface)]">
          <div className="flex items-center gap-3 text-sm font-medium text-stone-500">
            <Loader2 className="h-5 w-5 animate-spin text-[var(--brand-primary-action)]" />
            {t("Loading TOEIC Listening bank...", "Đang tải ngân hàng đề nghe TOEIC...")}
          </div>
        </div>
      ) : !currentItem ? (
        <div className="rounded-3xl border border-stone-200/80 bg-white p-8 text-center text-sm text-stone-500 dark:border-[var(--border-subtle)] dark:bg-[var(--bg-surface)]">
          {t("No exercises found for this part.", "Chưa có bài tập cho phần này.")}
        </div>
      ) : (
        <div className="space-y-4 px-3 pt-2.5 lg:px-0 lg:pt-0">
          {/* Compact Focus Top Bar + Collapsible Question List */}
          {(() => {
            const doneCount = currentList.filter((item) => Boolean(completedIds[item.id])).length;
            const todoCount = currentList.length - doneCount;
            const partPct = currentList.length > 0 ? Math.round((doneCount / currentList.length) * 100) : 0;
            const visibleEntries = currentList
              .map((item, idx) => ({ item, idx, isDone: Boolean(completedIds[item.id]) }))
              .filter((e) =>
                itemFilter === "todo" ? !e.isDone : itemFilter === "done" ? e.isDone : true,
              );

            return (
              <div className="space-y-2.5">
                <div className="rounded-2xl border border-stone-200/80 bg-white/90 px-3 py-2.5 shadow-sm dark:border-[var(--border-subtle)] dark:bg-[var(--bg-surface)] space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <button
                        type="button"
                        onClick={() => {
                          stopSpeech();
                          setInPractice(false);
                        }}
                        className="inline-flex h-8 items-center gap-1 rounded-xl border border-stone-200 bg-stone-50 px-2.5 text-xs font-semibold text-stone-700 hover:bg-stone-100 dark:border-[var(--border-subtle)] dark:bg-[var(--bg-elevated)] dark:text-zinc-200 shrink-0"
                      >
                        <ChevronLeft className="h-3.5 w-3.5" />
                        <span>Part {part}</span>
                      </button>
                      <span className="text-xs sm:text-sm font-bold text-stone-800 dark:text-zinc-100 truncate">
                        {t("Q", "Bài")} {currentIndex + 1}/{currentList.length}
                      </span>
                      <span className="hidden sm:inline-block text-xs font-semibold text-stone-500 dark:text-zinc-400">
                        · {doneCount}/{currentList.length} ({partPct}%)
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => goToIndex(currentIndex - 1)}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-stone-200 bg-white text-stone-700 hover:bg-stone-50 dark:border-[var(--border-subtle)] dark:bg-[var(--bg-elevated)] dark:text-zinc-200"
                        title={t("Previous", "Câu trước")}
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => goToIndex(currentIndex + 1)}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-stone-200 bg-white text-stone-700 hover:bg-stone-50 dark:border-[var(--border-subtle)] dark:bg-[var(--bg-elevated)] dark:text-zinc-200"
                        title={t("Next", "Câu tiếp")}
                      >
                        <ChevronRight className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowQuestionList((v) => !v)}
                        className={`inline-flex h-8 items-center gap-1 rounded-xl border px-2.5 text-xs font-semibold transition ${
                          showQuestionList
                            ? "border-[var(--brand-primary)] bg-[var(--brand-primary)]/15 text-[var(--brand-primary-action)] dark:text-[var(--brand-primary-text)]"
                            : "border-stone-200 bg-stone-50 text-stone-700 dark:border-[var(--border-subtle)] dark:bg-[var(--bg-elevated)] dark:text-zinc-200"
                        }`}
                      >
                        <span>{showQuestionList ? t("Hide list", "Thu gọn") : t("List / AI", "Danh sách")}</span>
                      </button>
                    </div>
                  </div>

                  {showQuestionList && (
                  <div className="space-y-3 pt-1 border-t border-stone-200/70 dark:border-[var(--border-subtle)]">
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="text"
                        value={topicInput}
                        onChange={(e) => setTopicInput(e.target.value)}
                        placeholder={t(
                          "Optional topic (e.g. Airport, Office)",
                          "Chủ đề tuỳ chọn (vd: Sân bay, Văn phòng)",
                        )}
                        className="h-8 w-48 rounded-xl border border-stone-200 bg-stone-50 px-3 text-xs text-stone-800 outline-none focus:border-[var(--brand-primary)] dark:border-[var(--border-subtle)] dark:bg-[var(--bg-elevated)] dark:text-zinc-100"
                      />
                      <button
                        type="button"
                        disabled={generating}
                        onClick={() => void handleGenerateNew()}
                        className="inline-flex h-8 items-center gap-1.5 rounded-xl bg-[#A6A1D9]/25 px-3 text-xs font-semibold text-indigo-900 transition hover:bg-[#A6A1D9]/40 disabled:opacity-60 dark:text-indigo-200"
                      >
                        {generating ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Sparkles className="h-3.5 w-3.5" />
                        )}
                        {generating
                          ? t("Generating 10...", "Đang tạo 10 bài...")
                          : t("Generate 10 New (AI)", "Tạo 10 bài mới (AI)")}
                      </button>
                    </div>

                  {/* Thin Progress Bar */}
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-stone-100 dark:bg-[var(--bg-elevated)]">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${partPct}%`,
                        backgroundColor: "var(--brand-primary-action)",
                      }}
                    />
                  </div>

                  {/* Filter Tabs + Scrollable Compact Question Grid */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                    <div className="flex items-center gap-1">
                      {(
                        [
                          { id: "todo", label: `${t("To Do", "Chưa làm")} (${todoCount})` },
                          { id: "done", label: `${t("Done", "Đã làm")} (${doneCount})` },
                          { id: "all", label: `${t("All", "Tất cả")} (${currentList.length})` },
                        ] as const
                      ).map((tab) => (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setItemFilter(tab.id)}
                          className={`rounded-lg px-2.5 py-1 text-[11.5px] font-semibold transition ${
                            itemFilter === tab.id
                              ? "bg-[var(--brand-primary-soft)] text-[var(--brand-primary-text)]"
                              : "text-stone-500 hover:bg-stone-100 dark:text-zinc-400 dark:hover:bg-[var(--bg-elevated)]"
                          }`}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>

                    {todoCount === 0 && currentList.length > 0 && (
                      <span className="text-[11.5px] font-semibold text-emerald-600 dark:text-emerald-400">
                        🎉 {t("All completed! Generate 5 more or review done items.", "Đã làm hết Part này! Bấm Tạo 5 bài mới hoặc chọn Đã làm để ôn lại.")}
                      </span>
                    )}
                  </div>

                  {visibleEntries.length > 0 && (
                    <div className="flex max-h-20 flex-wrap items-center gap-1.5 overflow-y-auto pr-1">
                      {visibleEntries.map(({ item, idx, isDone }) => {
                        const isActive = idx === currentIndex;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => goToIndex(idx)}
                            className={`inline-flex h-7 min-w-[28px] items-center justify-center rounded-lg px-1.5 text-xs font-bold transition ${
                              isActive
                                ? "bg-[var(--brand-primary-action)] text-white shadow-sm"
                                : isDone
                                  ? "bg-emerald-100 text-emerald-800 hover:bg-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300"
                                  : "bg-stone-100 text-stone-600 hover:bg-stone-200 dark:bg-[var(--bg-elevated)] dark:text-zinc-300"
                            }`}
                          >
                            {idx + 1}
                          </button>
                        );
                      })}
                    </div>
                  )}
                  </div>
                  )}
                </div>
              </div>
            );
          })()}

          {/* PART 1: PHOTOGRAPHS + 4-SENTENCE DICTATION */}
          {currentItem.part === 1 && (
            <div className="grid gap-6 lg:grid-cols-12">
              <div className="space-y-4 lg:col-span-6">
                <div className="overflow-hidden rounded-3xl border border-stone-200/80 bg-white shadow-sm dark:border-[var(--border-subtle)] dark:bg-[var(--bg-surface)]">
                  <div className="relative aspect-video w-full bg-stone-100 dark:bg-[var(--bg-elevated)]">
                    <img
                      src={currentItem.imageUrl}
                      alt={`TOEIC Part 1 Scene ${currentIndex + 1}`}
                      className="h-full w-full object-cover"
                    />
                    <span className="absolute right-3 top-3 rounded-full bg-black/65 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-sm">
                      {formatVoiceLabel(currentItem.voice)} Voice
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-3 p-4">
                    <button
                      type="button"
                      onClick={() => handlePlayPart1Full(currentItem)}
                      className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl bg-[var(--brand-primary-action)] px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[var(--brand-primary-hover)]"
                    >
                      {isPlaying ? (
                        <>
                          <Pause className="h-4 w-4" />
                          {t("Stop Audio", "Dừng phát")}
                        </>
                      ) : (
                        <>
                          <Play className="h-4 w-4" />
                          {t("Play Full (A → D)", "Nghe cả 4 câu (A → D)")}
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={resetCurrentAttempt}
                      className="inline-flex items-center gap-1.5 rounded-2xl border border-stone-200 px-3.5 py-3 text-xs font-semibold text-stone-600 hover:bg-stone-50 dark:border-[var(--border-subtle)] dark:text-zinc-300 dark:hover:bg-[var(--bg-elevated)]"
                    >
                      <RotateCcw className="h-4 w-4" />
                      {t("Reset", "Làm lại")}
                    </button>
                  </div>
                </div>

                {/* Quick Choice A/B/C/D */}
                <div className="rounded-3xl border border-stone-200/80 bg-white p-5 shadow-sm dark:border-[var(--border-subtle)] dark:bg-[var(--bg-surface)]">
                  <div className="text-sm font-bold text-stone-900 dark:text-zinc-100">
                    {t(
                      "1. Select the best description (A–D)",
                      "1. Chọn câu mô tả đúng nhất bức ảnh (A–D)",
                    )}
                  </div>
                  <div className="mt-3 grid grid-cols-4 gap-2.5">
                    {OPTION_LETTERS.map((letter, idx) => {
                      const selected = p1Choice === idx;
                      const isCorrect = currentItem.correctIndex === idx;
                      let style =
                        "border-stone-200 bg-stone-50 text-stone-800 hover:border-[var(--brand-primary)] dark:border-[var(--border-subtle)] dark:bg-[var(--bg-elevated)] dark:text-zinc-200";
                      if (p1Checked) {
                        if (isCorrect) {
                          style =
                            "border-emerald-500 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300";
                        } else if (selected) {
                          style =
                            "border-rose-500 bg-rose-50 text-rose-800 dark:bg-rose-950/40 dark:text-rose-300";
                        }
                      } else if (selected) {
                        style =
                          "border-[var(--brand-primary-action)] bg-[var(--brand-primary)]/15 text-[var(--brand-primary-hover)] ring-2 ring-[var(--brand-primary)]/30 dark:text-[var(--brand-primary-text)]";
                      }

                      return (
                        <button
                          key={letter}
                          type="button"
                          onClick={() => !p1Checked && setP1Choice(idx)}
                          className={`flex items-center justify-center gap-1.5 rounded-2xl border py-3 text-sm font-bold transition ${style}`}
                        >
                          ({letter})
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* 4-Sentence Dictation Panel */}
              <div className="space-y-4 lg:col-span-6">
                <div className="rounded-3xl border border-stone-200/80 bg-white p-5 shadow-sm dark:border-[var(--border-subtle)] dark:bg-[var(--bg-surface)]">
                  <div>
                    <h3 className="text-sm font-bold text-stone-900 dark:text-zinc-100">
                      {t(
                        "2. Dictation: Type all 4 spoken statements",
                        "2. Nghe & viết lại cả 4 câu (Chép chính tả)",
                      )}
                    </h3>
                    <p className="text-xs text-stone-500 dark:text-zinc-400">
                      {t(
                        "Click the speaker to replay one statement, or the eye icon to peek at that line.",
                        "Bấm loa để nghe lại từng câu, hoặc bấm biểu tượng mắt để xem riêng lời thoại câu đó.",
                      )}
                    </p>
                  </div>

                  <div className="mt-4 space-y-3">
                    {currentItem.statements.map((stmt, idx) => {
                      const letter = OPTION_LETTERS[idx];
                      const accuracy = p1Checked
                        ? computeWordAccuracy(stmt, p1Dictation[idx])
                        : null;
                      const isActiveAudio = activeStep === idx;
                      const isRevealed = p1Revealed[idx];

                      return (
                        <div
                          key={letter}
                          className={`rounded-2xl border p-3 transition ${
                            isActiveAudio
                              ? "border-[var(--brand-primary)] bg-[var(--brand-primary)]/10"
                              : "border-stone-200/80 bg-stone-50/70 dark:border-[var(--border-subtle)] dark:bg-[var(--bg-canvas)]"
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                handlePlaySingle(stmt, currentItem.voice)
                              }
                              className="inline-flex h-8 shrink-0 items-center gap-1 rounded-xl bg-white px-2.5 text-xs font-bold text-[var(--brand-primary-action)] shadow-sm ring-1 ring-stone-200 hover:bg-stone-50 dark:bg-[var(--bg-elevated)] dark:text-[var(--brand-primary-text)] dark:ring-zinc-700"
                            >
                              <Volume2 className="h-3.5 w-3.5" />({letter})
                            </button>
                            <input
                              type="text"
                              value={p1Dictation[idx]}
                              disabled={p1Checked}
                              onChange={(e) => {
                                const next: [string, string, string, string] = [
                                  ...p1Dictation,
                                ];
                                next[idx] = e.target.value;
                                setP1Dictation(next);
                              }}
                              placeholder={t(
                                `Type statement (${letter})...`,
                                `Nhập câu (${letter}) bạn nghe được...`,
                              )}
                              className="h-9 w-full rounded-xl border border-stone-200 bg-white px-3 text-sm text-stone-900 outline-none focus:border-[var(--brand-primary)] disabled:opacity-80 dark:border-[var(--border-subtle)] dark:bg-[var(--bg-surface)] dark:text-zinc-100"
                            />
                            {!p1Checked && (
                              <button
                                type="button"
                                onClick={() => {
                                  const next: [boolean, boolean, boolean, boolean] = [
                                    ...p1Revealed,
                                  ];
                                  next[idx] = !next[idx];
                                  setP1Revealed(next);
                                }}
                                title={
                                  isRevealed
                                    ? t(`Hide (${letter})`, `Ẩn lời thoại (${letter})`)
                                    : t(`Show (${letter})`, `Hiện lời thoại (${letter})`)
                                }
                                aria-label={
                                  isRevealed
                                    ? t(`Hide (${letter})`, `Ẩn lời thoại (${letter})`)
                                    : t(`Show (${letter})`, `Hiện lời thoại (${letter})`)
                                }
                                className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition ${
                                  isRevealed
                                    ? "border-[var(--brand-primary)] bg-[var(--brand-primary)]/15 text-[var(--brand-primary-action)] dark:text-[var(--brand-primary-text)]"
                                    : "border-stone-200 bg-white text-stone-500 hover:bg-stone-100 dark:border-[var(--border-subtle)] dark:bg-[var(--bg-elevated)] dark:text-zinc-400"
                                }`}
                              >
                                {isRevealed ? (
                                  <EyeOff className="h-4 w-4" />
                                ) : (
                                  <Eye className="h-4 w-4" />
                                )}
                              </button>
                            )}
                          </div>

                          {!p1Checked && isRevealed && (
                            <div className="mt-2 pl-1 text-xs font-medium text-stone-600 dark:text-zinc-300">
                              <span className="text-stone-400 dark:text-zinc-500">
                                {t("Transcript", "Lời thoại")}:{" "}
                              </span>
                              {stmt}
                            </div>
                          )}

                          {p1Checked && (
                            <div className="mt-2.5 space-y-1 pl-1 text-xs">
                              <div className="flex items-center justify-between">
                                <span
                                  className={`font-semibold ${
                                    idx === currentItem.correctIndex
                                      ? "text-emerald-700 dark:text-emerald-400"
                                      : "text-stone-600 dark:text-zinc-300"
                                  }`}
                                >
                                  {idx === currentItem.correctIndex
                                    ? `✓ ${t("Correct answer", "Đáp án đúng")}: `
                                    : `${t("Transcript", "Lời thoại")}: `}
                                  {stmt}
                                </span>
                                {p1Dictation[idx].trim() !== "" && (
                                  <span
                                    className={`ml-2 shrink-0 rounded-full px-2 py-0.5 font-semibold ${
                                      (accuracy ?? 0) >= 80
                                        ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300"
                                        : "bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300"
                                    }`}
                                  >
                                    {accuracy}%
                                  </span>
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {!p1Checked ? (
                    <button
                      type="button"
                      onClick={() => checkPart1(currentItem)}
                      className="mt-4 w-full rounded-2xl bg-[var(--brand-primary-action)] py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[var(--brand-primary-hover)]"
                    >
                      {t("Check Answer & Transcript", "Kiểm tra đáp án & Lời thoại")}
                    </button>
                  ) : (
                    <div className="mt-4 rounded-2xl border border-[var(--brand-primary)]/40 bg-[var(--brand-primary)]/10 p-4 text-sm text-stone-800 dark:text-zinc-200">
                      <div className="flex items-center gap-2 font-bold text-[var(--brand-primary-hover)] dark:text-[var(--brand-primary-text)]">
                        {p1Choice === currentItem.correctIndex ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                        ) : (
                          <XCircle className="h-4 w-4 text-rose-500" />
                        )}
                        {t("Answer", "Đáp án")}: ({OPTION_LETTERS[currentItem.correctIndex]})
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-stone-600 dark:text-zinc-300">
                        {currentItem.explanationVi}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* PART 2: QUESTION - RESPONSE */}
          {currentItem.part === 2 && (
            <div className="rounded-3xl border border-stone-200/80 bg-white p-6 shadow-sm dark:border-[var(--border-subtle)] dark:bg-[var(--bg-surface)]">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-[#A6A1D9]/25 px-3 py-1 text-xs font-bold text-indigo-900 dark:text-indigo-200">
                    {formatVoiceLabel(currentItem.questionVoice)} Q ·{" "}
                    {formatVoiceLabel(currentItem.responseVoice)} A
                  </span>
                  {p2Checked && (
                    <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800 dark:bg-amber-950/50 dark:text-amber-300">
                      {currentItem.questionType}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handlePlayPart2Full(currentItem)}
                    className="inline-flex items-center gap-2 rounded-2xl bg-[var(--brand-primary-action)] px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[var(--brand-primary-hover)]"
                  >
                    {isPlaying ? (
                      <>
                        <Pause className="h-4 w-4" />
                        {t("Stop", "Dừng")}
                      </>
                    ) : (
                      <>
                        <Play className="h-4 w-4" />
                        {t("Play Question + A/B/C", "Nghe Câu hỏi + A/B/C")}
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={resetCurrentAttempt}
                    className="inline-flex items-center gap-1.5 rounded-2xl border border-stone-200 px-3 py-2.5 text-xs font-semibold text-stone-600 hover:bg-stone-50 dark:border-[var(--border-subtle)] dark:text-zinc-300"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    {t("Reset", "Làm lại")}
                  </button>
                </div>
              </div>

              {/* Optional Question Dictation */}
              <div className="mt-5 rounded-2xl border border-stone-200/80 bg-stone-50/70 p-4 dark:border-[var(--border-subtle)] dark:bg-[var(--bg-canvas)]">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-stone-700 dark:text-zinc-300">
                    {t(
                      "Question (Listen & type optional)",
                      "Câu hỏi (Nghe lại & chép chính tả nếu muốn)",
                    )}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      handlePlaySingle(
                        currentItem.questionText,
                        currentItem.questionVoice,
                      )
                    }
                    className="inline-flex items-center gap-1 rounded-xl bg-white px-2.5 py-1 text-xs font-semibold text-[var(--brand-primary-action)] ring-1 ring-stone-200 dark:bg-[var(--bg-elevated)] dark:text-[var(--brand-primary-text)] dark:ring-zinc-700"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    {t("Replay Q", "Nghe câu hỏi")}
                  </button>
                </div>
                <div className="mt-2 flex items-center gap-2">
                  <input
                    type="text"
                    value={p2DictationQ}
                    disabled={p2Checked}
                    onChange={(e) => setP2DictationQ(e.target.value)}
                    placeholder={t(
                      "Type the question you heard...",
                      "Gõ lại câu hỏi bạn nghe được...",
                    )}
                    className="h-9 w-full rounded-xl border border-stone-200 bg-white px-3 text-sm text-stone-900 outline-none focus:border-[var(--brand-primary)] dark:border-[var(--border-subtle)] dark:bg-[var(--bg-surface)] dark:text-zinc-100"
                  />
                  {!p2Checked && (
                    <button
                      type="button"
                      onClick={() => setP2RevealedQ((v) => !v)}
                      title={
                        p2RevealedQ
                          ? t("Hide question script", "Ẩn lời thoại câu hỏi")
                          : t("Show question script", "Hiện lời thoại câu hỏi")
                      }
                      aria-label={
                        p2RevealedQ
                          ? t("Hide question script", "Ẩn lời thoại câu hỏi")
                          : t("Show question script", "Hiện lời thoại câu hỏi")
                      }
                      className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition ${
                        p2RevealedQ
                          ? "border-[var(--brand-primary)] bg-[var(--brand-primary)]/15 text-[var(--brand-primary-action)] dark:text-[var(--brand-primary-text)]"
                          : "border-stone-200 bg-white text-stone-500 hover:bg-stone-100 dark:border-[var(--border-subtle)] dark:bg-[var(--bg-elevated)] dark:text-zinc-400"
                      }`}
                    >
                      {p2RevealedQ ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  )}
                </div>
                {!p2Checked && p2RevealedQ && (
                  <p className="mt-2 text-xs font-medium text-stone-600 dark:text-zinc-300">
                    Q: {currentItem.questionText}
                  </p>
                )}
                {p2Checked && (
                  <p className="mt-2 text-xs font-semibold text-[var(--brand-primary-hover)] dark:text-[var(--brand-primary-text)]">
                    Q: {currentItem.questionText}
                  </p>
                )}
              </div>

              {/* 3 Response Choices */}
              <div className="mt-4 space-y-2.5">
                {currentItem.responses.map((resp, idx) => {
                  const letter = OPTION_LETTERS[idx];
                  const selected = p2Choice === idx;
                  const isCorrect = currentItem.correctIndex === idx;
                  let borderClass =
                    "border-stone-200 bg-white dark:border-[var(--border-subtle)] dark:bg-[var(--bg-surface)]";
                  if (p2Checked) {
                    if (isCorrect) {
                      borderClass =
                        "border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/30";
                    } else if (selected) {
                      borderClass =
                        "border-rose-500 bg-rose-50/70 dark:bg-rose-950/30";
                    }
                  } else if (selected) {
                    borderClass =
                      "border-[var(--brand-primary-action)] bg-[var(--brand-primary)]/10 ring-2 ring-[var(--brand-primary)]/25";
                  }

                  return (
                    <div
                      key={letter}
                      className={`rounded-2xl border p-3.5 transition ${borderClass}`}
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => !p2Checked && setP2Choice(idx)}
                              className={`inline-flex h-8 shrink-0 px-3 items-center justify-center rounded-xl text-xs font-bold transition ${
                                selected
                                  ? "bg-[var(--brand-primary-action)] text-white"
                                  : "bg-stone-100 text-stone-700 hover:bg-stone-200 dark:bg-[var(--bg-elevated)] dark:text-zinc-200"
                              }`}
                            >
                              ({letter})
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                handlePlaySingle(resp, currentItem.responseVoice)
                              }
                              className="inline-flex h-8 shrink-0 items-center gap-1 rounded-xl border border-stone-200 px-2.5 text-xs font-semibold text-stone-600 hover:bg-stone-50 dark:border-[var(--border-subtle)] dark:text-zinc-300"
                              title={t(`Replay (${letter})`, `Nghe lại (${letter})`)}
                            >
                              <Volume2 className="h-3.5 w-3.5" />
                              <span>{t("Listen", "Nghe")}</span>
                            </button>
                          </div>

                          {!p2Checked && (
                            <button
                              type="button"
                              onClick={() => {
                                const next: [boolean, boolean, boolean] = [...p2RevealedR];
                                next[idx] = !next[idx];
                                setP2RevealedR(next);
                              }}
                              title={
                                p2RevealedR[idx]
                                  ? t(`Hide (${letter})`, `Ẩn lời thoại (${letter})`)
                                  : t(`Show (${letter})`, `Hiện lời thoại (${letter})`)
                              }
                              aria-label={
                                p2RevealedR[idx]
                                  ? t(`Hide (${letter})`, `Ẩn lời thoại (${letter})`)
                                  : t(`Show (${letter})`, `Hiện lời thoại (${letter})`)
                              }
                              className={`inline-flex h-8 shrink-0 items-center gap-1 rounded-xl border px-2.5 text-xs font-semibold transition ${
                                p2RevealedR[idx]
                                  ? "border-[var(--brand-primary)] bg-[var(--brand-primary)]/15 text-[var(--brand-primary-action)] dark:text-[var(--brand-primary-text)]"
                                  : "border-stone-200 bg-white text-stone-500 hover:bg-stone-100 dark:border-[var(--border-subtle)] dark:bg-[var(--bg-elevated)] dark:text-zinc-400"
                              }`}
                            >
                              {p2RevealedR[idx] ? (
                                <EyeOff className="h-3.5 w-3.5" />
                              ) : (
                                <Eye className="h-3.5 w-3.5" />
                              )}
                              <span>
                                {p2RevealedR[idx] ? t("Hide", "Ẩn") : t("Script", "Lời thoại")}
                              </span>
                            </button>
                          )}
                        </div>

                        <input
                          type="text"
                          value={p2DictationR[idx]}
                          disabled={p2Checked}
                          onChange={(e) => {
                            const next: [string, string, string] = [
                              ...p2DictationR,
                            ];
                            next[idx] = e.target.value;
                            setP2DictationR(next);
                          }}
                          placeholder={t(
                            `Type statement (${letter}) you heard...`,
                            `Gõ lại câu (${letter}) bạn nghe được...`,
                          )}
                          className="h-9 w-full rounded-xl border border-stone-200 bg-stone-50/80 px-3 text-sm text-stone-900 outline-none focus:border-[var(--brand-primary)] dark:border-[var(--border-subtle)] dark:bg-[var(--bg-canvas)] dark:text-zinc-100"
                        />
                      </div>

                      {!p2Checked && p2RevealedR[idx] && (
                        <div className="mt-2 pl-1 text-xs font-medium text-stone-600 dark:text-zinc-300">
                          ({letter}) {resp}
                        </div>
                      )}

                      {p2Checked && (
                        <div className="mt-2 pl-1 text-xs font-medium text-stone-700 dark:text-zinc-300">
                          ({letter}) {resp}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {!p2Checked ? (
                <button
                  type="button"
                  onClick={() => checkPart2(currentItem)}
                  className="mt-5 w-full rounded-2xl bg-[var(--brand-primary-action)] py-3 text-sm font-bold text-white shadow-sm hover:bg-[var(--brand-primary-hover)]"
                >
                  {t("Check Answer", "Kiểm tra đáp án")}
                </button>
              ) : (
                <div className="mt-5 rounded-2xl border border-[var(--brand-primary)]/40 bg-[var(--brand-primary)]/10 p-4 text-sm">
                  <div className="flex items-center gap-2 font-bold text-[var(--brand-primary-hover)] dark:text-[var(--brand-primary-text)]">
                    {p2Choice === currentItem.correctIndex ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    ) : (
                      <XCircle className="h-4 w-4 text-rose-500" />
                    )}
                    {t("Correct Response", "Đáp án đúng")}: ({OPTION_LETTERS[currentItem.correctIndex]})
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-stone-600 dark:text-zinc-300">
                    {currentItem.explanationVi}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* PART 3 & PART 4: CONVERSATIONS & TALKS */}
          {(currentItem.part === 3 || currentItem.part === 4) && (
            <div className="grid gap-6 lg:grid-cols-12">
              <div className="space-y-4 lg:col-span-5">
                <div className="rounded-3xl border border-stone-200/80 bg-white p-5 shadow-sm dark:border-[var(--border-subtle)] dark:bg-[var(--bg-surface)]">
                  <div className="inline-flex items-center gap-1.5 rounded-full bg-[#A6A1D9]/25 px-3 py-1 text-xs font-bold text-indigo-900 dark:text-indigo-200">
                    <FileText className="h-3.5 w-3.5" />
                    {currentItem.part === 3
                      ? currentItem.contextLabel
                      : `${currentItem.talkType} (${formatVoiceLabel(currentItem.voice)})`}
                  </div>

                  <p className="mt-3 text-xs leading-relaxed text-stone-500 dark:text-zinc-400">
                    {currentItem.part === 3
                      ? t(
                          "Listen to the conversation between multiple speakers, then answer the 3 questions on the right.",
                          "Nghe đoạn hội thoại nhiều người nói (giọng US/UK/AU/CA), sau đó trả lời 3 câu hỏi bên phải.",
                        )
                      : t(
                          "Listen to the short talk or announcement, then answer the 3 questions on the right.",
                          "Nghe bài nói đơn (thông báo, quảng cáo, hướng dẫn), sau đó trả lời 3 câu hỏi bên phải.",
                        )}
                  </p>

                  <div className="mt-4 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        currentItem.part === 3
                          ? handlePlayPart3Full(currentItem)
                          : handlePlayPart4Full(currentItem)
                      }
                      className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl bg-[var(--brand-primary-action)] px-4 py-3 text-sm font-semibold text-white shadow-sm hover:bg-[var(--brand-primary-hover)]"
                    >
                      {isPlaying ? (
                        <>
                          <Pause className="h-4 w-4" />
                          {t("Stop Audio", "Dừng phát")}
                        </>
                      ) : (
                        <>
                          <Play className="h-4 w-4" />
                          {t("Play Audio", "Nghe toàn bài")}
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => setShowTranscript((prev) => !prev)}
                      className="inline-flex items-center gap-1.5 rounded-2xl border border-stone-200 px-3.5 py-3 text-xs font-semibold text-stone-700 hover:bg-stone-50 dark:border-[var(--border-subtle)] dark:text-zinc-200"
                    >
                      {showTranscript ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                      {t("Transcript", "Lời thoại")}
                    </button>
                  </div>

                  {showTranscript && (
                    <div className="mt-4 max-h-80 space-y-2.5 overflow-y-auto rounded-2xl border border-stone-200/80 bg-stone-50 p-3.5 text-xs dark:border-[var(--border-subtle)] dark:bg-[var(--bg-canvas)]">
                      {currentItem.part === 3 ? (
                        currentItem.lines.map((line, idx) => (
                          <div
                            key={`${line.speaker}-${idx}`}
                            className={`rounded-xl p-2 ${
                              activeStep === idx
                                ? "bg-[var(--brand-primary)]/20 font-medium"
                                : ""
                            }`}
                          >
                            <span className="font-bold text-[var(--brand-primary-action)] dark:text-[var(--brand-primary-text)]">
                              {line.speaker} ({formatVoiceLabel(line.voice)}):{" "}
                            </span>
                            <span className="text-stone-700 dark:text-zinc-300">
                              {line.text}
                            </span>
                          </div>
                        ))
                      ) : (
                        <p className="leading-relaxed text-stone-700 dark:text-zinc-300">
                          {currentItem.transcript}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* 3 Comprehension Questions */}
              <div className="space-y-4 lg:col-span-7">
                <div className="rounded-3xl border border-stone-200/80 bg-white p-5 shadow-sm dark:border-[var(--border-subtle)] dark:bg-[var(--bg-surface)]">
                  <div className="space-y-5">
                    {currentItem.questions.map((q, qIdx) => (
                      <div
                        key={q.question}
                        className="border-b border-stone-100 pb-4 last:border-none last:pb-0 dark:border-[var(--border-subtle)]"
                      >
                        <div className="text-sm font-bold text-stone-900 dark:text-zinc-100">
                          {qIdx + 1}. {q.question}
                        </div>
                        <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
                          {q.options.map((opt, oIdx) => {
                            const selected = multiChoices[qIdx] === oIdx;
                            const isCorrect = q.correctIndex === oIdx;
                            let optStyle =
                              "border-stone-200 bg-stone-50/70 text-stone-700 hover:border-[var(--brand-primary)] dark:border-[var(--border-subtle)] dark:bg-[var(--bg-elevated)] dark:text-zinc-200";
                            if (multiChecked) {
                              if (isCorrect) {
                                optStyle =
                                  "border-emerald-500 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300";
                              } else if (selected) {
                                optStyle =
                                  "border-rose-500 bg-rose-50 text-rose-800 dark:bg-rose-950/40 dark:text-rose-300";
                              }
                            } else if (selected) {
                              optStyle =
                                "border-[var(--brand-primary-action)] bg-[var(--brand-primary)]/15 text-[var(--brand-primary-hover)] ring-1 ring-[var(--brand-primary)] dark:text-[var(--brand-primary-text)]";
                            }

                            return (
                              <button
                                key={opt}
                                type="button"
                                onClick={() =>
                                  !multiChecked &&
                                  setMultiChoices((prev) => ({
                                    ...prev,
                                    [qIdx]: oIdx,
                                  }))
                                }
                                className={`rounded-xl border px-3 py-2.5 text-left text-xs font-medium transition ${optStyle}`}
                              >
                                <span className="mr-1.5 font-bold">
                                  ({OPTION_LETTERS[oIdx]})
                                </span>
                                {opt}
                              </button>
                            );
                          })}
                        </div>
                        {multiChecked && (
                          <p className="mt-2 text-xs text-stone-500 dark:text-zinc-400">
                            {q.explanationVi}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>

                  <div className="mt-5 flex gap-3">
                    {!multiChecked ? (
                      <button
                        type="button"
                        onClick={() => checkPart3Or4(currentItem.questions)}
                        className="flex-1 rounded-2xl bg-[var(--brand-primary-action)] py-3 text-sm font-bold text-white shadow-sm hover:bg-[var(--brand-primary-hover)]"
                      >
                        {t("Check 3 Answers", "Kiểm tra cả 3 câu")}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => goToIndex(currentIndex + 1)}
                        className="flex-1 rounded-2xl bg-[var(--brand-primary-action)] py-3 text-sm font-bold text-white shadow-sm hover:bg-[var(--brand-primary-hover)]"
                      >
                        {t("Next Exercise →", "Bài tiếp theo →")}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={resetCurrentAttempt}
                      className="rounded-2xl border border-stone-200 px-4 py-3 text-xs font-semibold text-stone-600 hover:bg-stone-50 dark:border-[var(--border-subtle)] dark:text-zinc-300"
                    >
                      {t("Reset", "Làm lại")}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* PART 5: INCOMPLETE SENTENCES */}
          {currentItem.part === 5 && (
            <div className="rounded-3xl border border-stone-200/80 bg-white p-6 shadow-sm dark:border-[var(--border-subtle)] dark:bg-[var(--bg-surface)]">
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-full bg-[#A6A1D9]/25 px-3 py-1 text-xs font-bold text-indigo-900 dark:text-indigo-200">
                  Part 5 · {t("Incomplete Sentences", "Hoàn thành câu")}
                </span>
                {p5Checked && (
                  <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800 dark:bg-amber-950/50 dark:text-amber-300">
                    {currentItem.grammarPoint}
                  </span>
                )}
              </div>

              <p className="mt-5 text-lg font-semibold leading-relaxed text-stone-900 dark:text-zinc-100">
                {currentItem.sentence}
              </p>

              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                {currentItem.options.map((opt, idx) => {
                  const selected = p5Choice === idx;
                  const isCorrect = currentItem.correctIndex === idx;
                  let optStyle =
                    "border-stone-200 bg-stone-50/70 text-stone-800 hover:border-[var(--brand-primary)] dark:border-[var(--border-subtle)] dark:bg-[var(--bg-elevated)] dark:text-zinc-200";
                  if (p5Checked) {
                    if (isCorrect) {
                      optStyle =
                        "border-emerald-500 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300";
                    } else if (selected) {
                      optStyle =
                        "border-rose-500 bg-rose-50 text-rose-800 dark:bg-rose-950/40 dark:text-rose-300";
                    }
                  } else if (selected) {
                    optStyle =
                      "border-[var(--brand-primary-action)] bg-[var(--brand-primary)]/15 text-[var(--brand-primary-hover)] ring-2 ring-[var(--brand-primary)]/25 dark:text-[var(--brand-primary-text)]";
                  }

                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => !p5Checked && setP5Choice(idx)}
                      className={`rounded-2xl border px-4 py-3.5 text-left text-sm font-semibold transition ${optStyle}`}
                    >
                      <span className="mr-2 font-bold">
                        ({OPTION_LETTERS[idx]})
                      </span>
                      {opt}
                    </button>
                  );
                })}
              </div>

              {!p5Checked ? (
                <button
                  type="button"
                  onClick={() => checkPart5(currentItem)}
                  className="mt-5 w-full rounded-2xl bg-[var(--brand-primary-action)] py-3 text-sm font-bold text-white shadow-sm hover:bg-[var(--brand-primary-hover)]"
                >
                  {t("Check Answer", "Kiểm tra đáp án")}
                </button>
              ) : (
                <div className="mt-5 space-y-3">
                  <div className="rounded-2xl border border-[var(--brand-primary)]/40 bg-[var(--brand-primary)]/10 p-4 text-sm">
                    <div className="flex items-center gap-2 font-bold text-[var(--brand-primary-hover)] dark:text-[var(--brand-primary-text)]">
                      {p5Choice === currentItem.correctIndex ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                      ) : (
                        <XCircle className="h-4 w-4 text-rose-500" />
                      )}
                      {t("Answer", "Đáp án đúng")}: ({OPTION_LETTERS[currentItem.correctIndex]}) {currentItem.options[currentItem.correctIndex]}
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-stone-600 dark:text-zinc-300">
                      {currentItem.explanationVi}
                    </p>
                  </div>
                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={() => goToIndex(currentIndex + 1)}
                      className="flex-1 rounded-2xl bg-[var(--brand-primary-action)] py-3 text-sm font-bold text-white shadow-sm hover:bg-[var(--brand-primary-hover)]"
                    >
                      {t("Next Question →", "Câu tiếp theo →")}
                    </button>
                    <button
                      type="button"
                      onClick={resetCurrentAttempt}
                      className="rounded-2xl border border-stone-200 px-4 py-3 text-xs font-semibold text-stone-600 hover:bg-stone-50 dark:border-[var(--border-subtle)] dark:text-zinc-300"
                    >
                      {t("Reset", "Làm lại")}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* PART 6: TEXT COMPLETION */}
          {currentItem.part === 6 && (
            <div className="grid gap-6 lg:grid-cols-12">
              <div className="lg:col-span-6">
                <div className="rounded-3xl border border-stone-200/80 bg-white p-5 shadow-sm dark:border-[var(--border-subtle)] dark:bg-[var(--bg-surface)]">
                  <div className="inline-flex items-center gap-1.5 rounded-full bg-[#A6A1D9]/25 px-3 py-1 text-xs font-bold text-indigo-900 dark:text-indigo-200">
                    <AlignLeft className="h-3.5 w-3.5" />
                    {currentItem.title}
                  </div>
                  <div className="mt-4 whitespace-pre-line rounded-2xl border border-stone-100 bg-stone-50/70 p-4 text-sm leading-relaxed text-stone-800 dark:border-[var(--border-subtle)] dark:bg-[var(--bg-canvas)] dark:text-zinc-200">
                    {currentItem.passage}
                  </div>
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="rounded-3xl border border-stone-200/80 bg-white p-5 shadow-sm dark:border-[var(--border-subtle)] dark:bg-[var(--bg-surface)]">
                  <div className="space-y-5">
                    {currentItem.questions.map((q, qIdx) => (
                      <div
                        key={q.blankNumber}
                        className="border-b border-stone-100 pb-4 last:border-none last:pb-0 dark:border-[var(--border-subtle)]"
                      >
                        <div className="text-sm font-bold text-stone-900 dark:text-zinc-100">
                          {t("Blank", "Chỗ trống")} [{q.blankNumber}]
                        </div>
                        <div className="mt-2.5 grid gap-2">
                          {q.options.map((opt, oIdx) => {
                            const selected = multiChoices[qIdx] === oIdx;
                            const isCorrect = q.correctIndex === oIdx;
                            let optStyle =
                              "border-stone-200 bg-stone-50/70 text-stone-700 hover:border-[var(--brand-primary)] dark:border-[var(--border-subtle)] dark:bg-[var(--bg-elevated)] dark:text-zinc-200";
                            if (multiChecked) {
                              if (isCorrect) {
                                optStyle =
                                  "border-emerald-500 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300";
                              } else if (selected) {
                                optStyle =
                                  "border-rose-500 bg-rose-50 text-rose-800 dark:bg-rose-950/40 dark:text-rose-300";
                              }
                            } else if (selected) {
                              optStyle =
                                "border-[var(--brand-primary-action)] bg-[var(--brand-primary)]/15 text-[var(--brand-primary-hover)] ring-1 ring-[var(--brand-primary)] dark:text-[var(--brand-primary-text)]";
                            }
                            return (
                              <button
                                key={opt}
                                type="button"
                                onClick={() =>
                                  !multiChecked &&
                                  setMultiChoices((prev) => ({
                                    ...prev,
                                    [qIdx]: oIdx,
                                  }))
                                }
                                className={`rounded-xl border px-3 py-2 text-left text-xs font-medium transition ${optStyle}`}
                              >
                                <span className="mr-1.5 font-bold">
                                  ({OPTION_LETTERS[oIdx]})
                                </span>
                                {opt}
                              </button>
                            );
                          })}
                        </div>
                        {multiChecked && (
                          <p className="mt-2 text-xs text-stone-500 dark:text-zinc-400">
                            {q.explanationVi}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>

                  <div className="mt-5 flex gap-3">
                    {!multiChecked ? (
                      <button
                        type="button"
                        onClick={() => checkPart3Or4(currentItem.questions)}
                        className="flex-1 rounded-2xl bg-[var(--brand-primary-action)] py-3 text-sm font-bold text-white shadow-sm hover:bg-[var(--brand-primary-hover)]"
                      >
                        {t("Check 4 Blanks", "Kiểm tra cả 4 chỗ trống")}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => goToIndex(currentIndex + 1)}
                        className="flex-1 rounded-2xl bg-[var(--brand-primary-action)] py-3 text-sm font-bold text-white shadow-sm hover:bg-[var(--brand-primary-hover)]"
                      >
                        {t("Next Passage →", "Đoạn tiếp theo →")}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={resetCurrentAttempt}
                      className="rounded-2xl border border-stone-200 px-4 py-3 text-xs font-semibold text-stone-600 hover:bg-stone-50 dark:border-[var(--border-subtle)] dark:text-zinc-300"
                    >
                      {t("Reset", "Làm lại")}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* PART 7: READING COMPREHENSION */}
          {currentItem.part === 7 && (
            <div className="grid gap-6 lg:grid-cols-12">
              <div className="space-y-4 lg:col-span-6">
                <div className="rounded-3xl border border-stone-200/80 bg-white p-5 shadow-sm dark:border-[var(--border-subtle)] dark:bg-[var(--bg-surface)]">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#A6A1D9]/25 px-3 py-1 text-xs font-bold text-indigo-900 dark:text-indigo-200">
                      <BookOpen className="h-3.5 w-3.5" />
                      {currentItem.title}
                    </span>
                    <span className="rounded-full bg-[var(--brand-primary)]/15 px-2.5 py-0.5 text-[11px] font-bold text-[var(--brand-primary-action)] dark:text-[var(--brand-primary-text)]">
                      {currentItem.passageType} Passage
                    </span>
                  </div>

                  <div className="mt-4 max-h-[540px] space-y-4 overflow-y-auto pr-1">
                    {currentItem.passages.map((p) => (
                      <div
                        key={p.label}
                        className="rounded-2xl border border-stone-200/80 bg-stone-50/70 p-4 dark:border-[var(--border-subtle)] dark:bg-[var(--bg-canvas)]"
                      >
                        <div className="text-xs font-bold uppercase tracking-wide text-[var(--brand-primary-action)] dark:text-[var(--brand-primary-text)]">
                          {p.label}
                        </div>
                        <div className="mt-2 whitespace-pre-line text-sm leading-relaxed text-stone-800 dark:text-zinc-200">
                          {p.content}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="rounded-3xl border border-stone-200/80 bg-white p-5 shadow-sm dark:border-[var(--border-subtle)] dark:bg-[var(--bg-surface)]">
                  <div className="space-y-5">
                    {currentItem.questions.map((q, qIdx) => (
                      <div
                        key={q.question}
                        className="border-b border-stone-100 pb-4 last:border-none last:pb-0 dark:border-[var(--border-subtle)]"
                      >
                        <div className="text-sm font-bold text-stone-900 dark:text-zinc-100">
                          {qIdx + 1}. {q.question}
                        </div>
                        <div className="mt-2.5 grid gap-2">
                          {q.options.map((opt, oIdx) => {
                            const selected = multiChoices[qIdx] === oIdx;
                            const isCorrect = q.correctIndex === oIdx;
                            let optStyle =
                              "border-stone-200 bg-stone-50/70 text-stone-700 hover:border-[var(--brand-primary)] dark:border-[var(--border-subtle)] dark:bg-[var(--bg-elevated)] dark:text-zinc-200";
                            if (multiChecked) {
                              if (isCorrect) {
                                optStyle =
                                  "border-emerald-500 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300";
                              } else if (selected) {
                                optStyle =
                                  "border-rose-500 bg-rose-50 text-rose-800 dark:bg-rose-950/40 dark:text-rose-300";
                              }
                            } else if (selected) {
                              optStyle =
                                "border-[var(--brand-primary-action)] bg-[var(--brand-primary)]/15 text-[var(--brand-primary-hover)] ring-1 ring-[var(--brand-primary)] dark:text-[var(--brand-primary-text)]";
                            }
                            return (
                              <button
                                key={opt}
                                type="button"
                                onClick={() =>
                                  !multiChecked &&
                                  setMultiChoices((prev) => ({
                                    ...prev,
                                    [qIdx]: oIdx,
                                  }))
                                }
                                className={`rounded-xl border px-3 py-2 text-left text-xs font-medium transition ${optStyle}`}
                              >
                                <span className="mr-1.5 font-bold">
                                  ({OPTION_LETTERS[oIdx]})
                                </span>
                                {opt}
                              </button>
                            );
                          })}
                        </div>
                        {multiChecked && (
                          <p className="mt-2 text-xs text-stone-500 dark:text-zinc-400">
                            {q.explanationVi}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>

                  <div className="mt-5 flex gap-3">
                    {!multiChecked ? (
                      <button
                        type="button"
                        onClick={() => checkPart3Or4(currentItem.questions)}
                        className="flex-1 rounded-2xl bg-[var(--brand-primary-action)] py-3 text-sm font-bold text-white shadow-sm hover:bg-[var(--brand-primary-hover)]"
                      >
                        {t("Check Answers", "Kiểm tra đáp án")}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => goToIndex(currentIndex + 1)}
                        className="flex-1 rounded-2xl bg-[var(--brand-primary-action)] py-3 text-sm font-bold text-white shadow-sm hover:bg-[var(--brand-primary-hover)]"
                      >
                        {t("Next Passage →", "Bài đọc tiếp theo →")}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={resetCurrentAttempt}
                      className="rounded-2xl border border-stone-200 px-4 py-3 text-xs font-semibold text-stone-600 hover:bg-stone-50 dark:border-[var(--border-subtle)] dark:text-zinc-300"
                    >
                      {t("Reset", "Làm lại")}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
