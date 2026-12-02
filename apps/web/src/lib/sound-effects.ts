import { fireConfetti } from "./confetti";

const SOUND_PATHS = {
  correct: "/sounds/correct.mp3",
  wrong: "/sounds/wrong.mp3",
} as const;

function playAudioFile(src: string, volume = 0.7): void {
  try {
    if (typeof window === "undefined") return;
    const audio = new Audio(src);
    audio.volume = volume;
    void audio.play().catch(() => {
      // Ignore browser autoplay restrictions
    });
  } catch {
    // Ignore audio errors
  }
}

export function playWordOkSound(): void {
  playAudioFile(SOUND_PATHS.correct, 0.45);
}

export function playSuccessSound(confetti: "normal" | "big" | false = "normal"): void {
  playAudioFile(SOUND_PATHS.correct, 0.75);
  if (confetti) {
    fireConfetti(confetti);
  }
}

export function playErrorSound(): void {
  playAudioFile(SOUND_PATHS.wrong, 0.75);
}
