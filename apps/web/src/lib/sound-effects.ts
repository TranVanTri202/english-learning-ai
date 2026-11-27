let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === "suspended") {
    void audioCtx.resume();
  }
  return audioCtx;
}

function playBouncyNote(
  startFreq: number,
  endFreq: number,
  durationSec: number,
  startOffsetSec = 0,
  wave: OscillatorType = "triangle",
  peakGain = 0.09,
  cutoffHz = 3600,
): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime + startOffsetSec;

    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = wave;
    osc.frequency.setValueAtTime(startFreq, now);
    if (endFreq !== startFreq) {
      osc.frequency.exponentialRampToValueAtTime(endFreq, now + Math.min(0.06, durationSec * 0.5));
    }

    filter.type = "lowpass";
    filter.frequency.setValueAtTime(cutoffHz, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peakGain, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  } catch {
    // Ignore audio context autoplay restrictions
  }
}

export function playWordOkSound(): void {
  // Snappy bubble-pop upward chirp (like typing a word right)
  playBouncyNote(520, 780, 0.075, 0, "sine", 0.065, 3200);
}

export function playSuccessSound(): void {
  // Bright, snappy two-note Duolingo-style "ba-ding!" (B5 -> E6)
  playBouncyNote(987.77, 987.77, 0.09, 0, "triangle", 0.07, 3800);
  playBouncyNote(1318.51, 1318.51, 0.24, 0.085, "triangle", 0.09, 4200);
}

export function playErrorSound(): void {
  // Classic soft two-note descending "uh-oh" bonk (E3 -> C3)
  playBouncyNote(196.0, 185.0, 0.11, 0, "sawtooth", 0.055, 650);
  playBouncyNote(164.81, 146.83, 0.2, 0.11, "sawtooth", 0.05, 520);
}
