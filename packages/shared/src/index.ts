export enum UserRole {
  USER = "USER",
  ADMIN = "ADMIN",
}

export enum CefrLevel {
  A1 = "A1",
  A2 = "A2",
  B1 = "B1",
  B2 = "B2",
  C1 = "C1",
  C2 = "C2",
}

export enum UiLanguage {
  VI = "vi",
  EN = "en",
}

export enum LessonPipelineStatus {
  PENDING = "pending",
  DOWNLOADING = "downloading",
  EXTRACTING_AUDIO = "extracting_audio",
  TRANSCRIBING = "transcribing",
  ANALYZING = "analyzing",
  GENERATING_EXERCISES = "generating_exercises",
  READY = "ready",
  FAILED = "failed",
}

export enum ListeningMode {
  FILL_BLANKS = "fill_blanks",
  DICTATION = "dictation",
  LISTEN_AND_READ = "listen_and_read",
  LISTEN_AND_REPEAT = "listen_and_repeat",
}

export enum ListeningDifficulty {
  EASY = "easy",
  NORMAL = "normal",
  HARD = "hard",
}

export enum ReviewRating {
  AGAIN = "again",
  HARD = "hard",
  GOOD = "good",
  EASY = "easy",
}

export const APP_CONSTANTS = {
  APP_NAME: "Luma AI",
  PROJECT_NAME: "english-learning-ai",
  API_PREFIX: "/api/v1",
  DEFAULT_DAILY_GOAL_MINUTES: 30,
  DEFAULT_MAX_UPLOAD_MB: 100,
  DEFAULT_MAX_DURATION_SECONDS: 1800,
} as const;
