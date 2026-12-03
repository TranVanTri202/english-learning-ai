import { useAuthStore } from "@/stores/auth-store";

export type NeuralVoice =
  | "en-US-AriaNeural"
  | "en-US-AndrewNeural"
  | "en-GB-SoniaNeural"
  | "en-GB-RyanNeural"
  | "en-AU-NatashaNeural"
  | "en-AU-WilliamNeural"
  | "en-CA-ClaraNeural"
  | "en-CA-LiamNeural";

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001/api/v1";
const audioBlobCache = new Map<string, string>();
const LEAD_IN_DELAY_MS = 350;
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
    gain.gain.value = 0.00001;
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
}

function speakWithBrowserFallback(text: string, rate: number): void {
  try {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = "en-US";
    utter.rate = rate;
    const voices = window.speechSynthesis.getVoices();
    const preferred =
      voices.find((v) => v.lang.startsWith("en") && /natural|google|samantha|aria/i.test(v.name)) ??
      voices.find((v) => v.lang.startsWith("en-US"));
    if (preferred) utter.voice = preferred;
    window.speechSynthesis.speak(utter);
  } catch {
    // Ignore browser speech synthesis errors
  }
}

export function speakText(
  text: string,
  rate = 1.0,
  voice: NeuralVoice = "en-US-AriaNeural",
  onEnd?: () => void,
): void {
  const clean = text.trim();
  if (!clean || typeof window === "undefined") return;

  stopSpeech();
  const reqId = playRequestId;
  const token = useAuthStore.getState().accessToken;
  const cacheKey = `${voice}:${clean}`;

  const playBlobUrl = (blobUrl: string) => {
    if (reqId !== playRequestId) return;
    warmUpAudioOutput();
    const audio = new Audio(blobUrl);
    audio.playbackRate = rate;
    activeAudio = audio;
    audio.onended = () => {
      stopKeepAlive();
      onEnd?.();
    };
    audio.onerror = () => {
      stopKeepAlive();
    };
    void waitLeadIn(LEAD_IN_DELAY_MS).then(() => {
      if (reqId !== playRequestId) return;
      void audio.play().catch(() => {
        speakWithBrowserFallback(clean, rate);
      });
    });
  };

  const cachedUrl = audioBlobCache.get(cacheKey);
  if (cachedUrl) {
    playBlobUrl(cachedUrl);
    return;
  }

  if (!token) {
    speakWithBrowserFallback(clean, rate);
    return;
  }

  void fetch(`${API_BASE}/reading/tts`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ text: clean, voice }),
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
        speakWithBrowserFallback(clean, rate);
      }
    });
}

export interface SpeechSegment {
  text: string;
  voice: NeuralVoice;
  pauseMs?: number;
}

export function speakSequence(
  segments: SpeechSegment[],
  rate = 1.0,
  onStep?: (idx: number) => void,
  onEnd?: () => void,
): void {
  if (segments.length === 0 || typeof window === "undefined") return;
  stopSpeech();
  const reqId = playRequestId;
  const token = useAuthStore.getState().accessToken;

  const fetchAudioUrl = async (text: string, voice: NeuralVoice): Promise<string | null> => {
    const clean = text.trim();
    if (!clean || !token) return null;
    const cacheKey = `${voice}:${clean}`;
    const cached = audioBlobCache.get(cacheKey);
    if (cached) return cached;
    try {
      const res = await fetch(`${API_BASE}/reading/tts`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ text: clean, voice }),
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
    await waitLeadIn(LEAD_IN_DELAY_MS);

    for (let i = 0; i < segments.length; i++) {
      if (reqId !== playRequestId) return;
      const seg = segments[i]!;
      onStep?.(i);
      const url = await fetchAudioUrl(seg.text, seg.voice);
      if (reqId !== playRequestId) return;
      if (url) {
        await new Promise<void>((resolve) => {
          const audio = new Audio(url);
          audio.playbackRate = rate;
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
      onEnd?.();
    }
  })();
}
