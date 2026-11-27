import { useAuthStore } from "@/stores/auth-store";

export type NeuralVoice =
  | "en-US-AriaNeural"
  | "en-US-AndrewNeural"
  | "en-GB-SoniaNeural";

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001/api/v1";
const audioBlobCache = new Map<string, string>();
let activeAudio: HTMLAudioElement | null = null;
let playRequestId = 0;

export function stopSpeech(): void {
  playRequestId += 1;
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
    const audio = new Audio(blobUrl);
    audio.playbackRate = rate;
    activeAudio = audio;
    if (onEnd) {
      audio.onended = () => onEnd();
    }
    void audio.play().catch(() => {
      speakWithBrowserFallback(clean, rate);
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
