"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { CefrLevel, LiveCallModeDto } from "@english-learning/contracts";
import { apiClient } from "@/lib/api";
import { useAuthStore } from "@/stores/auth-store";

export type LiveCallState = "IDLE" | "LISTENING" | "THINKING" | "SPEAKING" | "MUTED";

export interface LiveTranscriptTurn {
  id: string;
  role: "user" | "assistant";
  text: string;
  viSubtitle?: string;
  correction?: string;
}

interface TtsSegment {
  text: string;
  lang: "en" | "vi";
  turnId: number;
}

interface UseLiveCallOptions {
  cefrLevel: CefrLevel;
  topic: string;
  mode: LiveCallModeDto;
  enVoice: string;
  speechRate: number;
  silenceMs: number;
  onToast?: (msg: string) => void;
  onSaved?: () => void;
}

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "") || "http://localhost:3001/api/v1";

function cleanSpokenText(raw: string): string {
  return raw
    .replace(/\[\/?(?:EN|VI|SUB_VI|FIX|SPEAK)\]/gi, "")
    .replace(/[*_`#]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function parseCompletedDisplay(raw: string): {
  spokenText: string;
  viSubtitle: string;
  correction: string;
} {
  const spokenParts: string[] = [];
  const tagRegex = /\[(EN|VI)\]([\s\S]*?)\[\/\1\]/gi;
  let match: RegExpExecArray | null;
  while ((match = tagRegex.exec(raw)) !== null) {
    const cleaned = cleanSpokenText(match[2] ?? "");
    if (cleaned) spokenParts.push(cleaned);
  }
  const subViMatch = /\[SUB_VI\]([\s\S]*?)\[\/SUB_VI\]/i.exec(raw);
  const fixMatch = /\[FIX\]([\s\S]*?)\[\/FIX\]/i.exec(raw);

  const spokenText =
    spokenParts.length > 0 ? spokenParts.join(" ") : cleanSpokenText(raw);

  return {
    spokenText,
    viSubtitle: subViMatch ? cleanSpokenText(subViMatch[1] ?? "") : "",
    correction: fixMatch ? cleanSpokenText(fixMatch[1] ?? "") : "",
  };
}

export function useLiveCall(options: UseLiveCallOptions) {
  const { onToast, onSaved } = options;

  const [callState, setCallState] = useState<LiveCallState>("IDLE");
  const [turns, setTurns] = useState<LiveTranscriptTurn[]>([]);
  const [liveAssistantDraft, setLiveAssistantDraft] = useState<string>("");
  const [micLevel, setMicLevel] = useState<number>(0);
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState<boolean>(false);

  const stateRef = useRef<LiveCallState>("IDLE");
  const turnsRef = useRef<LiveTranscriptTurn[]>([]);
  const turnIdRef = useRef<number>(0);
  const mutedRef = useRef<boolean>(false);
  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const vadTimerRef = useRef<number | null>(null);
  const callTimerRef = useRef<number | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const isRecordingRef = useRef<boolean>(false);
  const speechStartAtRef = useRef<number>(0);
  const lastVoiceAtRef = useRef<number>(0);
  const bargeInFramesRef = useRef<number>(0);
  const abortRef = useRef<AbortController | null>(null);
  const ttsQueueRef = useRef<TtsSegment[]>([]);
  const ttsPlayingRef = useRef<boolean>(false);
  const activeAudioRef = useRef<HTMLAudioElement | null>(null);
  const activeObjectUrlRef = useRef<string | null>(null);
  const callStartedAtRef = useRef<number>(0);

  // Keep latest options in refs so VAD loop never uses stale closures
  const optsRef = useRef(options);
  optsRef.current = options;

  const setSyncedState = useCallback((next: LiveCallState) => {
    stateRef.current = next;
    setCallState(next);
  }, []);

  const stopTtsPlayback = useCallback(() => {
    ttsQueueRef.current = [];
    ttsPlayingRef.current = false;
    if (activeAudioRef.current) {
      try {
        activeAudioRef.current.pause();
        activeAudioRef.current.src = "";
      } catch {
        // ignore
      }
      activeAudioRef.current = null;
    }
    if (activeObjectUrlRef.current) {
      URL.revokeObjectURL(activeObjectUrlRef.current);
      activeObjectUrlRef.current = null;
    }
  }, []);

  const interruptAi = useCallback(() => {
    turnIdRef.current += 1;
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
    stopTtsPlayback();
    setLiveAssistantDraft("");
    if (stateRef.current !== "IDLE" && !mutedRef.current) {
      setSyncedState("LISTENING");
    }
  }, [setSyncedState, stopTtsPlayback]);

  const pumpTtsQueue = useCallback(async () => {
    if (ttsPlayingRef.current) return;
    const next = ttsQueueRef.current.shift();
    if (!next) {
      if (stateRef.current === "SPEAKING" && !mutedRef.current) {
        setSyncedState("LISTENING");
      }
      return;
    }
    if (next.turnId !== turnIdRef.current) {
      void pumpTtsQueue();
      return;
    }

    ttsPlayingRef.current = true;
    setSyncedState("SPEAKING");

    try {
      const token = useAuthStore.getState().accessToken;
      const voice = next.lang === "vi" ? "vi-VN-HoaiMyNeural" : optsRef.current.enVoice;
      const res = await fetch(`${API_BASE}/reading/tts`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        credentials: "include",
        body: JSON.stringify({
          text: next.text,
          voice,
          rate: optsRef.current.speechRate,
        }),
      });

      if (!res.ok || next.turnId !== turnIdRef.current) {
        ttsPlayingRef.current = false;
        void pumpTtsQueue();
        return;
      }

      const blob = await res.blob();
      if (next.turnId !== turnIdRef.current) {
        ttsPlayingRef.current = false;
        return;
      }

      const url = URL.createObjectURL(blob);
      activeObjectUrlRef.current = url;
      const audio = new Audio(url);
      activeAudioRef.current = audio;

      await new Promise<void>((resolve) => {
        audio.onended = () => resolve();
        audio.onerror = () => resolve();
        audio.play().catch(() => resolve());
      });

      if (activeObjectUrlRef.current === url) {
        URL.revokeObjectURL(url);
        activeObjectUrlRef.current = null;
      }
      if (activeAudioRef.current === audio) {
        activeAudioRef.current = null;
      }
    } catch {
      // ignore audio errors
    } finally {
      ttsPlayingRef.current = false;
      if (next.turnId === turnIdRef.current) {
        void pumpTtsQueue();
      }
    }
  }, [setSyncedState]);

  const enqueueTts = useCallback(
    (text: string, lang: "en" | "vi", turnId: number) => {
      const cleaned = cleanSpokenText(text);
      if (!cleaned || turnId !== turnIdRef.current) return;
      ttsQueueRef.current.push({ text: cleaned, lang, turnId });
      void pumpTtsQueue();
    },
    [pumpTtsQueue],
  );

  const sendUserTranscript = useCallback(
    async (userText: string) => {
      const trimmed = userText.trim();
      if (!trimmed) {
        if (!mutedRef.current && stateRef.current !== "IDLE") {
          setSyncedState("LISTENING");
        }
        return;
      }

      const myTurnId = ++turnIdRef.current;
      const controller = new AbortController();
      abortRef.current = controller;

      const userTurn: LiveTranscriptTurn = {
        id: `u-${Date.now()}`,
        role: "user",
        text: trimmed,
      };
      const updatedTurns = [...turnsRef.current, userTurn];
      turnsRef.current = updatedTurns;
      setTurns(updatedTurns);
      setSyncedState("THINKING");
      setLiveAssistantDraft("");
      setErrorMsg(null);

      let rawAccumulated = "";
      let consumedOffset = 0;

      try {
        await apiClient.streamLiveTurn(
          {
            userMessage: trimmed,
            cefrLevel: optsRef.current.cefrLevel,
            topic: optsRef.current.topic,
            mode: optsRef.current.mode,
            history: updatedTurns.slice(-10).map((t) => ({ role: t.role, text: t.text })),
          },
          (delta) => {
            if (myTurnId !== turnIdRef.current) return;
            rawAccumulated += delta;
            setLiveAssistantDraft(parseCompletedDisplay(rawAccumulated).spokenText);

            // Incrementally detect completed [EN]...[/EN] or [VI]...[/VI] blocks and enqueue TTS immediately
            const slice = rawAccumulated.slice(consumedOffset);
            const blockRegex = /\[(EN|VI)\]([\s\S]*?)\[\/\1\]/gi;
            let m: RegExpExecArray | null;
            let lastEnd = 0;
            while ((m = blockRegex.exec(slice)) !== null) {
              const lang = m[1]?.toLowerCase() === "vi" ? "vi" : "en";
              const spoken = m[2] ?? "";
              enqueueTts(spoken, lang, myTurnId);
              lastEnd = m.index + m[0].length;
            }
            if (lastEnd > 0) {
              consumedOffset += lastEnd;
            }
          },
          controller.signal,
        );

        if (myTurnId !== turnIdRef.current) return;

        const parsed = parseCompletedDisplay(rawAccumulated);
        // Fallback: if model forgot tags, speak the whole cleaned text in EN
        if (consumedOffset === 0 && parsed.spokenText) {
          enqueueTts(parsed.spokenText, "en", myTurnId);
        }

        if (parsed.spokenText) {
          const aiTurn: LiveTranscriptTurn = {
            id: `a-${Date.now()}`,
            role: "assistant",
            text: parsed.spokenText,
            viSubtitle: parsed.viSubtitle || undefined,
            correction: parsed.correction || undefined,
          };
          const nextTurns = [...turnsRef.current, aiTurn];
          turnsRef.current = nextTurns;
          setTurns(nextTurns);
        }
        setLiveAssistantDraft("");

        if (!ttsPlayingRef.current && ttsQueueRef.current.length === 0 && !mutedRef.current) {
          setSyncedState("LISTENING");
        }
      } catch (err) {
        if (controller.signal.aborted || myTurnId !== turnIdRef.current) return;
        const msg =
          err instanceof Error ? err.message : "Kết nối AI bị gián đoạn, bạn thử nói lại nhé.";
        setErrorMsg(msg);
        if (!mutedRef.current && stateRef.current !== "IDLE") {
          setSyncedState("LISTENING");
        }
      }
    },
    [enqueueTts, setSyncedState],
  );

  const finalizeRecording = useCallback(async () => {
    if (!isRecordingRef.current || !recorderRef.current) return;
    isRecordingRef.current = false;
    const recorder = recorderRef.current;
    const duration = Date.now() - speechStartAtRef.current;

    const blob = await new Promise<Blob | null>((resolve) => {
      recorder.onstop = () => {
        const mime = recorder.mimeType || "audio/webm";
        resolve(chunksRef.current.length > 0 ? new Blob(chunksRef.current, { type: mime }) : null);
      };
      try {
        if (recorder.state !== "inactive") recorder.stop();
        else resolve(null);
      } catch {
        resolve(null);
      }
    });

    chunksRef.current = [];
    if (!blob || duration < 450 || stateRef.current === "IDLE") {
      return;
    }

    const sttTurnId = ++turnIdRef.current;
    setSyncedState("THINKING");
    try {
      const { text } = await apiClient.transcribeLiveAudio(blob);
      if (sttTurnId !== turnIdRef.current) return;
      if (text.trim()) {
        void sendUserTranscript(text);
      } else if (!mutedRef.current) {
        setSyncedState("LISTENING");
      }
    } catch (err) {
      if (sttTurnId !== turnIdRef.current) return;
      setErrorMsg(err instanceof Error ? err.message : "Không nhận diện được giọng nói.");
      if (!mutedRef.current) setSyncedState("LISTENING");
    }
  }, [sendUserTranscript, setSyncedState]);

  const startRecordingSegment = useCallback(() => {
    if (isRecordingRef.current || !streamRef.current) return;
    try {
      chunksRef.current = [];
      const mimeType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ? "audio/webm;codecs=opus"
        : "audio/webm";
      const recorder = new MediaRecorder(streamRef.current, { mimeType });
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      recorder.start(120);
      recorderRef.current = recorder;
      isRecordingRef.current = true;
      speechStartAtRef.current = Date.now();
      lastVoiceAtRef.current = Date.now();
    } catch {
      // ignore MediaRecorder errors
    }
  }, []);

  const startCall = useCallback(async () => {
    setErrorMsg(null);
    turnsRef.current = [];
    setTurns([]);
    setLiveAssistantDraft("");
    setElapsedSeconds(0);
    mutedRef.current = false;

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      streamRef.current = stream;

      const audioCtx = new AudioContext();
      audioCtxRef.current = audioCtx;
      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 512;
      source.connect(analyser);
      analyserRef.current = analyser;

      callStartedAtRef.current = Date.now();
      setSyncedState("LISTENING");

      callTimerRef.current = window.setInterval(() => {
        setElapsedSeconds(Math.floor((Date.now() - callStartedAtRef.current) / 1000));
      }, 1000);

      const dataArray = new Uint8Array(analyser.fftSize);
      vadTimerRef.current = window.setInterval(() => {
        if (!analyserRef.current || stateRef.current === "IDLE") return;
        if (mutedRef.current) {
          setMicLevel(0);
          return;
        }

        analyserRef.current.getByteTimeDomainData(dataArray);
        let sum = 0;
        for (let i = 0; i < dataArray.length; i++) {
          const v = ((dataArray[i] ?? 128) - 128) / 128;
          sum += v * v;
        }
        const rms = Math.sqrt(sum / dataArray.length);
        setMicLevel(Math.min(1, rms * 6));

        const now = Date.now();
        // Higher threshold while AI is speaking to prevent loudspeaker echo triggering false barge-in
        const speakingThreshold = stateRef.current === "SPEAKING" ? 0.065 : 0.028;

        if (rms > speakingThreshold) {
          lastVoiceAtRef.current = now;
          if (stateRef.current === "SPEAKING" || stateRef.current === "THINKING") {
            bargeInFramesRef.current += 1;
            // Require ~200ms (4 frames * 50ms) of continuous user voice to barge in
            if (bargeInFramesRef.current >= 4) {
              bargeInFramesRef.current = 0;
              interruptAi();
              startRecordingSegment();
            }
          } else if (stateRef.current === "LISTENING" && !isRecordingRef.current) {
            startRecordingSegment();
          }
        } else {
          bargeInFramesRef.current = 0;
          if (isRecordingRef.current && now - lastVoiceAtRef.current >= optsRef.current.silenceMs) {
            void finalizeRecording();
          }
        }
      }, 50);

      // Warm AI greeting right when call connects
      const greetingEn =
        optsRef.current.mode === "bilingual_tutor"
          ? "Hi! I'm Luma, your bilingual English tutor."
          : "Hey there! I'm Luma. Ready to practice English together?";
      const greetingVi =
        optsRef.current.mode === "bilingual_tutor"
          ? "Chào bạn! Bạn cứ nói tiếng Anh hoặc hỏi bằng tiếng Việt thoải mái nhé."
          : "";

      const greetTurnId = ++turnIdRef.current;
      const greetTurn: LiveTranscriptTurn = {
        id: `greet-${Date.now()}`,
        role: "assistant",
        text: greetingVi ? `${greetingEn} ${greetingVi}` : greetingEn,
        viSubtitle: greetingVi || "Chào bạn! Mình là Luma. Sẵn sàng luyện nói tiếng Anh cùng nhau chưa?",
      };
      turnsRef.current = [greetTurn];
      setTurns([greetTurn]);
      enqueueTts(greetingEn, "en", greetTurnId);
      if (greetingVi) enqueueTts(greetingVi, "vi", greetTurnId);
    } catch {
      setErrorMsg("Không mở được micro. Bạn hãy cấp quyền micro cho trình duyệt rồi thử lại nhé.");
      setSyncedState("IDLE");
    }
  }, [enqueueTts, finalizeRecording, interruptAi, setSyncedState, startRecordingSegment]);

  const toggleMute = useCallback(() => {
    const nextMuted = !mutedRef.current;
    mutedRef.current = nextMuted;
    if (streamRef.current) {
      streamRef.current.getAudioTracks().forEach((track) => {
        track.enabled = !nextMuted;
      });
    }
    if (nextMuted) {
      if (isRecordingRef.current) void finalizeRecording();
      setSyncedState("MUTED");
    } else {
      setSyncedState("LISTENING");
    }
  }, [finalizeRecording, setSyncedState]);

  const endCall = useCallback(async () => {
    turnIdRef.current += 1;
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
    stopTtsPlayback();

    if (vadTimerRef.current) {
      window.clearInterval(vadTimerRef.current);
      vadTimerRef.current = null;
    }
    if (callTimerRef.current) {
      window.clearInterval(callTimerRef.current);
      callTimerRef.current = null;
    }
    if (recorderRef.current && recorderRef.current.state !== "inactive") {
      try {
        recorderRef.current.stop();
      } catch {
        // ignore
      }
    }
    isRecordingRef.current = false;
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (audioCtxRef.current) {
      void audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    analyserRef.current = null;
    setMicLevel(0);
    setLiveAssistantDraft("");
    setSyncedState("IDLE");

    const finalTurns = turnsRef.current;
    const hasUserTurn = finalTurns.some((t) => t.role === "user");
    if (hasUserTurn) {
      setIsSaving(true);
      try {
        await apiClient.saveLiveCallSession({
          topic: optsRef.current.topic || "Everyday English conversation",
          cefrLevel: optsRef.current.cefrLevel,
          mode: optsRef.current.mode,
          durationSeconds: Math.floor((Date.now() - callStartedAtRef.current) / 1000),
          turns: finalTurns.map((t) => ({
            role: t.role,
            text: t.text,
            viSubtitle: t.viSubtitle,
            correction: t.correction,
          })),
        });
        onToast?.("Đã lưu lịch sử cuộc gọi English Live!");
        onSaved?.();
      } catch {
        // ignore save error
      } finally {
        setIsSaving(false);
      }
    }
  }, [onSaved, onToast, setSyncedState, stopTtsPlayback]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (vadTimerRef.current) window.clearInterval(vadTimerRef.current);
      if (callTimerRef.current) window.clearInterval(callTimerRef.current);
      if (streamRef.current) streamRef.current.getTracks().forEach((t) => t.stop());
      if (audioCtxRef.current) void audioCtxRef.current.close().catch(() => {});
      stopTtsPlayback();
    };
  }, [stopTtsPlayback]);

  return {
    callState,
    turns,
    liveAssistantDraft,
    micLevel,
    elapsedSeconds,
    errorMsg,
    isSaving,
    startCall,
    endCall,
    toggleMute,
    interruptAi,
    sendUserTranscript,
  };
}
