"use client";

import { create } from "zustand";
import { apiClient } from "@/lib/api";
import { useAuthStore } from "@/stores/auth-store";

export type NeuralVoice =
  | "en-US-AvaMultilingualNeural"
  | "en-US-EmmaMultilingualNeural"
  | "en-US-AndrewMultilingualNeural"
  | "en-US-BrianMultilingualNeural"
  | "en-US-AriaNeural"
  | "en-US-AndrewNeural"
  | "en-US-JennyNeural"
  | "en-GB-SoniaNeural"
  | "en-GB-LibbyNeural"
  | "en-GB-RyanNeural"
  | "en-AU-NatashaNeural"
  | "en-AU-WilliamNeural"
  | "en-CA-ClaraNeural"
  | "en-CA-LiamNeural";

export interface VoiceOption {
  id: NeuralVoice;
  name: string;
  accent: "US" | "UK" | "AU" | "CA";
  gender: "female" | "male";
  tagVi: string;
  tagEn: string;
  featured?: boolean;
  sampleEn: string;
}

export const VOICE_OPTIONS: VoiceOption[] = [
  {
    id: "en-US-AvaMultilingualNeural",
    name: "Ava",
    accent: "US",
    gender: "female",
    tagVi: "Ấm áp, giàu cảm xúc · Khuyên dùng",
    tagEn: "Warm & expressive · Recommended",
    featured: true,
    sampleEn: "Hi there! Let's practice English together today — you're doing awesome!",
  },
  {
    id: "en-US-EmmaMultilingualNeural",
    name: "Emma",
    accent: "US",
    gender: "female",
    tagVi: "Trẻ trung, vui tươi, tự nhiên",
    tagEn: "Upbeat, cheerful & natural",
    featured: true,
    sampleEn: "Oh, great choice! Welcome to Luma Coffee — what can I get started for you?",
  },
  {
    id: "en-US-AndrewMultilingualNeural",
    name: "Andrew",
    accent: "US",
    gender: "male",
    tagVi: "Trầm ấm, thân thiện, truyền cảm",
    tagEn: "Warm, friendly & conversational",
    featured: true,
    sampleEn: "Hey! Ready for a quick English chat? Take your time and speak naturally!",
  },
  {
    id: "en-US-BrianMultilingualNeural",
    name: "Brian",
    accent: "US",
    gender: "male",
    tagVi: "Tự tin, rõ chữ, phong cách công sở",
    tagEn: "Confident, clear & professional",
    featured: true,
    sampleEn: "Good morning! Thanks for joining today — how is your project going this week?",
  },
  {
    id: "en-GB-SoniaNeural",
    name: "Sonia",
    accent: "UK",
    gender: "female",
    tagVi: "Anh-Anh chuẩn mực, thanh lịch",
    tagEn: "Crisp & elegant British English",
    sampleEn: "Good afternoon! Lovely to meet you — shall we practise some British English?",
  },
  {
    id: "en-GB-LibbyNeural",
    name: "Libby",
    accent: "UK",
    gender: "female",
    tagVi: "Anh-Anh trẻ trung, nhẹ nhàng",
    tagEn: "Light & friendly British voice",
    sampleEn: "Hello there! Fancy a cup of tea while we go through today's vocabulary?",
  },
  {
    id: "en-GB-RyanNeural",
    name: "Ryan",
    accent: "UK",
    gender: "male",
    tagVi: "Anh-Anh trầm ấm, rõ ràng",
    tagEn: "Smooth & clear British male",
    sampleEn: "Cheers! That sounded really natural — let's try one more sentence together.",
  },
  {
    id: "en-AU-NatashaNeural",
    name: "Natasha",
    accent: "AU",
    gender: "female",
    tagVi: "Giọng Úc tự nhiên, dễ nghe",
    tagEn: "Natural & friendly Australian",
    sampleEn: "Hey! Great to see you here — let's make English feel effortless today.",
  },
  {
    id: "en-AU-WilliamNeural",
    name: "William",
    accent: "AU",
    gender: "male",
    tagVi: "Giọng Úc điềm đạm, thân thiện",
    tagEn: "Calm & clear Australian male",
    sampleEn: "No worries at all! Give it another try whenever you're ready.",
  },
  {
    id: "en-CA-ClaraNeural",
    name: "Clara",
    accent: "CA",
    gender: "female",
    tagVi: "Giọng Canada mượt mà, dễ hiểu",
    tagEn: "Smooth & clear Canadian voice",
    sampleEn: "Hello! Learning just ten minutes a day makes a huge difference over time.",
  },
];

export const SPEECH_RATES = [0.8, 0.9, 1.0, 1.1, 1.2] as const;

const DEFAULT_VOICE: NeuralVoice = "en-US-AvaMultilingualNeural";

function persistVoiceToDb(patch: {
  ttsVoice?: string;
  ttsRate?: number;
  ttsUseCharacterVoices?: boolean;
}): void {
  if (!useAuthStore.getState().accessToken) return;
  void apiClient.updateMyPreferences(patch).catch(() => {
    // Ignore transient network errors
  });
}

interface VoiceStoreState {
  voice: NeuralVoice;
  rate: number;
  useCharacterVoices: boolean;
  isSpeaking: boolean;
  setVoice: (voice: NeuralVoice) => void;
  setRate: (rate: number) => void;
  setUseCharacterVoices: (val: boolean) => void;
  setIsSpeaking: (speaking: boolean) => void;
  syncFromPreference: (
    pref?: {
      ttsVoice?: string | null;
      ttsRate?: number | null;
      ttsUseCharacterVoices?: boolean | null;
    } | null,
  ) => void;
}

export const useVoiceStore = create<VoiceStoreState>((set) => ({
  voice: DEFAULT_VOICE,
  rate: 1.0,
  useCharacterVoices: true,
  isSpeaking: false,

  syncFromPreference: (pref) => {
    if (!pref) return;
    const validVoice = VOICE_OPTIONS.some((v) => v.id === pref.ttsVoice)
      ? (pref.ttsVoice as NeuralVoice)
      : DEFAULT_VOICE;
    const validRate =
      typeof pref.ttsRate === "number" && pref.ttsRate >= 0.75 && pref.ttsRate <= 1.35
        ? pref.ttsRate
        : 1.0;
    const validCharVoices =
      typeof pref.ttsUseCharacterVoices === "boolean"
        ? pref.ttsUseCharacterVoices
        : true;
    set({
      voice: validVoice,
      rate: validRate,
      useCharacterVoices: validCharVoices,
    });
  },

  setVoice: (voice) => {
    set({ voice });
    persistVoiceToDb({ ttsVoice: voice });
  },

  setRate: (rate) => {
    const clamped = Math.max(0.75, Math.min(1.35, rate));
    set({ rate: clamped });
    persistVoiceToDb({ ttsRate: clamped });
  },

  setUseCharacterVoices: (useCharacterVoices) => {
    set({ useCharacterVoices });
    persistVoiceToDb({ ttsUseCharacterVoices: useCharacterVoices });
  },

  setIsSpeaking: (isSpeaking) => set({ isSpeaking }),
}));
