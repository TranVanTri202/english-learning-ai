import { apiClient } from "@/lib/api";
import { useAuthStore } from "@/stores/auth-store";
import { type NeuralVoice, useVoiceStore } from "@/stores/voice-store";

export type { NeuralVoice };

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001/api/v1";
const audioBlobCache = new Map<string, string>();
const LEAD_IN_DELAY_MS = 280;
let activeAudio: HTMLAudioElement | null = null;
let sharedAudioCtx: AudioContext | null = null;
let keepAliveOsc: OscillatorNode | null = null;
let playRequestId = 0;

function stopKeepAlive(): void {
  if (keepAliveOsc) {
    try {
      keepAliveOsc.stop();
      keepAliveOsc.disconnect();
    } catch {
      // Ignore already stopped oscillator
    }
    keepAliveOsc = null;
  }
}

function startKeepAlive(): void {
  try {
    if (typeof window === "undefined") return;
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!Ctx) return;
    if (!sharedAudioCtx) {
      sharedAudioCtx = new Ctx();
    }
    if (sharedAudioCtx.state === "suspended") {
      void sharedAudioCtx.resume();
    }
    stopKeepAlive();
    // Inaudible 20Hz hum keeps Bluetooth / PipeWire / PulseAudio sinks awake across sentence pauses
    const osc = sharedAudioCtx.createOscillator();
    const gain = sharedAudioCtx.createGain();
    osc.frequency.value = 20;
    gain.gain.value = 0.0005;
    osc.connect(gain);
    gain.connect(sharedAudioCtx.destination);
    osc.start();
    keepAliveOsc = osc;
  } catch {
    // Ignore audio context errors
  }
}

function warmUpAudioOutput(): void {
  startKeepAlive();
}

function waitLeadIn(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function stopSpeech(): void {
  playRequestId += 1;
  stopKeepAlive();
  if (activeAudio) {
    activeAudio.pause();
    activeAudio.currentTime = 0;
    activeAudio = null;
  }
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }
  useVoiceStore.getState().setIsSpeaking(false);
}

function voiceToBrowserLang(voice: NeuralVoice): string {
  if (voice.startsWith("en-GB")) return "en-GB";
  if (voice.startsWith("en-AU")) return "en-AU";
  if (voice.startsWith("en-CA")) return "en-CA";
  return "en-US";
}

function speakWithBrowserFallback(
  text: string,
  rate: number,
  voice: NeuralVoice,
  onEnd?: () => void,
): void {
  try {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    const targetLang = voiceToBrowserLang(voice);
    utter.lang = targetLang;
    utter.rate = rate;
    const voices = window.speechSynthesis.getVoices();
    const preferred =
      voices.find(
        (v) => v.lang.startsWith(targetLang) && /natural|google|samantha|ava|aria/i.test(v.name),
      ) ??
      voices.find((v) => v.lang.startsWith(targetLang)) ??
      voices.find((v) => v.lang.startsWith("en"));
    if (preferred) utter.voice = preferred;
    utter.onstart = () => useVoiceStore.getState().setIsSpeaking(true);
    utter.onend = () => {
      useVoiceStore.getState().setIsSpeaking(false);
      onEnd?.();
    };
    utter.onerror = () => {
      useVoiceStore.getState().setIsSpeaking(false);
    };
    window.speechSynthesis.speak(utter);
  } catch {
    useVoiceStore.getState().setIsSpeaking(false);
  }
}

export interface SpeakOptions {
  pitch?: string;
}

async function fetchTtsWithAuthRetry(payload: {
  text: string;
  voice: NeuralVoice;
  rate: number;
  pitch?: string;
}): Promise<Response> {
  const send = (token: string) =>
    fetch(`${API_BASE}/reading/tts`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      credentials: "include",
      body: JSON.stringify(payload),
    });

  const token = useAuthStore.getState().accessToken;
  if (!token) {
    throw new Error("No auth token");
  }

  let res = await send(token);
  if (res.status === 401) {
    const refreshed = await apiClient.refreshSessionOnce();
    const nextToken = refreshed?.accessToken ?? useAuthStore.getState().accessToken;
    if (nextToken && nextToken !== token) {
      res = await send(nextToken);
    }
  }
  return res;
}

export function speakText(
  text: string,
  rate?: number,
  voice?: NeuralVoice,
  onEnd?: () => void,
  options?: SpeakOptions,
): void {
  const clean = text.trim();
  if (!clean || typeof window === "undefined") return;

  stopSpeech();
  const reqId = playRequestId;
  const prefs = useVoiceStore.getState();
  const resolvedVoice: NeuralVoice = voice ?? prefs.voice;
  const resolvedRate = rate ?? prefs.rate;
  const pitch = options?.pitch;
  const token = useAuthStore.getState().accessToken;
  const cacheKey = `${resolvedVoice}:${resolvedRate.toFixed(2)}:${pitch ?? ""}:${clean}`;

  const playBlobUrl = (blobUrl: string) => {
    if (reqId !== playRequestId) return;
    warmUpAudioOutput();
    const audio = new Audio(blobUrl);
    // Server already synthesized with neural prosody rate; keep playbackRate at 1.0 for crisp voice quality
    audio.playbackRate = 1.0;
    activeAudio = audio;
    audio.onplay = () => {
      if (reqId === playRequestId) {
        useVoiceStore.getState().setIsSpeaking(true);
      }
    };
    audio.onended = () => {
      stopKeepAlive();
      if (reqId === playRequestId) {
        useVoiceStore.getState().setIsSpeaking(false);
      }
      onEnd?.();
    };
    audio.onerror = () => {
      stopKeepAlive();
      if (reqId === playRequestId) {
        useVoiceStore.getState().setIsSpeaking(false);
      }
    };
    void waitLeadIn(LEAD_IN_DELAY_MS).then(() => {
      if (reqId !== playRequestId) return;
      void audio.play().catch(() => {
        speakWithBrowserFallback(clean, resolvedRate, resolvedVoice, onEnd);
      });
    });
  };

  const cachedUrl = audioBlobCache.get(cacheKey);
  if (cachedUrl) {
    playBlobUrl(cachedUrl);
    return;
  }

  if (!token) {
    speakWithBrowserFallback(clean, resolvedRate, resolvedVoice, onEnd);
    return;
  }

  void fetchTtsWithAuthRetry({
    text: clean,
    voice: resolvedVoice,
    rate: resolvedRate,
    pitch,
  })
    .then(async (res) => {
      if (!res.ok) throw new Error("TTS failed");
      const blob = await res.blob();
      if (blob.size === 0) throw new Error("Empty audio");
      const url = URL.createObjectURL(blob);
      audioBlobCache.set(cacheKey, url);
      playBlobUrl(url);
    })
    .catch(() => {
      if (reqId === playRequestId) {
        speakWithBrowserFallback(clean, resolvedRate, resolvedVoice, onEnd);
      }
    });
}

export interface SpeechSegment {
  text: string;
  voice?: NeuralVoice;
  pitch?: string;
  pauseMs?: number;
}

export function speakSequence(
  segments: SpeechSegment[],
  rate?: number,
  onStep?: (idx: number) => void,
  onEnd?: () => void,
): void {
  if (segments.length === 0 || typeof window === "undefined") return;
  stopSpeech();
  const reqId = playRequestId;
  const prefs = useVoiceStore.getState();
  const resolvedRate = rate ?? prefs.rate;
  const token = useAuthStore.getState().accessToken;

  const fetchAudioUrl = async (
    text: string,
    voice: NeuralVoice,
    pitch?: string,
  ): Promise<string | null> => {
    const clean = text.trim();
    if (!clean || !token) return null;
    const cacheKey = `${voice}:${resolvedRate.toFixed(2)}:${pitch ?? ""}:${clean}`;
    const cached = audioBlobCache.get(cacheKey);
    if (cached) return cached;
    try {
      const res = await fetchTtsWithAuthRetry({
        text: clean,
        voice,
        rate: resolvedRate,
        pitch,
      });
      if (!res.ok) return null;
      const blob = await res.blob();
      if (blob.size === 0) return null;
      const url = URL.createObjectURL(blob);
      audioBlobCache.set(cacheKey, url);
      return url;
    } catch {
      return null;
    }
  };

  void (async () => {
    warmUpAudioOutput();
    useVoiceStore.getState().setIsSpeaking(true);
    await waitLeadIn(LEAD_IN_DELAY_MS);

    for (let i = 0; i < segments.length; i++) {
      if (reqId !== playRequestId) return;
      const seg = segments[i]!;
      onStep?.(i);
      const segVoice = seg.voice ?? prefs.voice;
      const url = await fetchAudioUrl(seg.text, segVoice, seg.pitch);
      if (reqId !== playRequestId) return;
      if (url) {
        await new Promise<void>((resolve) => {
          const audio = new Audio(url);
          audio.playbackRate = 1.0;
          activeAudio = audio;
          audio.onended = () => resolve();
          audio.onerror = () => resolve();
          void audio.play().catch(() => resolve());
        });
      }
      if (reqId !== playRequestId) return;
      if (seg.pauseMs && seg.pauseMs > 0) {
        await new Promise<void>((resolve) => setTimeout(resolve, seg.pauseMs));
      }
    }
    if (reqId === playRequestId) {
      stopKeepAlive();
      useVoiceStore.getState().setIsSpeaking(false);
      onEnd?.();
    }
  })();
}
