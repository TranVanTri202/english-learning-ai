"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Bookmark,
  Check,
  Eye,
  HelpCircle,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  Sparkles,
  Volume2,
  X,
} from "lucide-react";
import WaveSurfer from "wavesurfer.js";
import type {
  CheckListeningResultDto,
  ListeningDifficultyApi,
  ListeningModeApi,
  VocabularyLookupResponseDto,
} from "@english-learning/contracts";
import {
  YouTubePlayer,
  type YouTubePlayerControls,
} from "@/components/youtube-player";
import { apiClient } from "@/lib/api";
import { ShadowingButton } from "@/components/shadowing-button";
import { playErrorSound, playSuccessSound, playWordOkSound } from "@/lib/sound-effects";
import { speakText } from "@/lib/speech";
import { translationService } from "@/lib/translation-service";
import { useAuthStore } from "@/stores/auth-store";
import { useGamificationStore } from "@/stores/gamification-store";

interface ListeningWorkspaceProps {
  lessonId: string;
  initialMode?: ListeningModeApi;
  onBack?: () => void;
  t: (en: string, vi: string) => string;
  onToast: (msg: string) => void;
}

export function ListeningWorkspace({ lessonId, initialMode, onBack, t, onToast }: ListeningWorkspaceProps) {
  const queryClient = useQueryClient();
  const recordCorrect = useGamificationStore((s) => s.recordCorrect);
  const recordWrong = useGamificationStore((s) => s.recordWrong);
  const savedListeningPositions = useAuthStore((s) => s.user?.preference?.listeningPositions);
  const setAuthUser = useAuthStore((s) => s.setUser);

  const [mode, setMode] = useState<ListeningModeApi>(initialMode ?? "LISTEN_AND_READ");

  useEffect(() => {
    if (initialMode) {
      setMode(initialMode);
    }
  }, [initialMode, lessonId]);
  const [subtitleLayout, setSubtitleLayout] = useState<"side" | "bottom">(() => {
    if (typeof window === "undefined") return "side";
    return window.localStorage.getItem("luma_sub_layout") === "bottom" ? "bottom" : "side";
  });
  const toggleSubtitleLayout = () => {
    setSubtitleLayout((prev) => {
      const next = prev === "side" ? "bottom" : "side";
      if (typeof window !== "undefined") {
        window.localStorage.setItem("luma_sub_layout", next);
      }
      return next;
    });
  };
  const [difficulty, setDifficulty] = useState<ListeningDifficultyApi>("NORMAL");
  const subtitleRowRefs = useRef<Record<number, HTMLDivElement | null>>({});
  const subtitleContainerRef = useRef<HTMLDivElement | null>(null);
  const isUserScrollingRef = useRef(false);
  const programmaticScrollUntilRef = useRef(0);
  const [userScrolledAway, setUserScrolledAway] = useState(false);
  const [currentIdx, setCurrentIdx] = useState(() => {
    const saved = savedListeningPositions?.[lessonId];
    return typeof saved === "number" && saved >= 0 ? saved : 0;
  });
  const lastPersistedIdxRef = useRef<number>(
    typeof savedListeningPositions?.[lessonId] === "number"
      ? (savedListeningPositions[lessonId] as number)
      : 0,
  );

  // Persist listening resume sentence index to PostgreSQL DB (debounced)
  useEffect(() => {
    if (currentIdx === lastPersistedIdxRef.current) return;
    const timer = window.setTimeout(() => {
      lastPersistedIdxRef.current = currentIdx;
      const curUser = useAuthStore.getState().user;
      if (!curUser || !useAuthStore.getState().accessToken) return;
      const prevMap = curUser.preference?.listeningPositions ?? {};
      const nextMap = { ...prevMap, [lessonId]: currentIdx };
      void apiClient
        .updateMyPreferences({ listeningPositions: nextMap })
        .then((updatedPref) => {
          const latestUser = useAuthStore.getState().user;
          if (latestUser) {
            setAuthUser({ ...latestUser, preference: updatedPref });
          }
        })
        .catch(() => {
          // Ignore transient network errors
        });
    }, 1200);
    return () => window.clearTimeout(timer);
  }, [lessonId, currentIdx, setAuthUser]);
  const [showEnTranscript, setShowEnTranscript] = useState(true);
  const [showViTranslation, setShowViTranslation] = useState(true);
  const [autoViTranslations, setAutoViTranslations] = useState<Record<string, string>>({});
  const requestedViIdsRef = useRef<Set<string>>(new Set());
  const [autoAdvance, setAutoAdvance] = useState(false);
  const [loopSentence, setLoopSentence] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1.0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTimeMs, setCurrentTimeMs] = useState(0);

  const [blankAnswers, setBlankAnswers] = useState<Record<string, string>>({});
  const [verifiedBlanks, setVerifiedBlanks] = useState<Record<string, boolean>>({});
  const [revealedBlanks, setRevealedBlanks] = useState<Record<string, boolean>>({});
  const [dictationText, setDictationText] = useState("");
  const [hintUsed, setHintUsed] = useState(false);
  const [hintText, setHintText] = useState<string | null>(null);
  const [checkResult, setCheckResult] = useState<CheckListeningResultDto | null>(null);
  const [completedSentences, setCompletedSentences] = useState<Record<string, boolean>>({});
  const [lookupModalOpen, setLookupModalOpen] = useState(false);
  const [mobileTranscriptOpen, setMobileTranscriptOpen] = useState(false);
  const [mobileModeMenuOpen, setMobileModeMenuOpen] = useState(false);
  const [mobileControlsSettingsOpen, setMobileControlsSettingsOpen] = useState(false);
  const [solvedTexts, setSolvedTexts] = useState<Record<string, string>>({});
  const [lookupTerm, setLookupTerm] = useState("");
  const [lookupResult, setLookupResult] = useState<VocabularyLookupResponseDto | null>(null);
  const blankInputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  const [audioBlobUrl, setAudioBlobUrl] = useState<string | null>(null);
  const [videoBlobUrl, setVideoBlobUrl] = useState<string | null>(null);
  const [isVideoLoading, setIsVideoLoading] = useState(false);
  const [videoLoadError, setVideoLoadError] = useState(false);
  const [videoRetryKey, setVideoRetryKey] = useState(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const ytControlsRef = useRef<YouTubePlayerControls | null>(null);
  const waveformContainerRef = useRef<HTMLDivElement | null>(null);
  const waveSurferRef = useRef<WaveSurfer | null>(null);

  const lessonQuery = useQuery({
    queryKey: ["lesson-detail", lessonId],
    queryFn: () => apiClient.getLesson(lessonId),
  });

  const exerciseQuery = useQuery({
    queryKey: ["listening-exercises", lessonId, mode, difficulty],
    queryFn: () => apiClient.getListeningExercises(lessonId, mode, difficulty),
    placeholderData: (prev) => prev,
  });

  const isYouTube =
    lessonQuery.data?.sourceType === "YOUTUBE_EMBED" &&
    Boolean(lessonQuery.data?.youtubeVideoId);
  const isSocialVideo =
    lessonQuery.data?.sourceType === "DIRECT_URL" &&
    Boolean(
      lessonQuery.data?.sourceUrl &&
        /(tiktok\.com|facebook\.com|fb\.watch)/i.test(lessonQuery.data.sourceUrl),
    );
  const isRetainedVideo =
    (lessonQuery.data?.sourceType === "UPLOAD_MP4" &&
      Boolean(lessonQuery.data?.retainVideo)) ||
    isSocialVideo;

  useEffect(() => {
    if (!lessonQuery.data || isYouTube) return;
    let active = true;
    let createdUrl: string | null = null;

    if (isRetainedVideo) {
      setIsVideoLoading(true);
      setVideoLoadError(false);
    }

    const loader = isRetainedVideo
      ? apiClient.fetchLessonVideoBlobUrl(lessonId)
      : apiClient.fetchLessonAudioBlobUrl(lessonId);

    loader
      .then((url) => {
        if (active) {
          createdUrl = url;
          if (isRetainedVideo) {
            setVideoBlobUrl(url);
            setIsVideoLoading(false);
          } else {
            setAudioBlobUrl(url);
          }
        } else {
          URL.revokeObjectURL(url);
        }
      })
      .catch(() => {
        if (active && isRetainedVideo) {
          setIsVideoLoading(false);
          setVideoLoadError(true);
        }
      });
    return () => {
      active = false;
      if (createdUrl) URL.revokeObjectURL(createdUrl);
    };
  }, [lessonId, lessonQuery.data, isYouTube, isRetainedVideo, videoRetryKey]);

  useEffect(() => {
    if (!waveformContainerRef.current || !audioRef.current || !audioBlobUrl) return;

    const ws = WaveSurfer.create({
      container: waveformContainerRef.current,
      media: audioRef.current,
      waveColor: "#CDD7D0",
      progressColor: "var(--brand-primary)",
      cursorColor: "#396654",
      height: 56,
      barWidth: 2,
      barGap: 2,
      barRadius: 2,
    });

    waveSurferRef.current = ws;
    return () => {
      ws.destroy();
      waveSurferRef.current = null;
    };
  }, [audioBlobUrl]);

  const sentences = useMemo(
    () => exerciseQuery.data?.sentences ?? [],
    [exerciseQuery.data?.sentences],
  );
  const activeSentence =
    sentences[Math.min(currentIdx, Math.max(0, sentences.length - 1))];

  // Reset auto-translated subtitle cache when switching lessons & restore saved progress
  const restoredLessonRef = useRef<string | null>(null);
  useEffect(() => {
    setAutoViTranslations({});
    requestedViIdsRef.current = new Set();
    restoredLessonRef.current = null;
  }, [lessonId]);

  useEffect(() => {
    if (sentences.length === 0 || restoredLessonRef.current === lessonId) return;
    restoredLessonRef.current = lessonId;
    try {
      const raw = window.localStorage.getItem(`luma_listening_state_${lessonId}`);
      if (raw) {
        const saved = JSON.parse(raw) as {
          currentIdx?: number;
          completedSentences?: Record<string, boolean>;
          solvedTexts?: Record<string, string>;
        };
        if (saved.completedSentences) {
          setCompletedSentences((prev) => ({ ...saved.completedSentences, ...prev }));
        }
        if (saved.solvedTexts) {
          setSolvedTexts((prev) => ({ ...saved.solvedTexts, ...prev }));
        }
        if (typeof saved.currentIdx === "number" && saved.currentIdx >= 0) {
          const safeIdx = Math.min(saved.currentIdx, sentences.length - 1);
          setCurrentIdx(safeIdx);
          const targetStart = sentences[safeIdx]?.startMs;
          if (typeof targetStart === "number") {
            setCurrentTimeMs(targetStart);
          }
        }
      }
    } catch {
      // Ignore storage errors
    }
  }, [lessonId, sentences]);

  useEffect(() => {
    if (restoredLessonRef.current !== lessonId || sentences.length === 0) return;
    try {
      window.localStorage.setItem(
        `luma_listening_state_${lessonId}`,
        JSON.stringify({ currentIdx, completedSentences, solvedTexts }),
      );
    } catch {
      // Ignore quota errors
    }
  }, [lessonId, sentences.length, currentIdx, completedSentences, solvedTexts]);

  // Continuous YouTube / video subtitle translation with lookahead prefetch
  // Priority: IndexedDB Cache -> Chrome Translator API -> Backend quick-translate batch
  useEffect(() => {
    if (!showViTranslation || sentences.length === 0) return;

    const extractEnText = (s: (typeof sentences)[number]) =>
      s.tokens
        .map((tok) => tok.display ?? "")
        .filter(Boolean)
        .join(" ")
        .trim();

    const windowStart = Math.max(0, currentIdx - 4);
    const windowEnd = Math.min(sentences.length, currentIdx + 30);
    const missing = sentences
      .slice(windowStart, windowEnd)
      .map((s) => ({ s, enText: extractEnText(s) }))
      .filter(
        ({ s, enText }) =>
          !s.viText &&
          enText.length > 0 &&
          !requestedViIdsRef.current.has(s.sentenceId),
      );

    if (missing.length > 0) {
      for (const { s } of missing) {
        requestedViIdsRef.current.add(s.sentenceId);
      }

      void translationService
        .translateBatch(
          missing.map(({ enText }) => enText),
          { sourceLang: "en", targetLang: "vi" },
        )
        .then((translatedList) => {
          setAutoViTranslations((prev) => {
            const next = { ...prev };
            missing.forEach(({ s }, i) => {
              const vi = translatedList[i]?.trim();
              if (vi) {
                next[s.sentenceId] = vi;
              } else {
                requestedViIdsRef.current.delete(s.sentenceId);
              }
            });
            return next;
          });
        })
        .catch(() => {
          for (const { s } of missing) {
            requestedViIdsRef.current.delete(s.sentenceId);
          }
        });

      // Prefetch upcoming 10 subtitle lines in background to reduce latency
      const prefetchSlice = sentences
        .slice(windowEnd, Math.min(sentences.length, windowEnd + 10))
        .map((s) => ({ s, enText: extractEnText(s) }))
        .filter(({ s, enText }) => !s.viText && enText.length > 0);
      if (prefetchSlice.length > 0) {
        translationService.prefetch(
          prefetchSlice.map(({ enText }) => enText),
          { sourceLang: "en", targetLang: "vi" },
        );
      }

    }

    return undefined;
  }, [showViTranslation, sentences, currentIdx]);

  const resetInteraction = useCallback(() => {
    setBlankAnswers({});
    setVerifiedBlanks({});
    setRevealedBlanks({});
    setDictationText("");
    setHintUsed(false);
    setHintText(null);
    setCheckResult(null);
  }, []);

  const jumpToSentence = useCallback(
    (index: number, autoPlay = true) => {
      const target = sentences[index];
      if (!target) return;
      if (index !== currentIdx) {
        setCurrentIdx(index);
        resetInteraction();
      }
      const ttsText = target.tokens
        .map((tk) => tk.display)
        .filter(Boolean)
        .join(" ");
      if (target.startMs === null) {
        if (autoPlay && ttsText) {
          speakText(ttsText, playbackRate);
        }
        return;
      }
      setCurrentTimeMs(target.startMs);
      // Small pre-roll compensates for AAC/video seek ramp-up (~60-80ms on HTML5, ~180ms on YouTube)
      // so the opening consonant of the first word is never clipped.
      const preRollMs = isYouTube ? 180 : 80;
      const startSec = Math.max(0, (target.startMs - preRollMs) / 1000);

      if (isYouTube && ytControlsRef.current) {
        ytControlsRef.current.seekToSeconds(startSec, autoPlay);
        return;
      }

      const media = isRetainedVideo ? videoRef.current : audioRef.current;
      if (media) {
        media.currentTime = startSec;
        if (autoPlay) {
          void media.play();
        }
      } else if (autoPlay && ttsText) {
        speakText(ttsText, playbackRate);
      }
    },
    [sentences, currentIdx, resetInteraction, isYouTube, isRetainedVideo, playbackRate],
  );

  const togglePlayPause = useCallback(() => {
    if (isYouTube && ytControlsRef.current) {
      if (isPlaying) {
        ytControlsRef.current.pause();
      } else {
        if (
          activeSentence &&
          activeSentence.startMs !== null &&
          activeSentence.endMs !== null &&
          currentTimeMs >= activeSentence.endMs - 50
        ) {
          ytControlsRef.current.seekToSeconds(activeSentence.startMs / 1000, true);
        } else {
          ytControlsRef.current.play();
        }
      }
      return;
    }

    const media = isRetainedVideo ? videoRef.current : audioRef.current;
    if (!media || activeSentence?.startMs === null) {
      const ttsText =
        activeSentence?.tokens.map((tk) => tk.display).filter(Boolean).join(" ") ?? "";
      if (ttsText) {
        speakText(ttsText, playbackRate);
      }
      return;
    }
    if (media.paused) {
      if (
        activeSentence &&
        activeSentence.startMs !== null &&
        activeSentence.endMs !== null &&
        media.currentTime * 1000 >= activeSentence.endMs - 50
      ) {
        media.currentTime = activeSentence.startMs / 1000;
      }
      void media.play();
    } else {
      media.pause();
    }
  }, [activeSentence, isYouTube, isRetainedVideo, isPlaying, currentTimeMs, playbackRate]);

  const repeatCurrentSentence = useCallback(() => {
    jumpToSentence(currentIdx, true);
  }, [currentIdx, jumpToSentence]);

  useEffect(() => {
    if (isYouTube && ytControlsRef.current) {
      ytControlsRef.current.setPlaybackRate(playbackRate);
    }
    const media = isRetainedVideo ? videoRef.current : audioRef.current;
    if (media) {
      media.playbackRate = playbackRate;
    }
  }, [playbackRate, isYouTube, isRetainedVideo]);

  // Continuous subtitle sync in LISTEN_AND_READ (Phụ đề) mode
  useEffect(() => {
    if (!isPlaying || mode !== "LISTEN_AND_READ" || loopSentence) return;
    const matchIdx = sentences.findIndex(
      (s) => s.startMs !== null && s.endMs !== null && currentTimeMs >= s.startMs && currentTimeMs <= s.endMs,
    );
    if (matchIdx !== -1 && matchIdx !== currentIdx) {
      setCurrentIdx(matchIdx);
    }
  }, [currentTimeMs, isPlaying, mode, loopSentence, sentences, currentIdx]);

  const scrollToCenterActive = useCallback(
    (behavior: ScrollBehavior = "smooth") => {
      const el = subtitleRowRefs.current[currentIdx];
      const container = subtitleContainerRef.current ?? el?.parentElement;
      if (!el || !container) return;
      const containerRect = container.getBoundingClientRect();
      const elRect = el.getBoundingClientRect();
      const elTopInContainer = elRect.top - containerRect.top + container.scrollTop;
      // Place active lyric right around the middle (~42% from top) so upcoming lines glide up naturally
      const targetScrollTop = Math.max(
        0,
        elTopInContainer - container.clientHeight * 0.42 + elRect.height * 0.5,
      );
      programmaticScrollUntilRef.current = Date.now() + 650;
      container.scrollTo({
        top: targetScrollTop,
        behavior,
      });
    },
    [currentIdx],
  );

  const handleSubtitleScroll = useCallback(() => {
    if (Date.now() < programmaticScrollUntilRef.current) return;
    const el = subtitleRowRefs.current[currentIdx];
    const container = subtitleContainerRef.current;
    if (!el || !container) return;

    const cRect = container.getBoundingClientRect();
    const eRect = el.getBoundingClientRect();
    const relTop = eRect.top - cRect.top;
    const relBottom = eRect.bottom - cRect.top;
    // Active line is considered "back in center zone" if comfortably visible inside 12%..86% of container
    const inComfortZone = relTop >= cRect.height * 0.12 && relBottom <= cRect.height * 0.86;

    if (inComfortZone) {
      if (isUserScrollingRef.current) {
        isUserScrollingRef.current = false;
        setUserScrolledAway(false);
      }
    } else {
      if (!isUserScrollingRef.current) {
        isUserScrollingRef.current = true;
        setUserScrolledAway(true);
      }
    }
  }, [currentIdx]);

  // Smooth Spotify/Apple-Music style auto-center when active subtitle changes
  // Respects manual user scrolling; automatically resumes when user scrolls back or taps focus bar
  useEffect(() => {
    if (isUserScrollingRef.current) return;
    const frameId = window.requestAnimationFrame(() => {
      scrollToCenterActive("smooth");
    });
    return () => window.cancelAnimationFrame(frameId);
  }, [currentIdx, mode, subtitleLayout, scrollToCenterActive]);

  // High-precision ~16ms playback sync for HTML5 audio/video (Upload, Direct URL, Facebook, TikTok)
  // so sentence stop/loop and word highlighting avoid HTML5 onTimeUpdate's ~250ms jitter.
  useEffect(() => {
    if (!isPlaying || isYouTube) return;
    let rafId = 0;
    const tick = () => {
      const media = isRetainedVideo ? videoRef.current : audioRef.current;
      if (media && !media.paused) {
        setCurrentTimeMs(Math.round(media.currentTime * 1000));
      }
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [isPlaying, isYouTube, isRetainedVideo]);

  useEffect(() => {
    if (!isPlaying || !activeSentence || activeSentence.endMs === null) return;
    // In Phụ đề (LISTEN_AND_READ) mode without loop, let video play continuously while subtitles follow
    if (mode === "LISTEN_AND_READ" && !loopSentence) return;
    // Compensate for player pause/seek audio-buffer latency (~120ms on YouTube iframe,
    // ~30ms on HTML5) so playback never leaks into the onset/breath of the next sentence.
    const rawStopAtMs = activeSentence.endMs;
    const nextSentence = sentences[currentIdx + 1];
    const nextGuardMs = isYouTube ? 150 : 100;
    const cappedStopAtMs =
      nextSentence &&
      nextSentence.startMs !== null &&
      nextSentence.startMs > (activeSentence.startMs ?? 0) + 250
        ? Math.min(rawStopAtMs, nextSentence.startMs - nextGuardMs)
        : rawStopAtMs;
    const stopAtMs = Math.max((activeSentence.startMs ?? 0) + 250, cappedStopAtMs);
    if (currentTimeMs >= stopAtMs) {
      if (loopSentence) {
        const startMs = activeSentence.startMs ?? 0;
        const preRollMs = isYouTube ? 180 : 80;
        const loopStartSec = Math.max(0, (startMs - preRollMs) / 1000);
        if (isYouTube && ytControlsRef.current) {
          ytControlsRef.current.seekToSeconds(loopStartSec, true);
        } else {
          const media = isRetainedVideo ? videoRef.current : audioRef.current;
          if (media) {
            media.currentTime = loopStartSec;
            void media.play();
          }
        }
        setCurrentTimeMs(startMs);
      } else if (autoAdvance && currentIdx < sentences.length - 1) {
        setCurrentIdx((i) => i + 1);
        resetInteraction();
      } else if (isYouTube && ytControlsRef.current) {
        ytControlsRef.current.pause();
      } else {
        const media = isRetainedVideo ? videoRef.current : audioRef.current;
        if (media) media.pause();
      }
    }
  }, [
    currentTimeMs,
    isPlaying,
    activeSentence,
    playbackRate,
    loopSentence,
    autoAdvance,
    currentIdx,
    sentences.length,
    resetInteraction,
    isYouTube,
    isRetainedVideo,
  ]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (lookupModalOpen) {
          setLookupModalOpen(false);
          return;
        }
        if (mobileTranscriptOpen) {
          setMobileTranscriptOpen(false);
          return;
        }
      }
      if ((e.altKey || e.ctrlKey) && !e.metaKey && !e.shiftKey && e.code === "Space") {
        e.preventDefault();
        togglePlayPause();
        return;
      }
      if ((e.altKey || e.ctrlKey) && !e.metaKey && !e.shiftKey && e.key.toLowerCase() === "r") {
        e.preventDefault();
        repeatCurrentSentence();
        return;
      }
      if (e.altKey && e.code === "ArrowLeft" && currentIdx > 0) {
        e.preventDefault();
        jumpToSentence(currentIdx - 1, true);
        return;
      }
      if (e.altKey && e.code === "ArrowRight" && currentIdx < sentences.length - 1) {
        e.preventDefault();
        jumpToSentence(currentIdx + 1, true);
        return;
      }
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.code === "Space") {
        e.preventDefault();
        togglePlayPause();
      } else if (e.key.toLowerCase() === "r") {
        e.preventDefault();
        repeatCurrentSentence();
      } else if (e.code === "ArrowLeft" && currentIdx > 0) {
        jumpToSentence(currentIdx - 1, false);
      } else if (e.code === "ArrowRight" && currentIdx < sentences.length - 1) {
        jumpToSentence(currentIdx + 1, false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    togglePlayPause,
    repeatCurrentSentence,
    currentIdx,
    sentences.length,
    jumpToSentence,
    lookupModalOpen,
  ]);

  const verifySingleWord = useCallback(
    async (wordIndex: number, answer: string, posInBlanks: number) => {
      if (!activeSentence || !answer.trim()) return;
      try {
        const res = await apiClient.checkListeningWord({
          lessonId,
          sentenceId: activeSentence.sentenceId,
          wordIndex,
          answer,
        });
        const key = String(wordIndex);
        if (res.correct) {
          playWordOkSound();
          setVerifiedBlanks((prev) => ({ ...prev, [key]: true }));
          const nextBlank = activeSentence.blanks.find(
            (b, i) => i > posInBlanks && !verifiedBlanks[String(b.wordIndex)],
          );
          if (nextBlank) {
            blankInputRefs.current[String(nextBlank.wordIndex)]?.focus();
          }
        }
      } catch {
        // Ignore transient network errors during instant check
      }
    },
    [activeSentence, lessonId, verifiedBlanks],
  );

  const checkMutation = useMutation({
    mutationFn: (revealed: boolean) =>
      apiClient.checkListeningAnswer({
        lessonId,
        sentenceId: activeSentence!.sentenceId,
        mode,
        difficulty,
        blankAnswers: mode === "FILL_BLANKS" ? blankAnswers : undefined,
        dictationText: mode === "DICTATION" ? dictationText : undefined,
        hintUsed,
        revealed,
      }),
    onSuccess: (res, revealed) => {
      setCheckResult(res);
      if (res.accuracyPercent >= 80 && !revealed) {
        playSuccessSound();
        recordCorrect({ baseXp: 15 });
      } else {
        playErrorSound();
        if (!revealed) recordWrong();
      }
      if (activeSentence && !revealed && res.accuracyPercent >= 80) {
        setCompletedSentences((prev) => ({ ...prev, [activeSentence.sentenceId]: true }));
        if (res.expectedSentence) {
          setSolvedTexts((prev) => ({ ...prev, [activeSentence.sentenceId]: res.expectedSentence }));
        }
      }
      void queryClient.invalidateQueries({ queryKey: ["listening-history", lessonId] });
      if (res.isCorrect) {
        onToast(t("Spot on! 100% accurate.", "Chính xác tuyệt đối! 100%"));
      }
    },
  });

  const hintMutation = useMutation({
    mutationFn: () => {
      const firstEmptyBlank = activeSentence?.blanks.find(
        (b) => !(blankAnswers[String(b.wordIndex)] ?? "").trim(),
      );
      return apiClient.getListeningHint({
        lessonId,
        sentenceId: activeSentence!.sentenceId,
        wordIndex: firstEmptyBlank?.wordIndex,
      });
    },
    onSuccess: (res) => {
      setHintUsed(true);
      setHintText(res.hintText);
    },
  });

  const lookupMutation = useMutation({
    mutationFn: (params: {
      term: string;
      sentenceId: string;
      originalSentence: string;
      viSentence?: string | null;
    }) =>
      apiClient.lookupVocabulary({
        term: params.term,
        lessonId,
        sentenceId: params.sentenceId,
        originalSentence: params.originalSentence,
        viSentence: params.viSentence ?? undefined,
      }),
    onSuccess: (res) => {
      setLookupResult(res);
    },
  });

  const handleLookupWord = useCallback(
    (
      term: string,
      sentence: {
        sentenceId: string;
        viText: string | null;
        tokens: Array<{ display: string | null }>;
      },
    ) => {
      const cleanTerm = term.replace(/^[.,!?;:"'()]+|[.,!?;:"'()]+$/g, "").trim();
      if (!cleanTerm) return;
      setLookupTerm(cleanTerm);
      setLookupResult(null);
      setLookupModalOpen(true);
      const sentenceText = sentence.tokens.map((tItem) => tItem.display ?? "____").join(" ");
      lookupMutation.mutate({
        term: cleanTerm,
        sentenceId: sentence.sentenceId,
        originalSentence: sentenceText,
        viSentence: sentence.viText,
      });
    },
    [lookupMutation],
  );

  const handleRevealSingleWord = useCallback(
    async (wordIndex: number) => {
      if (!activeSentence) return;
      try {
        const res = await apiClient.revealListeningWord({
          lessonId,
          sentenceId: activeSentence.sentenceId,
          wordIndex,
        });
        const key = String(wordIndex);
        setBlankAnswers((prev) => ({ ...prev, [key]: res.word }));
        setRevealedBlanks((prev) => ({ ...prev, [key]: true }));
      } catch {
        onToast(t("Unable to reveal word", "Không thể hiện từ này"));
      }
    },
    [activeSentence, lessonId, onToast, t],
  );

  const saveVocabMutation = useMutation({
    mutationFn: (vocabularyItemId: string) =>
      apiClient.saveVocabulary({ vocabularyItemId }),
    onSuccess: () => {
      setLookupResult((prev) => (prev ? { ...prev, alreadySaved: true } : null));
      void queryClient.invalidateQueries({ queryKey: ["vocabulary"] });
      onToast(t("Saved to My Vocabulary!", "Đã lưu vào Từ vựng cần học!"));
    },
  });

  if (exerciseQuery.isLoading) {
    return (
      <div className="luma-card p-10 text-center text-[14px]">
        {t("Loading listening workspace...", "Đang tải không gian luyện nghe...")}
      </div>
    );
  }

  if (exerciseQuery.isError || sentences.length === 0) {
    return (
      <div className="luma-card p-10 text-center space-y-2">
        <div className="font-semibold">
          {t("No transcript available for this lesson yet.", "Bài học này chưa có transcript để luyện nghe.")}
        </div>
        <p className="text-[13px]" style={{ color: "var(--text-secondary)" }}>
          {t(
            "Wait until the AI pipeline finishes generating the lesson.",
            "Vui lòng đợi quy trình AI xử lý xong bài học.",
          )}
        </p>
      </div>
    );
  }

  const solvedCount = Object.keys(completedSentences).length;
  const progressPct = Math.round((solvedCount / Math.max(1, sentences.length)) * 100);

  return (
    <div className="space-y-0 md:space-y-4 px-3 pb-2 md:px-0 md:pb-0">
      {/* Top Lesson Bar (Desktop/Tablet only — on Mobile, video sits right at the top!) */}
      <div className="hidden md:flex luma-card px-4 py-2.5 flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="px-2.5 py-1 rounded-xl border text-[12.5px] font-semibold inline-flex items-center gap-1 shrink-0 transition hover:opacity-80"
              style={{
                backgroundColor: "var(--bg-canvas)",
                borderColor: "var(--border-subtle)",
                color: "var(--text-secondary)",
              }}
              title={t("Back to Lesson List", "Danh sách bài học")}
            >
              <span>←</span>
              <span className="hidden sm:inline">{t("Lessons", "Danh sách")}</span>
            </button>
          )}
          <span
            className="px-2.5 py-1 rounded-full text-[11.5px] font-semibold shrink-0"
            style={{
              backgroundColor: "var(--brand-primary-soft)",
              color: "var(--brand-primary-text)",
            }}
          >
            {t("Sentence", "Câu")} {currentIdx + 1}/{sentences.length}
          </span>
          <h2 className="font-bold text-[15px] truncate">{exerciseQuery.data?.lessonTitle}</h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {mode === "LISTEN_AND_READ" && (
            <button
              type="button"
              onClick={toggleSubtitleLayout}
              className="hidden lg:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-[12px] font-semibold transition hover:opacity-85"
              style={{
                backgroundColor: "var(--bg-canvas)",
                borderColor: "var(--border-subtle)",
                color: "var(--text-secondary)",
              }}
              title={t("Switch subtitle layout", "Đổi vị trí hiển thị phụ đề")}
            >
              <span>{subtitleLayout === "side" ? "◫" : "⬓"}</span>
              <span>
                {subtitleLayout === "side"
                  ? t("Subtitles: Right", "Phụ đề: Bên phải")
                  : t("Subtitles: Bottom", "Phụ đề: Bên dưới")}
              </span>
            </button>
          )}
          {mode !== "LISTEN_AND_READ" && (
            <button
              type="button"
              onClick={() => setMobileTranscriptOpen((v) => !v)}
              className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-[12px] font-semibold transition-colors"
              style={{
                backgroundColor: mobileTranscriptOpen ? "var(--brand-primary-soft)" : "var(--bg-elevated)",
                borderColor: mobileTranscriptOpen ? "var(--brand-primary)" : "var(--border-subtle)",
                color: mobileTranscriptOpen ? "var(--brand-primary-text)" : "var(--text-secondary)",
              }}
            >
              <span>☰</span>
              <span>{t("Transcript", "Lời thoại")}</span>
              <span className="opacity-75">({currentIdx + 1}/{sentences.length})</span>
            </button>
          )}
          {mode === "FILL_BLANKS" && (
            <div
              className="flex items-center p-0.5 rounded-xl border text-[12px]"
              style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}
            >
              {(["EASY", "NORMAL", "HARD"] as const).map((lvl) => (
                <button
                  key={lvl}
                  onClick={() => {
                    setDifficulty(lvl);
                    resetInteraction();
                  }}
                  className="px-2.5 py-1 rounded-lg font-semibold transition-colors"
                  style={{
                    backgroundColor: difficulty === lvl ? "var(--bg-surface)" : "transparent",
                    color: difficulty === lvl ? "var(--brand-primary-text)" : "var(--text-muted)",
                  }}
                >
                  {lvl}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Main Workspace */}
      <div
        className={
          mode === "LISTEN_AND_READ"
            ? subtitleLayout === "bottom"
              ? "max-w-3xl mx-auto w-full flex flex-col gap-2 md:gap-3"
              : "flex flex-col md:grid md:grid-cols-12 gap-2 md:gap-5 md:items-start"
            : "max-w-4xl mx-auto w-full flex flex-col gap-2 md:gap-3"
        }
      >
        {/* LEFT COLUMN: Media Player + Mode Bar + Subtitles (if bottom) / Exercise */}
        <div
          className={
            mode === "LISTEN_AND_READ"
              ? subtitleLayout === "bottom"
                ? "space-y-2 md:space-y-3"
                : "sticky top-0 z-20 md:sticky md:top-3 md:col-span-7 space-y-2 md:space-y-4 bg-[var(--bg-canvas)] md:bg-transparent"
              : "space-y-2 md:space-y-3"
          }
        >
          {/* Sticky Video + Controls + Mode Tabs wrapper (pins video at top even in CC Phụ đề bottom layout!) */}
          <div
            className={
              mode === "LISTEN_AND_READ" && subtitleLayout === "bottom"
                ? "sticky top-0 z-20 lg:top-3 space-y-2 pb-1 bg-[var(--bg-canvas)] lg:bg-transparent"
                : "space-y-2 lg:space-y-4"
            }
          >
          <div className="relative z-30 luma-card -mx-3 md:mx-0 p-0 md:p-4 space-y-0 md:space-y-2 shadow-md !rounded-none md:!rounded-2xl !border-x-0 !border-t-0 md:!border">
            {onBack && (
              <button
                type="button"
                onClick={onBack}
                aria-label={t("Back to Lesson List", "Danh sách bài học")}
                className="md:hidden absolute top-2.5 left-2.5 z-40 flex h-8 w-8 items-center justify-center rounded-full bg-white/15 backdrop-blur-md border border-white/25 text-white text-[14px] font-bold shadow-md transition active:scale-95"
              >
                ←
              </button>
            )}
            {isYouTube && lessonQuery.data?.youtubeVideoId ? (
              <div className="w-full !mt-0">
                <YouTubePlayer
                  videoId={lessonQuery.data.youtubeVideoId}
                  onTimeUpdateMs={setCurrentTimeMs}
                  onPlayingChange={setIsPlaying}
                  controlsRef={ytControlsRef}
                />
              </div>
            ) : isRetainedVideo ? (
              <div
                className={`relative w-full !mt-0 rounded-none lg:rounded-xl bg-black overflow-hidden ${
                  mode === "LISTEN_AND_READ"
                    ? "aspect-video"
                    : "aspect-video md:aspect-auto md:h-[300px] lg:h-[340px]"
                }`}
              >
                <video
                  ref={videoRef}
                  src={videoBlobUrl ?? undefined}
                  poster={
                    lessonQuery.data?.sourceType === "DIRECT_URL"
                      ? apiClient.getLessonThumbnailUrl(lessonId)
                      : undefined
                  }
                  controls={Boolean(videoBlobUrl)}
                  playsInline
                  preload="auto"
                  onLoadedMetadata={(e) => {
                    if (e.currentTarget.currentTime === 0) {
                      e.currentTarget.currentTime = 0.05;
                    }
                  }}
                  onPlay={() => setIsPlaying(true)}
                  onPause={() => setIsPlaying(false)}
                  onTimeUpdate={(e) => setCurrentTimeMs(Math.round(e.currentTarget.currentTime * 1000))}
                  className="w-full h-full object-contain bg-black"
                />
                {!videoBlobUrl && isVideoLoading && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/55 backdrop-blur-[2px] text-white px-4 text-center">
                    <Loader2 className="w-8 h-8 animate-spin text-white" />
                    <p className="text-[13px] font-semibold">
                      {t("Loading video stream...", "Đang tải video...")}
                    </p>
                    <p className="text-[11px] text-white/75">
                      {t("Please wait a few seconds", "Vui lòng đợi vài giây")}
                    </p>
                  </div>
                )}
                {!videoBlobUrl && videoLoadError && !isVideoLoading && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-2.5 bg-black/65 text-white px-4 text-center">
                    <p className="text-[13px] font-semibold">
                      {t("Could not load video", "Không tải được video")}
                    </p>
                    <button
                      type="button"
                      onClick={() => setVideoRetryKey((k) => k + 1)}
                      className="px-3.5 py-1.5 rounded-full text-[12px] font-semibold bg-white text-black hover:bg-white/90 transition-colors"
                    >
                      {t("Retry", "Thử tải lại")}
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <>
                <audio
                  ref={audioRef}
                  src={audioBlobUrl ?? undefined}
                  onPlay={() => setIsPlaying(true)}
                  onPause={() => setIsPlaying(false)}
                  onTimeUpdate={(e) => setCurrentTimeMs(Math.round(e.currentTarget.currentTime * 1000))}
                  className="hidden"
                />

                <div
                  ref={waveformContainerRef}
                  className="w-full min-h-[56px] rounded-xl px-2 flex items-center justify-center"
                  style={{ backgroundColor: "var(--bg-elevated)" }}
                >
                  {!audioBlobUrl && (
                    <div className="flex items-center gap-2 text-[12px]" style={{ color: "var(--text-muted)" }}>
                      <Volume2 className="w-4 h-4" />
                      <span>{t("Audio stream unavailable", "Chưa có file audio")}</span>
                    </div>
                  )}
                </div>
              </>
            )}

            {/* Compact Mobile Transport Bar (< lg) */}
            <div
              className="flex lg:hidden items-center justify-between gap-1.5 px-2.5 py-1.5 border-t"
              style={{ borderColor: "var(--border-subtle)" }}
            >
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={togglePlayPause}
                  className="h-8 px-2.5 rounded-lg font-bold text-[12px] inline-flex items-center gap-1"
                  style={{ backgroundColor: "var(--brand-primary-action)", color: "#FFFFFF" }}
                >
                  {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  <span>{isPlaying ? t("Pause", "Dừng") : t("Play", "Phát")}</span>
                </button>
                <button
                  type="button"
                  onClick={repeatCurrentSentence}
                  className="h-8 w-8 inline-flex items-center justify-center rounded-lg border"
                  style={{ borderColor: "var(--border-subtle)" }}
                  aria-label={t("Replay sentence", "Nghe lại câu")}
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => jumpToSentence(Math.max(0, currentIdx - 1), true)}
                  disabled={currentIdx === 0}
                  className="h-8 w-8 inline-flex items-center justify-center rounded-lg border disabled:opacity-40"
                  style={{ borderColor: "var(--border-subtle)" }}
                  aria-label={t("Previous sentence", "Câu trước")}
                >
                  <SkipBack className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => jumpToSentence(Math.min(sentences.length - 1, currentIdx + 1), true)}
                  disabled={currentIdx >= sentences.length - 1}
                  className="h-8 w-8 inline-flex items-center justify-center rounded-lg border disabled:opacity-40"
                  style={{ borderColor: "var(--border-subtle)" }}
                  aria-label={t("Next sentence", "Câu tiếp")}
                >
                  <SkipForward className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="flex items-center gap-1 text-[11px]">
                {/* Sleek Mobile Mode Selector Pill right next to 1x */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setMobileModeMenuOpen((v) => !v)}
                    className="h-8 inline-flex items-center gap-1 px-2.5 rounded-lg border font-bold transition"
                    style={{
                      backgroundColor: "var(--brand-primary-soft)",
                      borderColor: "var(--brand-primary)",
                      color: "var(--brand-primary-text)",
                    }}
                  >
                    <span>
                      {mode === "LISTEN_AND_READ"
                        ? `CC ${t("Subtitles", "Phụ đề")}`
                        : mode === "LISTEN_AND_REPEAT"
                          ? "🎤 Shadow"
                          : mode === "DICTATION"
                            ? `⌨️ ${t("Dictation", "Chính tả")}`
                            : `✏️ ${t("Fill Blanks", "Điền từ")}`}
                    </span>
                    <span className="text-[10px] opacity-80">▾</span>
                  </button>
                  {mobileModeMenuOpen && (
                    <>
                      <div
                        className="fixed inset-0 z-[80]"
                        onClick={() => setMobileModeMenuOpen(false)}
                      />
                      <div
                        className="absolute right-0 top-9 z-[90] w-44 rounded-2xl border p-1.5 shadow-2xl space-y-1"
                      style={{
                        backgroundColor: "var(--bg-surface-strong)",
                        borderColor: "var(--border-subtle)",
                      }}
                    >
                      {(
                        [
                          { id: "LISTEN_AND_READ", icon: "CC", label: t("Subtitles", "Phụ đề") },
                          { id: "LISTEN_AND_REPEAT", icon: "🎤", label: "Shadow" },
                          { id: "DICTATION", icon: "⌨️", label: t("Dictation", "Chính tả") },
                          { id: "FILL_BLANKS", icon: "✏️", label: t("Fill Blanks", "Điền từ") },
                        ] as const
                      ).map((tab) => {
                        const active = mode === tab.id;
                        return (
                          <button
                            key={tab.id}
                            type="button"
                            onClick={() => {
                              setMode(tab.id);
                              setMobileModeMenuOpen(false);
                              setCheckResult(null);
                              setHintText(null);
                              setDictationText("");
                              setBlankAnswers({});
                              setVerifiedBlanks({});
                              setRevealedBlanks({});
                            }}
                            className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-[12.5px] font-bold transition"
                            style={{
                              backgroundColor: active ? "var(--brand-primary-soft)" : "transparent",
                              color: active ? "var(--brand-primary-text)" : "var(--text-primary)",
                            }}
                          >
                            <span className="flex items-center gap-2">
                              <span>{tab.icon}</span>
                              <span>{tab.label}</span>
                            </span>
                            {active && <span>✓</span>}
                          </button>
                        );
                      })}
                      </div>
                    </>
                  )}
                </div>

                {/* Compact Mobile Audio Settings Popover (⚙️) — holds Speed, VI, Loop, Auto-next */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => {
                      setMobileControlsSettingsOpen((v) => !v);
                      setMobileModeMenuOpen(false);
                    }}
                    className="h-8 min-w-[32px] inline-flex items-center justify-center gap-1 px-2 rounded-lg border font-bold transition"
                    style={{
                      backgroundColor:
                        mobileControlsSettingsOpen || playbackRate !== 1 || loopSentence
                          ? "var(--brand-primary-soft)"
                          : "var(--bg-canvas)",
                      borderColor:
                        mobileControlsSettingsOpen || playbackRate !== 1 || loopSentence
                          ? "var(--brand-primary)"
                          : "var(--border-subtle)",
                      color:
                        mobileControlsSettingsOpen || playbackRate !== 1 || loopSentence
                          ? "var(--brand-primary-text)"
                          : "var(--text-secondary)",
                    }}
                    aria-label={t("Playback settings", "Cài đặt phát")}
                  >
                    <span>⚙️</span>
                    {(playbackRate !== 1 || loopSentence) && (
                      <span
                        className="absolute -top-1 -right-1 h-2 w-2 rounded-full"
                        style={{ backgroundColor: "var(--brand-primary)" }}
                      />
                    )}
                  </button>

                  {mobileControlsSettingsOpen && (
                    <>
                      <div
                        className="fixed inset-0 z-[80]"
                        onClick={() => setMobileControlsSettingsOpen(false)}
                      />
                      <div
                        className="absolute right-0 top-9 z-[90] w-56 rounded-2xl border p-3 shadow-2xl space-y-2.5"
                      style={{
                        backgroundColor: "var(--bg-surface-strong)",
                        borderColor: "var(--border-subtle)",
                      }}
                    >
                      <div
                        className="flex items-center justify-between text-[12px] font-extrabold border-b pb-1.5"
                        style={{ borderColor: "var(--border-subtle)" }}
                      >
                        <span>{t("Playback Settings", "Cài đặt nghe")}</span>
                        <button
                          type="button"
                          onClick={() => setMobileControlsSettingsOpen(false)}
                          className="text-xs opacity-60 hover:opacity-100"
                        >
                          ✕
                        </button>
                      </div>

                      <div className="flex items-center justify-between text-[12px] font-semibold">
                        <span>{t("Speed", "Tốc độ")}</span>
                        <div className="flex items-center gap-1">
                          {[0.75, 1, 1.25, 1.5].map((r) => (
                            <button
                              key={r}
                              type="button"
                              onClick={() => setPlaybackRate(r)}
                              className="rounded-lg px-1.5 py-0.5 text-[11px] font-bold transition"
                              style={{
                                backgroundColor:
                                  playbackRate === r ? "var(--brand-primary)" : "var(--bg-elevated)",
                                color: playbackRate === r ? "#ffffff" : "var(--text-secondary)",
                              }}
                            >
                              {r}x
                            </button>
                          ))}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => setShowViTranslation((v) => !v)}
                        className="flex w-full items-center justify-between rounded-xl px-2 py-1.5 text-[12px] font-semibold transition hover:bg-black/5 dark:hover:bg-white/5"
                      >
                        <span>文A {t("Vietnamese", "Dịch tiếng Việt")}</span>
                        <span
                          className="rounded-full px-2 py-0.5 text-[10.5px] font-bold"
                          style={{
                            backgroundColor: showViTranslation
                              ? "var(--brand-primary-soft)"
                              : "var(--bg-elevated)",
                            color: showViTranslation
                              ? "var(--brand-primary-text)"
                              : "var(--text-muted)",
                          }}
                        >
                          {showViTranslation ? t("On", "Bật") : t("Off", "Tắt")}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          const next = !loopSentence;
                          setLoopSentence(next);
                          if (next) setAutoAdvance(false);
                        }}
                        className="flex w-full items-center justify-between rounded-xl px-2 py-1.5 text-[12px] font-semibold transition hover:bg-black/5 dark:hover:bg-white/5"
                      >
                        <span>🔁 {t("Loop sentence", "Lặp câu")}</span>
                        <span
                          className="rounded-full px-2 py-0.5 text-[10.5px] font-bold"
                          style={{
                            backgroundColor: loopSentence
                              ? "var(--brand-primary-soft)"
                              : "var(--bg-elevated)",
                            color: loopSentence
                              ? "var(--brand-primary-text)"
                              : "var(--text-muted)",
                          }}
                        >
                          {loopSentence ? t("On", "Bật") : t("Off", "Tắt")}
                        </span>
                      </button>
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* Transport Controls (Desktop) */}
            <div className="hidden lg:flex flex-wrap items-center justify-between gap-2.5 pt-1">
              <div className="flex items-center gap-2">
                <button
                  onClick={togglePlayPause}
                  className="px-4 py-2 rounded-xl font-semibold text-[13.5px] inline-flex items-center gap-2 transition-opacity hover:opacity-90"
                  style={{ backgroundColor: "var(--brand-primary-action)", color: "#FFFFFF" }}
                  title="Space"
                >
                  {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                  <span>{isPlaying ? t("Pause", "Tạm dừng") : t("Play", "Phát câu")}</span>
                </button>

                <button
                  onClick={repeatCurrentSentence}
                  className="px-3.5 py-2 rounded-xl border text-[13px] font-medium inline-flex items-center gap-1.5"
                  style={{ borderColor: "var(--border-subtle)" }}
                  title={t("Repeat sentence (R)", "Nghe lại câu (R)")}
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>{t("Replay", "Phát lại")}</span>
                </button>

                <button
                  onClick={() => jumpToSentence(Math.max(0, currentIdx - 1), true)}
                  disabled={currentIdx === 0}
                  className="p-2 rounded-xl border disabled:opacity-40"
                  style={{ borderColor: "var(--border-subtle)" }}
                  title={t("Previous sentence", "Câu trước")}
                >
                  <SkipBack className="w-4 h-4" />
                </button>

                <button
                  onClick={() => jumpToSentence(Math.min(sentences.length - 1, currentIdx + 1), true)}
                  disabled={currentIdx >= sentences.length - 1}
                  className="p-2 rounded-xl border disabled:opacity-40"
                  style={{ borderColor: "var(--border-subtle)" }}
                  title={t("Next sentence", "Câu tiếp theo")}
                >
                  <SkipForward className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-center gap-2.5 text-[12.5px]">
                <select
                  value={playbackRate}
                  onChange={(e) => setPlaybackRate(Number(e.target.value))}
                  className="px-2.5 py-1.5 rounded-xl border font-medium"
                  style={{ backgroundColor: "var(--bg-canvas)", borderColor: "var(--border-subtle)" }}
                >
                  {[0.5, 0.75, 1, 1.25, 1.5, 2].map((r) => (
                    <option key={r} value={r}>
                      {r}x
                    </option>
                  ))}
                </select>
                <label className="flex items-center gap-1.5 cursor-pointer select-none" style={{ color: "var(--text-secondary)" }}>
                  <input
                    type="checkbox"
                    checked={loopSentence}
                    onChange={(e) => {
                      const next = e.target.checked;
                      setLoopSentence(next);
                      if (next) setAutoAdvance(false);
                    }}
                  />
                  <span>{t("Loop", "Lặp câu")}</span>
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer select-none" style={{ color: "var(--text-secondary)" }}>
                  <input
                    type="checkbox"
                    checked={autoAdvance}
                    onChange={(e) => {
                      const next = e.target.checked;
                      setAutoAdvance(next);
                      if (next) setLoopSentence(false);
                    }}
                  />
                  <span>{t("Auto-next", "Tự chuyển")}</span>
                </label>
              </div>
            </div>
          </div>

          {/* Mobile Pinned "Về giữa" Focus Bar — lives inside sticky header so it is NEVER clipped under controls */}
          {mode === "LISTEN_AND_READ" && userScrolledAway && activeSentence && (
            <div className="md:hidden px-2.5 pt-1 pb-0.5">
              <button
                type="button"
                onClick={() => {
                  isUserScrollingRef.current = false;
                  setUserScrolledAway(false);
                  scrollToCenterActive("smooth");
                }}
                className="w-full flex items-center justify-between gap-2.5 px-3 py-2 rounded-xl border text-left transition hover:opacity-95 shadow-sm"
                style={{
                  backgroundColor: "var(--brand-primary-soft)",
                  borderColor: "var(--brand-primary)",
                }}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="h-2 w-2 rounded-full shrink-0 animate-pulse"
                    style={{ backgroundColor: "var(--brand-primary-action)" }}
                  />
                  <span className="text-[12.5px] font-bold truncate" style={{ color: "var(--text-primary)" }}>
                    {activeSentence.tokens.map((tok) => tok.display ?? "").join(" ")}
                  </span>
                </div>
                <span
                  className="text-[11px] font-extrabold shrink-0 rounded-full px-2.5 py-0.5"
                  style={{
                    backgroundColor: "var(--brand-primary-action)",
                    color: "#ffffff",
                  }}
                >
                  {t("Center", "Về giữa")}
                </span>
              </button>
            </div>
          )}

          {/* Mode Pill Bar right below Video (Desktop/Tablet only — Mobile uses sleek dropdown next to 1x) */}
          <div className="hidden md:block space-y-2.5 px-2.5 lg:px-0">
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar sm:flex-wrap sm:gap-2">
              {(
                [
                  { id: "LISTEN_AND_READ", icon: "CC", label: t("Subtitles", "Phụ đề") },
                  { id: "LISTEN_AND_REPEAT", icon: "🎤", label: "Shadow" },
                  { id: "DICTATION", icon: "⌨️", label: t("Dictation", "Chính tả") },
                  { id: "FILL_BLANKS", icon: "✏️", label: t("Fill Blanks", "Điền từ") },
                ] as const
              ).map((tab) => {
                const active = mode === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setMode(tab.id);
                      resetInteraction();
                    }}
                    className="px-1.5 py-1.5 sm:px-3.5 sm:py-2 rounded-full border text-[11px] sm:text-[13px] font-semibold inline-flex items-center justify-center gap-1 sm:gap-1.5 min-w-0 transition-all"
                    style={{
                      backgroundColor: active ? "var(--brand-primary-soft)" : "var(--bg-surface)",
                      borderColor: active ? "var(--brand-primary)" : "var(--border-subtle)",
                      color: active ? "var(--brand-primary-text)" : "var(--text-secondary)",
                    }}
                  >
                    <span className="text-[10.5px] sm:text-[11px] font-extrabold opacity-85 shrink-0">{tab.icon}</span>
                    <span className="truncate">{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
          </div>

          <div className="space-y-2.5 px-2 md:px-0 empty:hidden">
            {mode === "LISTEN_AND_READ" && subtitleLayout === "bottom" && (
              <div className="luma-card !border-0 !bg-transparent !shadow-none !rounded-none p-0 md:!border md:!bg-[var(--bg-card)] md:!shadow-[var(--shadow-soft)] md:!rounded-[22px] md:p-4 space-y-2.5 md:space-y-3">
                <div className="hidden md:flex items-center justify-between gap-2 px-1">
                  <div className="text-[13px] font-bold" style={{ color: "var(--text-secondary)" }}>
                    {currentIdx + 1}/{sentences.length}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setLoopSentence((v) => !v)}
                      className="px-2.5 py-1.5 rounded-xl border text-[12px] font-semibold inline-flex items-center gap-1 transition"
                      style={{
                        backgroundColor: loopSentence ? "var(--brand-primary-soft)" : "var(--bg-canvas)",
                        borderColor: loopSentence ? "var(--brand-primary)" : "var(--border-subtle)",
                        color: loopSentence ? "var(--brand-primary-text)" : "var(--text-secondary)",
                      }}
                      title={t("Loop current sentence", "Lặp lại câu hiện tại")}
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowViTranslation((v) => !v)}
                      className="px-2.5 py-1.5 rounded-xl border text-[12px] font-semibold transition"
                      style={{
                        backgroundColor: showViTranslation ? "var(--brand-primary-soft)" : "var(--bg-canvas)",
                        borderColor: showViTranslation ? "var(--brand-primary)" : "var(--border-subtle)",
                        color: showViTranslation ? "var(--brand-primary-text)" : "var(--text-secondary)",
                      }}
                      title={t("Toggle Vietnamese translation", "Bật/tắt dịch tiếng Việt")}
                    >
                      文A
                    </button>
                  </div>
                </div>

                {/* Pinned Active Subtitle Focus Bar when user scrolls away (Desktop/Tablet) */}
                {userScrolledAway && activeSentence && (
                  <button
                    type="button"
                    onClick={() => {
                      isUserScrollingRef.current = false;
                      setUserScrolledAway(false);
                      scrollToCenterActive("smooth");
                    }}
                    className="hidden md:flex w-full items-center justify-between gap-2.5 px-3 py-2 rounded-xl border text-left transition hover:opacity-95 shadow-sm"
                    style={{
                      backgroundColor: "var(--brand-primary-soft)",
                      borderColor: "var(--brand-primary)",
                    }}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="h-2 w-2 rounded-full shrink-0 animate-pulse"
                        style={{ backgroundColor: "var(--brand-primary-action)" }}
                      />
                      <span className="text-[12.5px] font-bold truncate" style={{ color: "var(--text-primary)" }}>
                        {activeSentence.tokens.map((tok) => tok.display ?? "").join(" ")}
                      </span>
                    </div>
                    <span
                      className="text-[11px] font-extrabold shrink-0 rounded-full px-2 py-0.5"
                      style={{
                        backgroundColor: "var(--brand-primary-action)",
                        color: "#ffffff",
                      }}
                    >
                      {t("Center", "Về giữa")}
                    </span>
                  </button>
                )}

                <div
                  ref={subtitleContainerRef}
                  onScroll={handleSubtitleScroll}
                  className="max-h-[46vh] sm:max-h-[52vh] overflow-y-auto luma-lyrics-scroll space-y-1.5 pt-1 pb-24 pr-1"
                >
                  {sentences.map((s, idx) => {
                    const isCurrent = idx === currentIdx;
                    const mm = s.startMs !== null ? Math.floor(s.startMs / 60000) : 0;
                    const ss = s.startMs !== null ? Math.floor((s.startMs % 60000) / 1000) : 0;
                    const ts = `${String(mm).padStart(2, "0")}:${String(ss).padStart(2, "0")}`;
                    return (
                      <div
                        key={s.sentenceId}
                        ref={(el) => {
                          subtitleRowRefs.current[idx] = el;
                        }}
                        onClick={() => {
                          isUserScrollingRef.current = false;
                          setUserScrolledAway(false);
                          jumpToSentence(idx, true);
                        }}
                        className={`flex gap-2.5 px-3 py-2.5 rounded-xl border border-l-[3px] cursor-pointer transition-all duration-500 ease-out ${
                          isCurrent
                            ? "opacity-100 shadow-sm translate-x-0.5"
                            : "opacity-80 hover:opacity-100"
                        }`}
                        style={{
                          backgroundColor: isCurrent ? "var(--brand-primary-soft)" : "transparent",
                          borderColor: isCurrent ? "var(--brand-primary)" : "transparent",
                          borderLeftColor: isCurrent ? "var(--brand-primary)" : "transparent",
                        }}
                      >
                        <span
                          className="text-[12px] font-mono font-semibold shrink-0 pt-0.5"
                          style={{
                            color: isCurrent ? "var(--brand-primary-text)" : "var(--text-muted)",
                          }}
                        >
                          {ts}
                        </span>
                        <div className="space-y-1 min-w-0 flex-1">
                          <div
                            className="text-[13px] leading-snug flex flex-wrap gap-x-1 gap-y-0.5"
                            style={{
                              fontWeight: isCurrent ? 600 : 500,
                              color: isCurrent ? "var(--text-primary)" : "var(--text-secondary)",
                            }}
                          >
                            {s.tokens.map((tok, tIdx) => {
                              const prevText = tIdx > 0 ? (s.tokens[tIdx - 1]?.display ?? "") : "";
                              const shouldBreak =
                                s.tokens.length > 14 &&
                                tIdx > 0 &&
                                (/[.,!?;]$/.test(prevText) || (tIdx % 10 === 0 && s.tokens.length - tIdx > 3));
                              return (
                                <span key={tok.wordIndex} className="contents">
                                  {shouldBreak && <span className="basis-full h-0" aria-hidden="true" />}
                                  <span
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      if (tok.display) handleLookupWord(tok.display, s);
                                    }}
                                    className="hover:underline rounded"
                                  >
                                    {tok.display}
                                  </span>
                                </span>
                              );
                            })}
                          </div>
                          {(() => {
                            const vi = (s.viText || autoViTranslations[s.sentenceId] || "").trim();
                            const en = s.tokens.map((tItem) => tItem.display ?? "").filter(Boolean).join(" ").trim();
                            if (!showViTranslation || !vi || vi.toLowerCase() === en.toLowerCase()) return null;
                            return (
                              <div
                                className="text-[13px] leading-snug"
                                style={{ color: "var(--text-muted)" }}
                              >
                                {vi}
                              </div>
                            );
                          })()}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Exercise Interaction Card (for Shadowing, Dictation, Fill Blanks) */}
          {activeSentence && mode !== "LISTEN_AND_READ" && (
            <div className="luma-card p-5 md:p-6 space-y-4">
              {mode === "FILL_BLANKS" && (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-end gap-2.5 leading-loose text-[15.5px]">
                    {activeSentence.tokens.map((tok) => {
                      if (!tok.isBlank && tok.display) {
                        return (
                          <span
                            key={tok.wordIndex}
                            onClick={() => handleLookupWord(tok.display!, activeSentence)}
                            onDoubleClick={() => handleLookupWord(tok.display!, activeSentence)}
                            className="cursor-pointer rounded-md px-1 py-0.5 hover:underline transition-colors"
                            title={t("Click to view meaning & save", "Bấm để xem nghĩa & lưu từ")}
                          >
                            {tok.display}
                          </span>
                        );
                      }
                      if (!tok.isBlank) {
                        return <span key={tok.wordIndex}>{tok.display}</span>;
                      }
                      const key = String(tok.wordIndex);
                      const result = checkResult?.blankResults[key];
                      const isWordGreen = Boolean(verifiedBlanks[key] || result?.correct);
                      const isWordRevealed = Boolean(revealedBlanks[key]);
                      const blankList = activeSentence.blanks;
                      const posInBlanks = blankList.findIndex((b) => b.wordIndex === tok.wordIndex);
                      const targetLen = blankList[posInBlanks]?.charLength ?? 3;
                      const currentVal = blankAnswers[key] ?? "";
                      return (
                        <div key={key} className="inline-flex flex-col items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              if (isWordGreen || isWordRevealed) {
                                if (currentVal.trim()) {
                                  handleLookupWord(currentVal.trim(), activeSentence);
                                }
                              } else {
                                void handleRevealSingleWord(tok.wordIndex);
                              }
                            }}
                            className="p-0.5 rounded opacity-65 hover:opacity-100 transition-opacity"
                            style={{ color: "var(--text-muted)" }}
                            title={
                              isWordGreen || isWordRevealed
                                ? t("Look up this word", "Tra nghĩa từ này")
                                : t("Reveal this word", "Hiện từ này")
                            }
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <input
                            ref={(el) => {
                              blankInputRefs.current[key] = el;
                            }}
                            type="text"
                            value={currentVal}
                            onDoubleClick={() => {
                              if ((isWordGreen || isWordRevealed) && currentVal.trim()) {
                                handleLookupWord(currentVal.trim(), activeSentence);
                              }
                            }}
                            onChange={(e) => {
                              const cleaned = e.target.value.replace(/\s+/g, "");
                              setBlankAnswers((prev) => ({
                                ...prev,
                                [key]: cleaned,
                              }));
                              if (verifiedBlanks[key]) {
                                setVerifiedBlanks((prev) => ({ ...prev, [key]: false }));
                              }
                              if (revealedBlanks[key]) {
                                setRevealedBlanks((prev) => ({ ...prev, [key]: false }));
                              }
                              if (cleaned.length >= Math.max(2, targetLen - 1)) {
                                void verifySingleWord(tok.wordIndex, cleaned, posInBlanks);
                              }
                            }}
                            onKeyDown={(e) => {
                              if (e.key === " " || e.code === "Space") {
                                e.preventDefault();
                                void verifySingleWord(tok.wordIndex, currentVal, posInBlanks);
                                const nextBlank = blankList[posInBlanks + 1];
                                if (nextBlank) {
                                  blankInputRefs.current[String(nextBlank.wordIndex)]?.focus();
                                }
                              } else if (
                                e.key === "Backspace" &&
                                !currentVal &&
                                posInBlanks > 0
                              ) {
                                e.preventDefault();
                                const prevBlank = blankList[posInBlanks - 1];
                                if (prevBlank) {
                                  blankInputRefs.current[String(prevBlank.wordIndex)]?.focus();
                                }
                              } else if (e.key === "Enter") {
                                e.preventDefault();
                                checkMutation.mutate(false);
                              }
                            }}
                            placeholder="••••"
                            className="px-2.5 py-1.5 rounded-xl border text-[14px] w-28 outline-none transition-colors text-center font-medium"
                            style={{
                              backgroundColor: isWordGreen
                                ? "var(--status-success-soft)"
                                : isWordRevealed
                                  ? "var(--accent-warm-soft)"
                                  : "var(--bg-canvas)",
                              color: isWordGreen
                                ? "var(--status-success-text)"
                                : isWordRevealed
                                  ? "var(--accent-warm-text)"
                                  : "inherit",
                              borderColor: isWordGreen
                                ? "var(--status-success)"
                                : isWordRevealed
                                  ? "var(--accent-warm)"
                                  : result && !result.correct
                                    ? "var(--status-error)"
                                    : "var(--border-strong)",
                            }}
                          />
                        </div>
                      );
                    })}
                  </div>
                  <div className="text-[12px]" style={{ color: "var(--text-muted)" }}>
                    {t(
                      "Tip: Click the eye icon to reveal a word, click/double-click any word to see its meaning & save it.",
                      "Mẹo: Bấm con mắt để hiện từ chưa biết · Bấm/double-click vào từ bất kỳ để xem nghĩa & lưu từ vựng.",
                    )}
                  </div>
                </div>
              )}

              {mode === "DICTATION" && (
                <textarea
                  rows={3}
                  value={dictationText}
                  onChange={(e) => setDictationText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      if (dictationText.trim() && !checkMutation.isPending) {
                        checkMutation.mutate(false);
                      }
                    }
                  }}
                  placeholder={t(
                    "Type the full sentence you hear... (Enter to check, Shift+Enter for new line)",
                    "Gõ lại toàn bộ câu bạn nghe được... (Nhấn Enter để kiểm tra)",
                  )}
                  className="w-full p-3.5 rounded-xl border text-[14.5px] outline-none"
                  style={{
                    backgroundColor: "var(--bg-canvas)",
                    borderColor: "var(--border-subtle)",
                  }}
                />
              )}

              {(mode === "FILL_BLANKS" || mode === "DICTATION") &&
                (Boolean(completedSentences[activeSentence.sentenceId]) || checkResult?.isCorrect) &&
                (activeSentence.viText || autoViTranslations[activeSentence.sentenceId]) && (
                  <div
                    className="rounded-xl border px-3.5 py-2.5 text-[13.5px] leading-relaxed flex items-start gap-2"
                    style={{
                      backgroundColor: "var(--status-success-soft)",
                      borderColor: "var(--status-success)",
                      color: "var(--status-success-text)",
                    }}
                  >
                    <span className="font-bold shrink-0">✓</span>
                    <div>
                      <span className="font-semibold mr-1.5">
                        {t("Vietnamese:", "Nghĩa tiếng Việt:")}
                      </span>
                      <span>
                        {activeSentence.viText || autoViTranslations[activeSentence.sentenceId]}
                      </span>
                    </div>
                  </div>
                )}

              {mode === "LISTEN_AND_REPEAT" && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[12px] font-semibold" style={{ color: "var(--text-muted)" }}>
                      {t("Listen to the sentence, then tap Mic to shadow:", "Nghe câu mẫu rồi bấm Micro để nói nhại theo:")}
                    </span>
                    <ShadowingButton
                      sentenceText={activeSentence.tokens.map((tok) => tok.display ?? "").join(" ")}
                      t={t}
                    />
                  </div>
                  <div
                    className="p-4 rounded-xl text-[15.5px] leading-relaxed flex flex-wrap gap-x-1.5"
                    style={{ backgroundColor: "var(--bg-elevated)" }}
                  >
                  {activeSentence.tokens.map((tok) => (
                    <span
                      key={tok.wordIndex}
                      onClick={() => tok.display && handleLookupWord(tok.display, activeSentence)}
                      onDoubleClick={() =>
                        tok.display && handleLookupWord(tok.display, activeSentence)
                      }
                      className="cursor-pointer hover:underline rounded px-0.5"
                    >
                      {tok.display}
                    </span>
                  ))}
                  </div>
                </div>
              )}

              {hintText && (
                <div
                  className="px-3.5 py-2 rounded-xl text-[13px]"
                  style={{
                    backgroundColor: "var(--accent-warm-soft)",
                    color: "var(--accent-warm-text)",
                  }}
                >
                  {t("Hint", "Gợi ý")}: {hintText}
                </div>
              )}

              {checkResult && (
                <div
                  className="p-4 rounded-xl space-y-1.5 text-[13.5px]"
                  style={{
                    backgroundColor: checkResult.isCorrect
                      ? "var(--status-success-soft)"
                      : "var(--status-error-soft)",
                    color: checkResult.isCorrect
                      ? "var(--status-success-text)"
                      : "var(--status-error-text)",
                  }}
                >
                  <div className="font-semibold flex items-center gap-1.5">
                    {checkResult.isCorrect ? <Check className="w-4 h-4" /> : <X className="w-4 h-4" />}
                    <span>
                      {t("Accuracy", "Độ chính xác")}: {checkResult.accuracyPercent}%
                    </span>
                  </div>
                  <div>{checkResult.expectedSentence}</div>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2 pt-1">
                {(mode === "FILL_BLANKS" || mode === "DICTATION") && (
                  <>
                    <button
                      onClick={() => checkMutation.mutate(false)}
                      disabled={checkMutation.isPending}
                      className="px-4 py-2 rounded-xl font-semibold text-[13px] inline-flex items-center gap-1.5"
                      style={{ backgroundColor: "var(--brand-primary-action)", color: "#FFFFFF" }}
                    >
                      <Check className="w-4 h-4" />
                      <span>{t("Check", "Kiểm tra")}</span>
                    </button>
                    <button
                      onClick={() => hintMutation.mutate()}
                      className="px-3 py-2 rounded-xl border text-[13px] inline-flex items-center gap-1.5"
                      style={{ borderColor: "var(--border-subtle)" }}
                    >
                      <HelpCircle className="w-4 h-4" />
                      <span>{t("Hint", "Gợi ý")}</span>
                    </button>
                    <button
                      onClick={() => checkMutation.mutate(true)}
                      className="px-3 py-2 rounded-xl border text-[13px] inline-flex items-center gap-1.5"
                      style={{ borderColor: "var(--border-subtle)" }}
                    >
                      <Eye className="w-4 h-4" />
                      <span>{t("Reveal all", "Hiện tất cả")}</span>
                    </button>
                  </>
                )}
                {currentIdx < sentences.length - 1 && (
                  <button
                    onClick={() => jumpToSentence(currentIdx + 1, true)}
                    className="px-4 py-2 rounded-xl font-semibold text-[13px] inline-flex items-center gap-1.5 ml-auto"
                    style={{
                      backgroundColor: "var(--brand-primary-soft)",
                      color: "var(--brand-primary-text)",
                    }}
                  >
                    <span>{t("Next Sentence", "Tiếp theo")}</span>
                    <SkipForward className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* RIGHT COLUMN: Synced Subtitles (when layout === "side") OR Transcript Panel (in Exercise modes) */}
        {mode === "LISTEN_AND_READ" && subtitleLayout === "side" && (
          <aside className="md:col-span-5 luma-card !border-0 !bg-transparent !shadow-none !rounded-none px-2 py-1 md:!border md:!bg-[var(--bg-card)] md:!shadow-[var(--shadow-soft)] md:!rounded-[22px] md:p-4 flex flex-col gap-2.5 h-[calc(100dvh-318px)] min-h-[260px] md:sticky md:top-3 md:h-[calc(100vh-24px)]">
            <div className="hidden md:flex items-center justify-between gap-2 px-1">
              <div className="text-[13px] font-bold" style={{ color: "var(--text-secondary)" }}>
                {t("Subtitles", "Phụ đề")} · {currentIdx + 1}/{sentences.length}
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setLoopSentence((v) => !v)}
                  className="px-2.5 py-1.5 rounded-xl border text-[12px] font-semibold inline-flex items-center gap-1 transition"
                  style={{
                    backgroundColor: loopSentence ? "var(--brand-primary-soft)" : "var(--bg-canvas)",
                    borderColor: loopSentence ? "var(--brand-primary)" : "var(--border-subtle)",
                    color: loopSentence ? "var(--brand-primary-text)" : "var(--text-secondary)",
                  }}
                  title={t("Loop current sentence", "Lặp lại câu hiện tại")}
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setShowViTranslation((v) => !v)}
                  className="px-2.5 py-1.5 rounded-xl border text-[12px] font-semibold transition"
                  style={{
                    backgroundColor: showViTranslation ? "var(--brand-primary-soft)" : "var(--bg-canvas)",
                    borderColor: showViTranslation ? "var(--brand-primary)" : "var(--border-subtle)",
                    color: showViTranslation ? "var(--brand-primary-text)" : "var(--text-secondary)",
                  }}
                  title={t("Toggle Vietnamese translation", "Bật/tắt dịch tiếng Việt")}
                >
                  文A
                </button>
              </div>
            </div>

            {/* Pinned Active Subtitle Focus Bar when user scrolls away (Desktop/Tablet) */}
            {userScrolledAway && activeSentence && (
              <button
                type="button"
                onClick={() => {
                  isUserScrollingRef.current = false;
                  setUserScrolledAway(false);
                  scrollToCenterActive("smooth");
                }}
                className="hidden md:flex w-full shrink-0 items-center justify-between gap-2.5 px-3 py-2 rounded-xl border text-left transition hover:opacity-95 shadow-sm"
                style={{
                  backgroundColor: "var(--brand-primary-soft)",
                  borderColor: "var(--brand-primary)",
                }}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="h-2 w-2 rounded-full shrink-0 animate-pulse"
                    style={{ backgroundColor: "var(--brand-primary-action)" }}
                  />
                  <span className="text-[12.5px] font-bold truncate" style={{ color: "var(--text-primary)" }}>
                    {activeSentence.tokens.map((tok) => tok.display ?? "").join(" ")}
                  </span>
                </div>
                <span
                  className="text-[11px] font-extrabold shrink-0 rounded-full px-2 py-0.5"
                  style={{
                    backgroundColor: "var(--brand-primary-action)",
                    color: "#ffffff",
                  }}
                >
                  {t("Center", "Về giữa")}
                </span>
              </button>
            )}

            <div
              ref={subtitleContainerRef}
              onScroll={handleSubtitleScroll}
              className="flex-1 min-h-0 overflow-y-auto luma-lyrics-scroll space-y-2 pt-1 pb-24 pr-1"
            >
              {sentences.map((s, idx) => {
                const isCurrent = idx === currentIdx;
                const mm = s.startMs !== null ? Math.floor(s.startMs / 60000) : 0;
                const ss = s.startMs !== null ? Math.floor((s.startMs % 60000) / 1000) : 0;
                const ts = `${String(mm).padStart(2, "0")}:${String(ss).padStart(2, "0")}`;
                return (
                  <div
                    key={s.sentenceId}
                    ref={(el) => {
                      subtitleRowRefs.current[idx] = el;
                    }}
                    onClick={() => {
                      isUserScrollingRef.current = false;
                      setUserScrolledAway(false);
                      jumpToSentence(idx, true);
                    }}
                    className={`flex gap-3 p-3.5 rounded-2xl border border-l-[3px] cursor-pointer transition-all duration-500 ease-out ${
                      isCurrent
                        ? "opacity-100 shadow-sm translate-x-0.5"
                        : "opacity-80 hover:opacity-100"
                    }`}
                    style={{
                      backgroundColor: isCurrent ? "var(--brand-primary-soft)" : "var(--bg-canvas)",
                      borderColor: isCurrent ? "var(--brand-primary)" : "var(--border-subtle)",
                      borderLeftColor: isCurrent ? "var(--brand-primary)" : "transparent",
                    }}
                  >
                    <span
                      className="text-[12px] font-mono font-semibold shrink-0 pt-0.5"
                      style={{
                        color: isCurrent ? "var(--brand-primary-text)" : "var(--text-muted)",
                      }}
                    >
                      {ts}
                    </span>
                    <div className="space-y-1 min-w-0 flex-1">
                      <div
                        className="text-[13px] leading-snug flex flex-wrap gap-x-1 gap-y-0.5"
                        style={{
                          fontWeight: isCurrent ? 600 : 500,
                          color: isCurrent ? "var(--text-primary)" : "var(--text-secondary)",
                        }}
                      >
                        {s.tokens.map((tok) => {
                          return (
                            <span key={tok.wordIndex} className="contents">
                              <span
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (tok.display) handleLookupWord(tok.display, s);
                                }}
                                className="hover:underline rounded"
                              >
                                {tok.display}
                              </span>
                            </span>
                          );
                        })}
                      </div>
                      {(() => {
                        const vi = (s.viText || autoViTranslations[s.sentenceId] || "").trim();
                        const en = s.tokens.map((tItem) => tItem.display ?? "").filter(Boolean).join(" ").trim();
                        if (!showViTranslation || !vi || vi.toLowerCase() === en.toLowerCase()) return null;
                        return (
                          <div
                            className="text-[12.5px] leading-snug"
                            style={{ color: "var(--text-muted)" }}
                          >
                            {vi}
                          </div>
                        );
                      })()}
                    </div>
                  </div>
                );
              })}
            </div>
          </aside>
        )}

        {/* Mobile Transcript Drawer Trigger Bar (< md only, in exercise modes) */}
        {mode !== "LISTEN_AND_READ" && (
          <div className="md:hidden">
            <button
              type="button"
              onClick={() => setMobileTranscriptOpen(true)}
              className="luma-card w-full flex items-center justify-between px-4 py-3 text-[13px] font-bold transition active:scale-[0.99]"
              style={{ color: "var(--text-primary)" }}
            >
              <span className="flex items-center gap-2">
                <span>📄 {t("Transcript", "Lời thoại")}</span>
                <span
                  className="rounded-full px-2 py-0.5 text-[11px] font-bold"
                  style={{
                    backgroundColor: "var(--brand-primary-soft)",
                    color: "var(--brand-primary-text)",
                  }}
                >
                  {solvedCount}/{sentences.length} · {progressPct}%
                </span>
              </span>
              <span className="text-[12px] font-bold" style={{ color: "var(--brand-primary-text)" }}>
                {t("Open ⌃", "Mở ⌃")}
              </span>
            </button>
          </div>
        )}

        {/* RIGHT COLUMN (4/12 on md+): Transcript Panel (or Bottom Sheet on Mobile when opened) */}
        {mode !== "LISTEN_AND_READ" && (
        <>
        {mobileTranscriptOpen && (
          <div
            className="hidden md:block fixed inset-0 z-[95] bg-black/45 backdrop-blur-[1px]"
            onClick={() => setMobileTranscriptOpen(false)}
          />
        )}
        <aside
          className={
            mobileTranscriptOpen
              ? "fixed inset-x-0 bottom-0 z-[100] h-[68vh] rounded-t-3xl border-t p-4 flex flex-col gap-3 shadow-2xl md:inset-y-4 md:right-4 md:left-auto md:w-[400px] md:h-auto md:rounded-2xl md:border min-h-0"
              : "hidden"
          }
          style={
            mobileTranscriptOpen
              ? {
                  backgroundColor: "var(--bg-surface-strong)",
                  borderColor: "var(--border-subtle)",
                }
              : undefined
          }
        >
          {mobileTranscriptOpen && (
            <div className="mx-auto h-1 w-10 rounded-full md:hidden" style={{ backgroundColor: "var(--border-subtle)" }} />
          )}
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="font-bold text-[15px]">{t("Transcript", "Lời thoại")}</h3>
              <div className="text-[11.5px]" style={{ color: "var(--text-muted)" }}>
                {solvedCount}/{sentences.length} {t("completed", "đã hoàn thành")} ({progressPct}%)
              </div>
            </div>
            <div className="flex items-center gap-1.5 text-[11.5px]">
              {mobileTranscriptOpen && (
                <button
                  type="button"
                  onClick={() => setMobileTranscriptOpen(false)}
                  className="px-2.5 py-1 rounded-lg border font-bold"
                  style={{ borderColor: "var(--border-subtle)", color: "var(--text-secondary)" }}
                >
                  ✕
                </button>
              )}
              <button
                onClick={() => setShowEnTranscript((v) => !v)}
                className="px-2.5 py-1 rounded-lg border font-semibold"
                style={{
                  borderColor: "var(--border-subtle)",
                  backgroundColor: showEnTranscript ? "var(--brand-primary-soft)" : "transparent",
                  color: showEnTranscript ? "var(--brand-primary-text)" : "var(--text-muted)",
                }}
              >
                EN
              </button>
              <button
                onClick={() => setShowViTranslation((v) => !v)}
                className="px-2.5 py-1 rounded-lg border font-semibold"
                style={{
                  borderColor: "var(--border-subtle)",
                  backgroundColor: showViTranslation ? "var(--brand-primary-soft)" : "transparent",
                  color: showViTranslation ? "var(--brand-primary-text)" : "var(--text-muted)",
                }}
              >
                VI
              </button>
            </div>
          </div>

          <div
            className="w-full h-1.5 rounded-full overflow-hidden"
            style={{ backgroundColor: "var(--bg-elevated)" }}
          >
            <div
              className="h-full transition-all duration-300"
              style={{
                width: `${progressPct}%`,
                backgroundColor: "var(--brand-primary-action)",
              }}
            />
          </div>

          <div
            ref={subtitleContainerRef}
            onScroll={handleSubtitleScroll}
            className="flex-1 max-h-[45vh] lg:max-h-none overflow-y-auto luma-lyrics-scroll space-y-2 pr-1 pb-24"
          >
            {sentences.map((s, idx) => {
              const isCurrent = idx === currentIdx;
              const isSolved = Boolean(completedSentences[s.sentenceId]);
              const hideTextForExercise =
                !showEnTranscript ||
                ((mode === "DICTATION" || mode === "FILL_BLANKS") &&
                  !isSolved &&
                  !(isCurrent && checkResult));
              return (
                <div
                  key={s.sentenceId}
                  ref={(el) => {
                    subtitleRowRefs.current[idx] = el;
                  }}
                  onClick={() => {
                    jumpToSentence(idx, true);
                    setMobileTranscriptOpen(false);
                  }}
                  className="w-full text-left p-3 rounded-xl border transition-colors space-y-1 cursor-pointer"
                  style={{
                    borderColor: isSolved
                      ? "var(--status-success)"
                      : isCurrent
                        ? "var(--brand-primary)"
                        : "var(--border-subtle)",
                    backgroundColor: isSolved
                      ? "var(--status-success-soft)"
                      : isCurrent
                        ? "var(--brand-primary-soft)"
                        : "var(--bg-canvas)",
                  }}
                >
                  <div
                    className="flex items-center justify-between text-[11px]"
                    style={{ color: isSolved ? "var(--status-success-text)" : "var(--text-muted)" }}
                  >
                    <div className="flex items-center gap-1.5">
                      <span className="font-semibold">#{idx + 1}</span>
                      {isSolved && (
                        <span
                          className="px-1.5 py-0.5 rounded-md text-[10px] font-bold"
                          style={{
                            backgroundColor: "var(--status-success)",
                            color: "#ffffff",
                          }}
                        >
                          ✓ {t("Done", "Đã xong")}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      {!hideTextForExercise && (
                        <ShadowingButton
                          sentenceText={s.tokens.map((tok) => tok.display ?? "").join(" ")}
                          t={t}
                        />
                      )}
                      {s.startMs !== null && <span>{(s.startMs / 1000).toFixed(1)}s</span>}
                    </div>
                  </div>
                  {hideTextForExercise ? (
                    <div className="text-[12.5px] tracking-wide" style={{ color: "var(--text-muted)" }}>
                      •••• •••• ••••• ••••
                    </div>
                  ) : isSolved && (mode === "DICTATION" || mode === "FILL_BLANKS") && solvedTexts[s.sentenceId] ? (
                    <div className="text-[13.5px] leading-relaxed font-medium" style={{ color: "var(--status-success-text)" }}>
                      ✓ {solvedTexts[s.sentenceId]}
                    </div>
                  ) : (
                    <div className="text-[13.5px] leading-relaxed flex flex-wrap gap-x-1">
                      {s.tokens.map((tok) => {
                        const wordActive =
                          isPlaying &&
                          tok.startMs !== null &&
                          tok.endMs !== null &&
                          currentTimeMs >= tok.startMs &&
                          currentTimeMs <= tok.endMs;
                        return (
                          <span
                            key={tok.wordIndex}
                            onClick={(e) => {
                              if (!tok.display) return;
                              e.stopPropagation();
                              handleLookupWord(tok.display, s);
                            }}
                            onDoubleClick={(e) => {
                              if (!tok.display) return;
                              e.stopPropagation();
                              handleLookupWord(tok.display, s);
                            }}
                            className={`rounded px-0.5 ${tok.display ? "hover:underline cursor-pointer" : ""}`}
                            style={{
                              backgroundColor: wordActive ? "var(--accent-warm)" : "transparent",
                              color: wordActive ? "#293C36" : "inherit",
                            }}
                          >
                            {tok.display ?? "____"}
                          </span>
                        );
                      })}
                      </div>
                  )}
                  {showViTranslation && s.viText && (
                    <div className="text-[12px]" style={{ color: "var(--text-secondary)" }}>
                      {s.viText}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </aside>
        </>
        )}
      </div>

      {/* Vocabulary Lookup Popup Modal (Native Bottom Sheet on mobile, centered card on desktop) */}
      {lookupModalOpen && (
        <div
          className="fixed inset-0 z-[120] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/50 backdrop-blur-sm"
          style={{ isolation: "isolate" }}
          onClick={() => setLookupModalOpen(false)}
        >
          <div
            className="luma-card w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl p-4 pb-6 sm:p-6 max-h-[78vh] overflow-y-auto space-y-3.5 sm:space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto h-1 w-10 rounded-full sm:hidden" style={{ backgroundColor: "var(--border-subtle)" }} />
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2">
                <div
                  className="w-8 h-8 rounded-xl flex items-center justify-center"
                  style={{
                    backgroundColor: "var(--brand-primary-soft)",
                    color: "var(--brand-primary-text)",
                  }}
                >
                  <Sparkles className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-[18px] leading-tight">
                    {lookupResult?.term ?? lookupTerm}
                  </h3>
                  {lookupResult && (
                    <div className="text-[12px]" style={{ color: "var(--text-muted)" }}>
                      {lookupResult.ipa ?? ""}{" "}
                      {lookupResult.partOfSpeech ? `· ${lookupResult.partOfSpeech}` : ""}
                      {lookupResult.cefrLevel ? ` · ${lookupResult.cefrLevel}` : ""}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => speakText(lookupResult?.term ?? lookupTerm)}
                  className="p-2 rounded-xl border"
                  style={{ borderColor: "var(--border-subtle)" }}
                  title={t("Pronounce", "Phát âm")}
                >
                  <Volume2 className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setLookupModalOpen(false)}
                  className="p-2 rounded-xl border"
                  style={{ borderColor: "var(--border-subtle)", color: "var(--text-muted)" }}
                  aria-label="Close"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {lookupMutation.isPending ? (
              <div className="py-6 flex items-center justify-center gap-2 text-[13.5px]" style={{ color: "var(--text-muted)" }}>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>{t("Looking up word meaning...", "Đang tra nghĩa từ vựng...")}</span>
              </div>
            ) : lookupResult ? (
              <div className="space-y-3">
                <div
                  className="p-3.5 rounded-xl space-y-1"
                  style={{ backgroundColor: "var(--brand-primary-soft)" }}
                >
                  <div className="text-[11px] font-semibold uppercase" style={{ color: "var(--brand-primary-text)" }}>
                    {t("Vietnamese Meaning", "Nghĩa tiếng Việt")}
                  </div>
                  <div className="text-[15px] font-bold" style={{ color: "var(--brand-primary-text)" }}>
                    {lookupResult.viMeaning}
                  </div>
                </div>

                <div className="text-[13.5px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                  {lookupResult.enDefinition}
                </div>

                {lookupResult.context?.originalSentence && (
                  <div
                    className="p-3 rounded-xl border text-[12.5px] italic"
                    style={{
                      backgroundColor: "var(--bg-canvas)",
                      borderColor: "var(--border-subtle)",
                      color: "var(--text-secondary)",
                    }}
                  >
                    “{lookupResult.context.originalSentence}”
                  </div>
                )}

                <button
                  disabled={lookupResult.alreadySaved || saveVocabMutation.isPending}
                  onClick={() => saveVocabMutation.mutate(lookupResult.vocabularyItemId)}
                  className="w-full py-2.5 px-4 rounded-xl font-semibold text-[13.5px] flex items-center justify-center gap-2 disabled:opacity-65"
                  style={{
                    backgroundColor: lookupResult.alreadySaved
                      ? "var(--status-success-soft)"
                      : "var(--brand-primary-action)",
                    color: lookupResult.alreadySaved ? "var(--status-success-text)" : "#FFFFFF",
                  }}
                >
                  <Bookmark className="w-4 h-4" />
                  <span>
                    {lookupResult.alreadySaved
                      ? t("Saved in My Vocabulary", "Đã có trong Từ vựng cần học")
                      : t("Add to My Vocabulary", "Thêm vào Từ vựng cần học")}
                  </span>
                </button>
              </div>
            ) : (
              <div className="text-[13px]" style={{ color: "var(--status-error-text)" }}>
                {t("Could not load word details.", "Không thể tải nghĩa từ vựng.")}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
