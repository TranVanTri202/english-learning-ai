import { z } from "zod";

export const healthResponseSchema = z.object({
  status: z.enum(["ok", "degraded"]),
  service: z.string(),
  version: z.string(),
  timestamp: z.string(),
  uptimeSeconds: z.number(),
  database: z.object({
    status: z.enum(["up", "down"]),
  }),
});

export type HealthResponse = z.infer<typeof healthResponseSchema>;

export const apiErrorSchema = z.object({
  statusCode: z.number(),
  error: z.string(),
  message: z.string(),
  details: z.array(z.unknown()).optional(),
});

export type ApiErrorResponse = z.infer<typeof apiErrorSchema>;

export const cefrLevelSchema = z.enum(["A1", "A2", "B1", "B2", "C1", "C2"]);
export type CefrLevel = z.infer<typeof cefrLevelSchema>;
export const userRoleSchema = z.enum(["USER", "ADMIN"]);
export const uiLanguageSchema = z.enum(["vi", "en"]);
export const themeSchema = z.enum(["light", "dark"]);
export const themeAccentSchema = z.enum(["sage", "lavender", "noel", "tet", "panda"]);
export const vocabTopicScheduleSchema = z.object({
  rating: z.enum(["1", "2", "3", "4"]),
  nextReviewAt: z.string(),
  reps: z.number().int().min(0).default(0),
});
export type VocabTopicScheduleDto = z.infer<typeof vocabTopicScheduleSchema>;
export const vocabTopicRatingsSchema = z.record(
  z.string(),
  z.union([z.enum(["1", "2", "3", "4"]), vocabTopicScheduleSchema]),
);

export const gameStatsSchema = z.object({
  bestCombo: z.number().int().min(0).optional().default(0),
  bestScores: z.record(z.string(), z.number().int().min(0)).optional().default({}),
});

export type GameStatsDto = z.infer<typeof gameStatsSchema>;

export const userPreferenceSchema = z.object({
  uiLanguage: uiLanguageSchema,
  theme: themeSchema,
  themeAccent: themeAccentSchema.optional().default("panda"),
  aiCoachHidden: z.boolean().optional().default(false),
  vocabTopicRatings: vocabTopicRatingsSchema.optional().default({}),
  studySecondsByDate: z.record(z.string(), z.number().int().min(0)).optional().default({}),
  gameStats: gameStatsSchema.optional().default({ bestCombo: 0, bestScores: {} }),
  listeningPositions: z.record(z.string(), z.number().int().min(0)).optional().default({}),
  coachStateJson: z.record(z.string(), z.unknown()).nullable().optional(),
  ttsVoice: z.string().max(80).optional().default("en-US-AvaMultilingualNeural"),
  ttsRate: z.number().min(0.75).max(1.35).optional().default(1.0),
  ttsUseCharacterVoices: z.boolean().optional().default(true),
  cefrLevel: cefrLevelSchema,
  dailyGoalMinutes: z.number().int().min(5).max(480),
  toeicTargetScore: z.number().int().min(300).max(990).optional().default(750),
});

export type UserPreferenceDto = z.infer<typeof userPreferenceSchema>;

export const userProfileSchema = z.object({
  id: z.string(),
  email: z.string().email(),
  fullName: z.string(),
  avatarUrl: z.string().nullable().optional(),
  role: userRoleSchema,
  isActive: z.boolean(),
  createdAt: z.string(),
  preference: userPreferenceSchema.nullable(),
});

export type UserProfileDto = z.infer<typeof userProfileSchema>;

export const registerSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(8).max(128),
  fullName: z.string().trim().min(2).max(100),
});

export type RegisterDto = z.infer<typeof registerSchema>;

export const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1).max(128),
});

export type LoginDto = z.infer<typeof loginSchema>;

export const authResponseSchema = z.object({
  accessToken: z.string(),
  csrfToken: z.string(),
  user: userProfileSchema,
});

export type AuthResponseDto = z.infer<typeof authResponseSchema>;

export const updateProfileSchema = z.object({
  fullName: z.string().trim().min(2).max(100).optional(),
});

export type UpdateProfileDto = z.infer<typeof updateProfileSchema>;

export const updatePreferencesSchema = z.object({
  uiLanguage: uiLanguageSchema.optional(),
  theme: themeSchema.optional(),
  themeAccent: themeAccentSchema.optional(),
  aiCoachHidden: z.boolean().optional(),
  vocabTopicRatings: vocabTopicRatingsSchema.optional(),
  studySecondsByDate: z.record(z.string(), z.number().int().min(0)).optional(),
  gameStats: gameStatsSchema.optional(),
  listeningPositions: z.record(z.string(), z.number().int().min(0)).optional(),
  coachStateJson: z.record(z.string(), z.unknown()).nullable().optional(),
  ttsVoice: z.string().max(80).optional(),
  ttsRate: z.number().min(0.75).max(1.35).optional(),
  ttsUseCharacterVoices: z.boolean().optional(),
  cefrLevel: cefrLevelSchema.optional(),
  dailyGoalMinutes: z.number().int().min(5).max(480).optional(),
  toeicTargetScore: z.number().int().min(300).max(990).optional(),
});

export type UpdatePreferencesDto = z.infer<typeof updatePreferencesSchema>;

export const lessonStatusSchema = z.enum([
  "PENDING",
  "DOWNLOADING",
  "EXTRACTING_AUDIO",
  "TRANSCRIBING",
  "ANALYZING",
  "GENERATING_EXERCISES",
  "READY",
  "FAILED",
]);

export const mediaSourceTypeSchema = z.enum([
  "UPLOAD_MP3",
  "UPLOAD_MP4",
  "DIRECT_URL",
  "YOUTUBE_EMBED",
]);

export const lessonSchema = z.object({
  id: z.string(),
  userId: z.string(),
  title: z.string(),
  description: z.string().nullable(),
  sourceType: mediaSourceTypeSchema,
  sourceUrl: z.string().nullable(),
  youtubeVideoId: z.string().nullable(),
  retainVideo: z.boolean(),
  isPublic: z.boolean().default(false),
  authorName: z.string().nullable().optional(),
  authorAvatarUrl: z.string().nullable().optional(),
  category: z.string().nullable(),
  cefrLevel: cefrLevelSchema.nullable(),
  durationSeconds: z.number().nullable(),
  status: lessonStatusSchema,
  progressPercent: z.number().int().min(0).max(100),
  errorMessage: z.string().nullable(),
  lastStudiedAt: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export type LessonDto = z.infer<typeof lessonSchema>;

export const createLessonSchema = z.object({
  title: z.string().trim().min(2).max(200),
  description: z.string().trim().max(1000).optional(),
  sourceType: mediaSourceTypeSchema.default("DIRECT_URL"),
  sourceUrl: z.string().url().optional(),
  category: z.string().trim().max(60).optional(),
  cefrLevel: cefrLevelSchema.optional(),
  isPublic: z.boolean().optional(),
});

export type CreateLessonDto = z.infer<typeof createLessonSchema>;

export const updateLessonSchema = z.object({
  title: z.string().trim().min(2).max(200).optional(),
  description: z.string().trim().max(1000).nullable().optional(),
  category: z.string().trim().max(60).nullable().optional(),
  cefrLevel: cefrLevelSchema.nullable().optional(),
  isPublic: z.boolean().optional(),
});

export type UpdateLessonDto = z.infer<typeof updateLessonSchema>;

export const paginatedLessonsSchema = z.object({
  items: z.array(lessonSchema),
  total: z.number().int().nonnegative(),
  page: z.number().int().positive(),
  limit: z.number().int().positive(),
});

export type PaginatedLessonsDto = z.infer<typeof paginatedLessonsSchema>;

export const jobStatusSchema = z.enum(["QUEUED", "ACTIVE", "COMPLETED", "FAILED", "CANCELLED"]);

export const processingJobSchema = z.object({
  id: z.string(),
  lessonId: z.string(),
  queueName: z.string(),
  stage: z.string(),
  status: jobStatusSchema,
  attempts: z.number().int(),
  maxAttempts: z.number().int(),
  errorMessage: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export type ProcessingJobDto = z.infer<typeof processingJobSchema>;

export const importUrlLessonSchema = z.object({
  title: z.string().trim().min(2).max(200).optional(),
  sourceUrl: z.string().trim().url(),
  category: z.string().trim().max(60).optional(),
  cefrLevel: cefrLevelSchema.optional(),
  retainVideo: z.boolean().optional(),
});

export type ImportUrlLessonDto = z.infer<typeof importUrlLessonSchema>;

export const transcriptWordSchema = z.object({
  id: z.string(),
  orderIndex: z.number().int(),
  word: z.string(),
  normalizedWord: z.string(),
  startMs: z.number().int().nullable(),
  endMs: z.number().int().nullable(),
});

export type TranscriptWordDto = z.infer<typeof transcriptWordSchema>;

export const transcriptSentenceSchema = z.object({
  id: z.string(),
  orderIndex: z.number().int(),
  startMs: z.number().int().nullable(),
  endMs: z.number().int().nullable(),
  enText: z.string(),
  viText: z.string().nullable(),
  cefrLevel: cefrLevelSchema.nullable(),
  words: z.array(transcriptWordSchema),
});

export type TranscriptSentenceDto = z.infer<typeof transcriptSentenceSchema>;

export const transcriptSchema = z.object({
  id: z.string(),
  lessonId: z.string(),
  language: z.string(),
  provider: z.string(),
  model: z.string(),
  rawText: z.string(),
  sentences: z.array(transcriptSentenceSchema),
});

export type TranscriptDto = z.infer<typeof transcriptSchema>;

export const listeningModeApiSchema = z.enum([
  "FILL_BLANKS",
  "DICTATION",
  "LISTEN_AND_READ",
  "LISTEN_AND_REPEAT",
]);
export type ListeningModeApi = z.infer<typeof listeningModeApiSchema>;

export const listeningDifficultyApiSchema = z.enum(["EASY", "NORMAL", "HARD"]);
export type ListeningDifficultyApi = z.infer<typeof listeningDifficultyApiSchema>;

export const listeningBlankSchema = z.object({
  wordIndex: z.number().int().nonnegative(),
  charLength: z.number().int().positive(),
});

export const listeningSentenceExerciseSchema = z.object({
  sentenceId: z.string(),
  orderIndex: z.number().int(),
  startMs: z.number().int().nullable(),
  endMs: z.number().int().nullable(),
  viText: z.string().nullable(),
  // Hidden words are masked as null in FILL_BLANKS; full text is omitted in DICTATION before submit
  tokens: z.array(
    z.object({
      wordIndex: z.number().int(),
      display: z.string().nullable(),
      isBlank: z.boolean(),
      startMs: z.number().int().nullable(),
      endMs: z.number().int().nullable(),
    }),
  ),
  blanks: z.array(listeningBlankSchema),
});

export type ListeningSentenceExerciseDto = z.infer<typeof listeningSentenceExerciseSchema>;

export const listeningExerciseSetSchema = z.object({
  lessonId: z.string(),
  lessonTitle: z.string(),
  mode: listeningModeApiSchema,
  difficulty: listeningDifficultyApiSchema,
  sentences: z.array(listeningSentenceExerciseSchema),
});

export type ListeningExerciseSetDto = z.infer<typeof listeningExerciseSetSchema>;

export const checkListeningSchema = z.object({
  lessonId: z.string(),
  sentenceId: z.string(),
  mode: listeningModeApiSchema,
  difficulty: listeningDifficultyApiSchema,
  blankAnswers: z.record(z.string(), z.string()).optional(),
  dictationText: z.string().optional(),
  hintUsed: z.boolean().optional(),
  revealed: z.boolean().optional(),
});

export type CheckListeningDto = z.infer<typeof checkListeningSchema>;

export const checkListeningResultSchema = z.object({
  isCorrect: z.boolean(),
  accuracyPercent: z.number().int().min(0).max(100),
  expectedSentence: z.string(),
  blankResults: z.record(
    z.string(),
    z.object({
      correct: z.boolean(),
      expected: z.string(),
    }),
  ),
});

export type CheckListeningResultDto = z.infer<typeof checkListeningResultSchema>;

export const checkListeningWordSchema = z.object({
  lessonId: z.string(),
  sentenceId: z.string(),
  wordIndex: z.number().int().nonnegative(),
  answer: z.string(),
});

export type CheckListeningWordDto = z.infer<typeof checkListeningWordSchema>;

export const checkListeningWordResultSchema = z.object({
  correct: z.boolean(),
});

export type CheckListeningWordResultDto = z.infer<typeof checkListeningWordResultSchema>;

export const revealListeningWordSchema = z.object({
  lessonId: z.string(),
  sentenceId: z.string(),
  wordIndex: z.number().int().nonnegative(),
});

export type RevealListeningWordDto = z.infer<typeof revealListeningWordSchema>;

export const revealListeningWordResultSchema = z.object({
  word: z.string(),
});

export type RevealListeningWordResultDto = z.infer<typeof revealListeningWordResultSchema>;

export const listeningHintSchema = z.object({
  lessonId: z.string(),
  sentenceId: z.string(),
  wordIndex: z.number().int().nonnegative().optional(),
});

export type ListeningHintDto = z.infer<typeof listeningHintSchema>;

export const listeningHintResultSchema = z.object({
  hintText: z.string(),
});

export type ListeningHintResultDto = z.infer<typeof listeningHintResultSchema>;

export const listeningHistorySchema = z.object({
  totalAttempts: z.number().int(),
  correctAttempts: z.number().int(),
  averageAccuracy: z.number().int(),
  recentAttempts: z.array(
    z.object({
      id: z.string(),
      sentenceId: z.string(),
      mode: listeningModeApiSchema,
      difficulty: listeningDifficultyApiSchema,
      isCorrect: z.boolean(),
      accuracyPercent: z.number().int(),
      createdAt: z.string(),
    }),
  ),
});

export type ListeningHistoryDto = z.infer<typeof listeningHistorySchema>;

export const vocabStatusSchema = z.enum(["NEW", "LEARNING", "MASTERED"]);
export type VocabStatusDto = z.infer<typeof vocabStatusSchema>;

export const reviewRatingApiSchema = z.enum(["AGAIN", "HARD", "GOOD", "EASY"]);
export type ReviewRatingApi = z.infer<typeof reviewRatingApiSchema>;

export const vocabularyLookupRequestSchema = z.object({
  term: z.string().trim().min(1).max(120),
  lessonId: z.string().optional(),
  sentenceId: z.string().optional(),
  originalSentence: z.string().max(1000).optional(),
  viSentence: z.string().max(1000).optional(),
});

export type VocabularyLookupRequestDto = z.infer<typeof vocabularyLookupRequestSchema>;

export const vocabularyContextSchema = z.object({
  id: z.string(),
  lessonId: z.string().nullable(),
  sentenceId: z.string().nullable(),
  contextExplanation: z.string().nullable(),
  originalSentence: z.string().nullable(),
  viSentence: z.string().nullable(),
  examples: z.array(z.string()),
});

export const vocabularyLookupResponseSchema = z.object({
  vocabularyItemId: z.string(),
  term: z.string(),
  lemma: z.string(),
  ipa: z.string().nullable(),
  partOfSpeech: z.string().nullable(),
  viMeaning: z.string(),
  enDefinition: z.string(),
  collocations: z.array(z.string()),
  synonyms: z.array(z.string()),
  cefrLevel: cefrLevelSchema.nullable(),
  context: vocabularyContextSchema.nullable(),
  alreadySaved: z.boolean(),
});

export type VocabularyLookupResponseDto = z.infer<typeof vocabularyLookupResponseSchema>;

export const saveVocabularySchema = z.object({
  vocabularyItemId: z.string(),
  tags: z.array(z.string().trim().max(40)).optional(),
  note: z.string().max(1000).optional(),
});

export type SaveVocabularyDto = z.infer<typeof saveVocabularySchema>;

export const updateUserVocabularySchema = z.object({
  tags: z.array(z.string().trim().max(40)).optional(),
  note: z.string().max(1000).nullable().optional(),
  status: vocabStatusSchema.optional(),
});

export type UpdateUserVocabularyDto = z.infer<typeof updateUserVocabularySchema>;

export const userVocabularyItemSchema = z.object({
  id: z.string(),
  vocabularyItemId: z.string(),
  term: z.string(),
  lemma: z.string(),
  ipa: z.string().nullable(),
  partOfSpeech: z.string().nullable(),
  viMeaning: z.string(),
  enDefinition: z.string(),
  collocations: z.array(z.string()),
  synonyms: z.array(z.string()),
  cefrLevel: cefrLevelSchema.nullable(),
  status: vocabStatusSchema,
  tags: z.array(z.string()),
  note: z.string().nullable(),
  reps: z.number().int(),
  lapses: z.number().int(),
  stability: z.number(),
  difficulty: z.number(),
  nextDueAt: z.string(),
  contexts: z.array(vocabularyContextSchema),
  createdAt: z.string(),
});

export type UserVocabularyItemDto = z.infer<typeof userVocabularyItemSchema>;

export const paginatedVocabularySchema = z.object({
  items: z.array(userVocabularyItemSchema),
  total: z.number().int(),
  dueCount: z.number().int(),
});

export type PaginatedVocabularyDto = z.infer<typeof paginatedVocabularySchema>;

export const coreVocabularyEntrySchema = z.object({
  term: z.string(),
  ipa: z.string().nullable(),
  partOfSpeech: z.string(),
  viMeaning: z.string(),
  enDefinition: z.string(),
  cefrLevel: cefrLevelSchema,
  topic: z.string(),
  example: z.string(),
  alreadySaved: z.boolean(),
});

export type CoreVocabularyEntryDto = z.infer<typeof coreVocabularyEntrySchema>;

export const coreVocabularyListSchema = z.object({
  totalAvailable: z.number().int(),
  savedCount: z.number().int(),
  topics: z.array(z.string()),
  items: z.array(coreVocabularyEntrySchema),
});

export type CoreVocabularyListDto = z.infer<typeof coreVocabularyListSchema>;

export const addCoreVocabularySchema = z.object({
  terms: z.array(z.string().trim().min(1).max(120)).min(1).max(50),
});

export type AddCoreVocabularyDto = z.infer<typeof addCoreVocabularySchema>;

export const addCoreVocabularyResultSchema = z.object({
  addedCount: z.number().int(),
  skippedCount: z.number().int(),
});

export type AddCoreVocabularyResultDto = z.infer<typeof addCoreVocabularyResultSchema>;

export const quickAddVocabularySchema = z.object({
  term: z.string().trim().min(1).max(120),
  tags: z.array(z.string().trim().max(40)).optional(),
});

export type QuickAddVocabularyDto = z.infer<typeof quickAddVocabularySchema>;

export const quickAddVocabularyResultSchema = z.object({
  item: userVocabularyItemSchema,
  alreadyExisted: z.boolean(),
});

export type QuickAddVocabularyResultDto = z.infer<typeof quickAddVocabularyResultSchema>;

export const submitReviewSchema = z.object({
  userVocabularyId: z.string(),
  rating: reviewRatingApiSchema,
});

export type SubmitReviewDto = z.infer<typeof submitReviewSchema>;

export const submitReviewResultSchema = z.object({
  userVocabularyId: z.string(),
  nextDueAt: z.string(),
  scheduledDays: z.number(),
  stability: z.number(),
  difficulty: z.number(),
  status: vocabStatusSchema,
});

export type SubmitReviewResultDto = z.infer<typeof submitReviewResultSchema>;

export const weakTranslationItemSchema = z.object({
  id: z.string(),
  lessonId: z.string(),
  sentenceId: z.string(),
  isPack: z.boolean(),
  packId: z.string().nullable(),
  viPrompt: z.string(),
  expectedEn: z.string(),
  lastUserTranslation: z.string(),
  lastScore: z.number().int(),
  createdAt: z.string(),
});

export type WeakTranslationItemDto = z.infer<typeof weakTranslationItemSchema>;

export const mistakeCategorySchema = z.enum([
  "GRAMMAR",
  "SPELLING",
  "WORD_CHOICE",
  "NATURALNESS",
  "STRUCTURE",
]);

export const translationExerciseItemSchema = z.object({
  sentenceId: z.string(),
  orderIndex: z.number().int(),
  viPrompt: z.string(),
  referenceEn: z.string().optional(),
  cefrLevel: cefrLevelSchema.nullable(),
  lastScore: z.number().int().nullable(),
});

export const translationLessonSetSchema = z.object({
  lessonId: z.string(),
  lessonTitle: z.string(),
  items: z.array(translationExerciseItemSchema),
});

export type TranslationLessonSetDto = z.infer<typeof translationLessonSetSchema>;

export const translationDirectionSchema = z.enum(["vi-en", "en-vi"]);
export type TranslationDirection = z.infer<typeof translationDirectionSchema>;

export const translationGradingModeSchema = z.enum(["exact", "ai"]);
export type TranslationGradingMode = z.infer<typeof translationGradingModeSchema>;

export const evaluateTranslationSchema = z.object({
  lessonId: z.string(),
  sentenceId: z.string(),
  userTranslation: z.string().trim().min(1).max(2000),
  direction: translationDirectionSchema.optional(),
  gradingMode: translationGradingModeSchema.optional(),
});

export type EvaluateTranslationDto = z.infer<typeof evaluateTranslationSchema>;

export const translationPackItemSchema = z.object({
  id: z.string(),
  viPrompt: z.string(),
  referenceEn: z.string().optional(),
  cefrLevel: cefrLevelSchema,
  lastScore: z.number().int().nullable(),
});

export const translationPackSchema = z.object({
  id: z.string(),
  titleVi: z.string(),
  titleEn: z.string(),
  cefrLevel: cefrLevelSchema,
  items: z.array(translationPackItemSchema),
});

export type TranslationPackDto = z.infer<typeof translationPackSchema>;

export const evaluatePackTranslationSchema = z.object({
  packId: z.string(),
  itemId: z.string(),
  userTranslation: z.string().trim().min(1).max(2000),
  direction: translationDirectionSchema.optional(),
  gradingMode: translationGradingModeSchema.optional(),
});

export type EvaluatePackTranslationDto = z.infer<typeof evaluatePackTranslationSchema>;

export const generateTranslationPackSchema = z.object({
  packId: z.string(),
  cefrLevel: cefrLevelSchema,
  count: z.number().int().min(1).max(15).default(10),
});

export type GenerateTranslationPackDto = z.infer<typeof generateTranslationPackSchema>;

export const generateTranslationPackResultSchema = z.object({
  packId: z.string(),
  items: z.array(translationPackItemSchema),
});

export type GenerateTranslationPackResultDto = z.infer<
  typeof generateTranslationPackResultSchema
>;

export const generateTopicTranslationSchema = z.object({
  topic: z.string().trim().min(2).max(120),
  cefrLevel: cefrLevelSchema.default("B1"),
  count: z.number().int().min(1).max(15).default(10),
  mode: z.enum(["sentences", "paragraph", "dialogue"]).optional(),
});

export type GenerateTopicTranslationDto = z.infer<
  typeof generateTopicTranslationSchema
>;

export const topicTranslationItemSchema = z.object({
  id: z.string(),
  topic: z.string(),
  cefrLevel: cefrLevelSchema,
  viPrompt: z.string(),
  referenceEn: z.string(),
  lastScore: z.number().int().nullable(),
  createdAt: z.string(),
  isParagraph: z.boolean().optional(),
});

export type TopicTranslationItemDto = z.infer<typeof topicTranslationItemSchema>;

export const evaluateTopicTranslationSchema = z.object({
  itemId: z.string().min(1),
  userTranslation: z.string().trim().min(1).max(4000),
  direction: translationDirectionSchema.optional(),
  gradingMode: translationGradingModeSchema.optional(),
});

export type EvaluateTopicTranslationDto = z.infer<
  typeof evaluateTopicTranslationSchema
>;

export const quickTranslateLanguageSchema = z.enum(["en", "vi"]);
export type QuickTranslateLanguage = z.infer<typeof quickTranslateLanguageSchema>;

export const quickTranslateSchema = z.object({
  texts: z.array(z.string().trim().min(1).max(2000)).min(1).max(25),
  sourceLang: quickTranslateLanguageSchema.default("en"),
  targetLang: quickTranslateLanguageSchema.default("vi"),
});

export type QuickTranslateDto = z.infer<typeof quickTranslateSchema>;

export const quickTranslateResponseSchema = z.object({
  translations: z.array(z.string()),
  cachedCount: z.number().int().min(0),
});

export type QuickTranslateResponseDto = z.infer<
  typeof quickTranslateResponseSchema
>;

export const readingParagraphSchema = z.object({
  en: z.string(),
  vi: z.string(),
});

export const readingQuestionSchema = z.object({
  question: z.string(),
  options: z.array(z.string()).min(2),
  correctIndex: z.number().int().min(0),
  explanationVi: z.string(),
});

export const readingStorySchema = z.object({
  id: z.string(),
  cefrLevel: cefrLevelSchema,
  title: z.string(),
  titleVi: z.string(),
  topic: z.string(),
  imageUrl: z.string(),
  readingMinutes: z.number().int(),
  isGenerated: z.boolean(),
  paragraphs: z.array(readingParagraphSchema),
  questions: z.array(readingQuestionSchema),
});

export type ReadingStoryDto = z.infer<typeof readingStorySchema>;

export const generateReadingStorySchema = z.object({
  cefrLevel: cefrLevelSchema,
  topic: z.string().trim().max(120).optional(),
});

export type GenerateReadingStoryDto = z.infer<typeof generateReadingStorySchema>;

export const toeicPartSchema = z.union([
  z.literal(1),
  z.literal(2),
  z.literal(3),
  z.literal(4),
  z.literal(5),
  z.literal(6),
  z.literal(7),
]);
export type ToeicPart = z.infer<typeof toeicPartSchema>;

export const toeicPart1ItemSchema = z.object({
  id: z.string(),
  part: z.literal(1),
  imageUrl: z.string(),
  voice: z.string(),
  statements: z.array(z.string()).length(4),
  correctIndex: z.number().int().min(0).max(3),
  explanationVi: z.string(),
  explanationEn: z.string().optional(),
  isGenerated: z.boolean().default(false),
});

export const toeicPart2ItemSchema = z.object({
  id: z.string(),
  part: z.literal(2),
  questionVoice: z.string(),
  responseVoice: z.string(),
  questionText: z.string(),
  responses: z.array(z.string()).length(3),
  correctIndex: z.number().int().min(0).max(2),
  questionType: z.string(),
  explanationVi: z.string(),
  explanationEn: z.string().optional(),
  isGenerated: z.boolean().default(false),
});

export const toeicDialogueLineSchema = z.object({
  speaker: z.string(),
  voice: z.string(),
  text: z.string(),
});

export const toeicQuestionSchema = z.object({
  question: z.string(),
  options: z.array(z.string()).length(4),
  correctIndex: z.number().int().min(0).max(3),
  explanationVi: z.string(),
  explanationEn: z.string().optional(),
});

export const toeicPart3ItemSchema = z.object({
  id: z.string(),
  part: z.literal(3),
  contextLabel: z.string(),
  lines: z.array(toeicDialogueLineSchema).min(3),
  questions: z.array(toeicQuestionSchema).min(2),
  isGenerated: z.boolean().default(false),
});

export const toeicPart4ItemSchema = z.object({
  id: z.string(),
  part: z.literal(4),
  talkType: z.string(),
  voice: z.string(),
  transcript: z.string(),
  questions: z.array(toeicQuestionSchema).min(2),
  isGenerated: z.boolean().default(false),
});

export const toeicPart5ItemSchema = z.object({
  id: z.string(),
  part: z.literal(5),
  grammarPoint: z.string(),
  sentence: z.string(),
  options: z.array(z.string()).length(4),
  correctIndex: z.number().int().min(0).max(3),
  explanationVi: z.string(),
  explanationEn: z.string().optional(),
  isGenerated: z.boolean().default(false),
});

export const toeicPart6BlankSchema = z.object({
  blankNumber: z.number().int().min(1).max(4),
  options: z.array(z.string()).length(4),
  correctIndex: z.number().int().min(0).max(3),
  explanationVi: z.string(),
  explanationEn: z.string().optional(),
});

export const toeicPart6ItemSchema = z.object({
  id: z.string(),
  part: z.literal(6),
  title: z.string(),
  passage: z.string(),
  questions: z.array(toeicPart6BlankSchema).length(4),
  isGenerated: z.boolean().default(false),
});

export const toeicPart7PassageSchema = z.object({
  label: z.string(),
  content: z.string(),
});

export const toeicPart7ItemSchema = z.object({
  id: z.string(),
  part: z.literal(7),
  passageType: z.enum(["Single", "Double", "Triple"]),
  title: z.string(),
  passages: z.array(toeicPart7PassageSchema).min(1).max(3),
  questions: z.array(toeicQuestionSchema).min(2),
  isGenerated: z.boolean().default(false),
});

export const toeicBankResponseSchema = z.object({
  part1: z.array(toeicPart1ItemSchema),
  part2: z.array(toeicPart2ItemSchema),
  part3: z.array(toeicPart3ItemSchema),
  part4: z.array(toeicPart4ItemSchema),
  part5: z.array(toeicPart5ItemSchema),
  part6: z.array(toeicPart6ItemSchema),
  part7: z.array(toeicPart7ItemSchema),
  completedIds: z.array(z.string()).default([]),
  wrongIds: z.array(z.string()).default([]),
  partAccuracy: z.record(z.string(), z.number().int()).default({}),
});

export type ToeicPart1ItemDto = z.infer<typeof toeicPart1ItemSchema>;
export type ToeicPart2ItemDto = z.infer<typeof toeicPart2ItemSchema>;
export type ToeicPart3ItemDto = z.infer<typeof toeicPart3ItemSchema>;
export type ToeicPart4ItemDto = z.infer<typeof toeicPart4ItemSchema>;
export type ToeicPart5ItemDto = z.infer<typeof toeicPart5ItemSchema>;
export type ToeicPart6ItemDto = z.infer<typeof toeicPart6ItemSchema>;
export type ToeicPart7ItemDto = z.infer<typeof toeicPart7ItemSchema>;
export type ToeicBankResponseDto = z.infer<typeof toeicBankResponseSchema>;

export const generateToeicItemSchema = z.object({
  part: toeicPartSchema,
  topic: z.string().trim().max(120).optional(),
  count: z.number().int().min(1).max(15).optional(),
});

export type GenerateToeicItemDto = z.infer<typeof generateToeicItemSchema>;

export const recordToeicAttemptSchema = z.object({
  itemId: z.string().min(1).max(120),
  part: toeicPartSchema,
  correctCount: z.number().int().min(0).max(50),
  totalCount: z.number().int().min(1).max(50),
});

export type RecordToeicAttemptDto = z.infer<typeof recordToeicAttemptSchema>;

export const translationMistakeSchema = z.object({
  category: mistakeCategorySchema,
  originalText: z.string(),
  correction: z.string(),
  explanationVi: z.string(),
});

export const translationEvaluationResultSchema = z.object({
  overallScore: z.number().int().min(0).max(100),
  dimensions: z.object({
    semantic: z.number().int().min(0).max(100),
    grammar: z.number().int().min(0).max(100),
    vocabulary: z.number().int().min(0).max(100),
    naturalness: z.number().int().min(0).max(100),
    spelling: z.number().int().min(0).max(100),
  }),
  correctedSentence: z.string(),
  alternatives: z.array(z.string()),
  mistakes: z.array(translationMistakeSchema),
  suggestedVocabulary: z.array(z.string()),
  originalEnglish: z.string(),
  isOfflineFallback: z.boolean().optional(),
});

export type TranslationEvaluationResultDto = z.infer<
  typeof translationEvaluationResultSchema
>;

export const writingModeSchema = z.enum([
  "SENTENCE_CONSTRUCTION",
  "SENTENCE_REWRITING",
  "GUIDED_WRITING",
  "PARAGRAPH_TRANSLATION",
  "LESSON_SUMMARIZATION",
  "FREE_WRITING",
  "VOCABULARY_WRITING",
]);
export type WritingModeDto = z.infer<typeof writingModeSchema>;

export const writingPromptItemSchema = z.object({
  mode: writingModeSchema,
  titleEn: z.string(),
  titleVi: z.string(),
  promptText: z.string(),
  targetVocab: z.array(z.string()),
});

export const writingPromptsResponseSchema = z.object({
  prompts: z.array(writingPromptItemSchema),
});

export type WritingPromptsResponseDto = z.infer<typeof writingPromptsResponseSchema>;

export const evaluateWritingSchema = z.object({
  lessonId: z.string().optional(),
  mode: writingModeSchema,
  promptText: z.string().min(1).max(2000),
  targetVocab: z.array(z.string()).optional(),
  userText: z.string().trim().min(3).max(5000),
});

export type EvaluateWritingDto = z.infer<typeof evaluateWritingSchema>;

export const writingEvaluationResultSchema = z.object({
  overallScore: z.number().int().min(0).max(100),
  improvedVersion: z.string(),
  feedbackVi: z.string(),
  mistakes: z.array(translationMistakeSchema),
  isOfflineFallback: z.boolean().optional(),
});

export type WritingEvaluationResultDto = z.infer<typeof writingEvaluationResultSchema>;

export const progressSummarySchema = z.object({
  totalLessons: z.number().int(),
  completedLessons: z.number().int(),
  vocabularyLearned: z.number().int(),
  vocabularyDue: z.number().int(),
  listeningAccuracy: z.number().int(),
  translationAverageScore: z.number().int(),
  writingAverageScore: z.number().int(),
  speakingAverageScore: z.number().int().optional().default(0),
  speakingSessionsCompleted: z.number().int().optional().default(0),
  toeicAverageScore: z.number().int().optional().default(0),
  toeicAttemptsCount: z.number().int().optional().default(0),
  studyStreakDays: z.number().int(),
  weeklyActivity: z.array(
    z.object({
      date: z.string(),
      attemptsCount: z.number().int(),
    }),
  ),
  topMistakes: z.array(
    z.object({
      id: z.string(),
      sourceType: z.string(),
      category: mistakeCategorySchema,
      originalText: z.string(),
      correction: z.string(),
      explanationVi: z.string(),
      occurrenceCount: z.number().int(),
    }),
  ),
  weeklyComparison: z
    .object({
      thisWeekMinutes: z.number().int(),
      lastWeekMinutes: z.number().int(),
      thisWeekDrills: z.number().int(),
      lastWeekDrills: z.number().int(),
      thisWeekWordsLearned: z.number().int(),
      lastWeekWordsLearned: z.number().int(),
      vocabularyMastered: z.number().int(),
    })
    .optional(),
  scoreTrend: z
    .array(
      z.object({
        date: z.string(),
        skill: z.enum(["LISTENING", "SPEAKING", "TRANSLATION", "TOEIC"]),
        score: z.number().int(),
      }),
    )
    .optional()
    .default([]),
  recentCompletions: z
    .array(
      z.object({
        id: z.string(),
        skill: z.enum(["LISTENING", "SPEAKING", "TRANSLATION", "TOEIC", "VOCABULARY"]),
        title: z.string(),
        scoreLabel: z.string(),
        completedAt: z.string(),
      }),
    )
    .optional()
    .default([]),
});

export type ProgressSummaryDto = z.infer<typeof progressSummarySchema>;

export const aiTaskConfigSchema = z.object({
  id: z.string(),
  task: z.string(),
  provider: z.string(),
  primaryModel: z.string(),
  fallbackModels: z.array(z.string()),
  systemPrompt: z.string(),
  promptVersion: z.number().int(),
  temperature: z.number(),
  maxOutputTokens: z.number().int(),
  timeoutMs: z.number().int(),
  retryCount: z.number().int(),
  allowPaidFallback: z.boolean(),
  enabled: z.boolean(),
});

export type AiTaskConfigDto = z.infer<typeof aiTaskConfigSchema>;

export const updateAiTaskConfigSchema = z.object({
  primaryModel: z.string().min(1).optional(),
  temperature: z.number().min(0).max(2).optional(),
  maxOutputTokens: z.number().int().min(128).max(16384).optional(),
  allowPaidFallback: z.boolean().optional(),
  enabled: z.boolean().optional(),
});

export type UpdateAiTaskConfigDto = z.infer<typeof updateAiTaskConfigSchema>;

export const importYouTubeLessonSchema = z.object({
  title: z.string().trim().min(2).max(200).optional(),
  youtubeUrl: z.string().trim().url(),
  category: z.string().trim().max(60).optional(),
  cefrLevel: cefrLevelSchema.optional(),
  subtitleText: z.string().max(500_000).optional(),
});

export type ImportYouTubeLessonDto = z.infer<typeof importYouTubeLessonSchema>;

export const aiCoachActionTabSchema = z.enum([
  "overview",
  "create",
  "listening",
  "speaking",
  "toeic",
  "reading",
  "translation",
  "vocabulary",
  "review",
  "progress",
]);

export type AiCoachActionTab = z.infer<typeof aiCoachActionTabSchema>;

export const aiCoachMessageSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().trim().min(1).max(2000),
});

export const aiCoachChatRequestSchema = z.object({
  message: z.string().trim().min(1).max(2000),
  history: z.array(aiCoachMessageSchema).max(12).default([]),
  uiLanguage: z.enum(["vi", "en"]).default("vi"),
});

export type AiCoachChatRequestDto = z.infer<typeof aiCoachChatRequestSchema>;

export const aiCoachChatResponseSchema = z.object({
  reply: z.string(),
  suggestedTab: aiCoachActionTabSchema.nullable().optional(),
  suggestedActionLabel: z.string().nullable().optional(),
});

export type AiCoachChatResponseDto = z.infer<typeof aiCoachChatResponseSchema>;

// ============================================================================
// AI Speaking Roleplay Contracts
// ============================================================================

export const roleplayMessageSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().trim().min(1).max(1500),
});

export type RoleplayMessageDto = z.infer<typeof roleplayMessageSchema>;

export const roleplayTurnRequestSchema = z.object({
  scenarioTitle: z.string().trim().min(2).max(150),
  aiRole: z.string().trim().min(2).max(150),
  cefrLevel: cefrLevelSchema.default("B1"),
  history: z.array(roleplayMessageSchema).max(20).default([]),
  userMessage: z.string().trim().min(1).max(1500),
  goalsEn: z.array(z.string()).max(6).optional().default([]),
  completedGoalIndices: z.array(z.number().int().min(0)).optional().default([]),
});

export type RoleplayTurnRequestDto = z.infer<typeof roleplayTurnRequestSchema>;

export const roleplayTurnResponseSchema = z.object({
  reply: z.string(),
  replyVi: z.string(),
  naturalAlternative: z.string().nullable().optional(),
  feedbackVi: z.string(),
  turnScore: z.number().int().min(0).max(100).optional(),
  completedGoalIndices: z.array(z.number().int().min(0)).optional().default([]),
  suggestedReplies: z.array(z.string()).max(3).default([]),
});

export type RoleplayTurnResponseDto = z.infer<typeof roleplayTurnResponseSchema>;

export const speakingSessionStatusSchema = z.enum(["IN_PROGRESS", "COMPLETED"]);
export type SpeakingSessionStatusDto = z.infer<typeof speakingSessionStatusSchema>;

export const speakingChatMessageSchema = z.object({
  id: z.string(),
  role: z.enum(["user", "assistant"]),
  content: z.string(),
  replyVi: z.string().optional(),
  naturalAlternative: z.string().nullable().optional(),
  feedbackVi: z.string().optional(),
  turnScore: z.number().int().min(0).max(100).optional(),
  timestamp: z.string(),
});

export type SpeakingChatMessageDto = z.infer<typeof speakingChatMessageSchema>;

export const speakingScenarioMetaSchema = z
  .object({
    descVi: z.string().optional(),
    descEn: z.string().optional(),
    image: z.string().optional(),
    emoji: z.string().optional(),
    accentBg: z.string().optional(),
    accentColor: z.string().optional(),
    gender: z.enum(["male", "female"]).optional(),
    voice: z.string().optional(),
    pitch: z.string().optional(),
    usefulVocab: z
      .array(
        z.object({
          term: z.string(),
          ipa: z.string(),
          vi: z.string(),
        }),
      )
      .optional(),
  })
  .nullable()
  .optional();

export type SpeakingScenarioMetaDto = z.infer<typeof speakingScenarioMetaSchema>;

export const speakingSessionSchema = z.object({
  id: z.string(),
  scenarioId: z.string(),
  scenarioTitleEn: z.string(),
  scenarioTitleVi: z.string(),
  personaName: z.string(),
  personaRole: z.string(),
  aiRole: z.string(),
  cefrLevel: cefrLevelSchema,
  status: speakingSessionStatusSchema,
  scenarioMeta: speakingScenarioMetaSchema,
  messages: z.array(speakingChatMessageSchema),
  goalsEn: z.array(z.string()),
  goalsVi: z.array(z.string()),
  completedGoalIndices: z.array(z.number().int().min(0)),
  turnCount: z.number().int().min(0),
  averageScore: z.number().int().min(0).max(100),
  completedAt: z.string().nullable().optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export type SpeakingSessionDto = z.infer<typeof speakingSessionSchema>;

export const startSpeakingSessionSchema = z.object({
  scenarioId: z.string().trim().min(1).max(120),
  scenarioTitleEn: z.string().trim().min(1).max(160),
  scenarioTitleVi: z.string().trim().min(1).max(160),
  personaName: z.string().trim().min(1).max(80),
  personaRole: z.string().trim().min(1).max(120),
  aiRole: z.string().trim().min(1).max(200),
  cefrLevel: cefrLevelSchema.default("B1"),
  openingEn: z.string().trim().min(1).max(1000),
  openingVi: z.string().trim().min(1).max(1000),
  goalsEn: z.array(z.string().trim().min(1)).max(6).default([]),
  goalsVi: z.array(z.string().trim().min(1)).max(6).default([]),
  scenarioMeta: speakingScenarioMetaSchema,
  forceNew: z.boolean().optional().default(false),
});

export type StartSpeakingSessionDto = z.infer<typeof startSpeakingSessionSchema>;

export const createCustomSpeakingSessionSchema = z.object({
  prompt: z.string().trim().max(300).default(""),
  cefrLevel: cefrLevelSchema.default("B1"),
  freeTalk: z.boolean().optional().default(false),
});

export type CreateCustomSpeakingSessionDto = z.infer<
  typeof createCustomSpeakingSessionSchema
>;

export const sendSpeakingTurnSchema = z.object({
  userMessage: z.string().trim().min(1).max(1500),
});

export type SendSpeakingTurnDto = z.infer<typeof sendSpeakingTurnSchema>;

export const sendSpeakingTurnResponseSchema = z.object({
  session: speakingSessionSchema,
  aiMessage: speakingChatMessageSchema,
  turnScore: z.number().int().min(0).max(100),
  newlyCompletedGoals: z.array(z.number().int().min(0)).default([]),
  suggestedReplies: z.array(z.string()).optional().default([]),
});

export type SendSpeakingTurnResponseDto = z.infer<typeof sendSpeakingTurnResponseSchema>;

// =========================================================================
// CUSTOM VOCABULARY DECKS (Shareable Public/Private + Bulk 100+ Words)
// =========================================================================

export const customDeckWordSchema = z.object({
  term: z.string().trim().min(1).max(120),
  ipa: z.string().nullable().optional().default(""),
  pos: z.string().nullable().optional().default("word"),
  cefr: z.string().nullable().optional().default("B1"),
  meaningVi: z.string().trim().min(1).max(300),
  exampleEn: z.string().optional().default(""),
  exampleVi: z.string().optional().default(""),
});

export type CustomDeckWordDto = z.infer<typeof customDeckWordSchema>;

export const customVocabDeckSchema = z.object({
  id: z.string(),
  userId: z.string(),
  authorName: z.string(),
  title: z.string(),
  description: z.string().optional().default(""),
  coverImage: z.string(),
  isPublic: z.boolean(),
  isOwner: z.boolean(),
  words: z.array(customDeckWordSchema),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export type CustomVocabDeckDto = z.infer<typeof customVocabDeckSchema>;

export const customDeckListSchema = z.object({
  mine: z.array(customVocabDeckSchema),
  community: z.array(customVocabDeckSchema),
});

export type CustomDeckListDto = z.infer<typeof customDeckListSchema>;

export const createCustomDeckSchema = z.object({
  title: z.string().trim().min(1).max(80),
  description: z.string().trim().max(240).optional().default(""),
  coverImage: z.string().max(100_000).optional(),
  isPublic: z.boolean().optional().default(false),
});

export type CreateCustomDeckDto = z.infer<typeof createCustomDeckSchema>;

export const updateCustomDeckSchema = z.object({
  title: z.string().trim().min(1).max(80).optional(),
  description: z.string().trim().max(240).optional(),
  coverImage: z.string().max(100_000).optional(),
  isPublic: z.boolean().optional(),
  words: z.array(customDeckWordSchema).max(500).optional(),
});

export type UpdateCustomDeckDto = z.infer<typeof updateCustomDeckSchema>;

export const bulkAddDeckWordsSchema = z.object({
  rawText: z.string().trim().min(1).max(20_000),
});

export type BulkAddDeckWordsDto = z.infer<typeof bulkAddDeckWordsSchema>;

export const aiGenerateDeckWordsSchema = z.object({
  topic: z.string().trim().min(2).max(160),
  cefrLevel: z.enum(["A1", "A2", "B1", "B2", "C1", "C2"]).optional().default("B1"),
  count: z.coerce.number().int().min(10).max(100).optional().default(20),
});

export type AiGenerateDeckWordsDto = z.infer<typeof aiGenerateDeckWordsSchema>;

export const grammarDifficultySchema = z.enum(["EASY", "MEDIUM", "HARD"]);
export type GrammarDifficultyDto = z.infer<typeof grammarDifficultySchema>;

export const grammarExerciseSchema = z.object({
  id: z.string(),
  type: z.enum(["fill", "mcq"]),
  prompt: z.string(),
  verbHint: z.string().optional(),
  options: z.array(z.string()).min(2).max(4).optional(),
  answer: z.string(),
  acceptedAnswers: z.array(z.string()).optional(),
  signalWord: z.string().optional(),
  explanationVi: z.string(),
  explanationEn: z.string(),
});

export type GrammarExerciseDto = z.infer<typeof grammarExerciseSchema>;

export const generateGrammarExercisesSchema = z.object({
  tenseId: z.string().trim().min(1).max(80),
  tenseNameEn: z.string().trim().min(1).max(120),
  tenseNameVi: z.string().trim().min(1).max(120),
  difficulty: grammarDifficultySchema.optional().default("MEDIUM"),
  count: z.coerce.number().int().min(3).max(15).optional().default(8),
  existingPrompts: z.array(z.string().max(240)).max(25).optional().default([]),
});

export type GenerateGrammarExercisesDto = z.infer<typeof generateGrammarExercisesSchema>;

export const generateGrammarExercisesResponseSchema = z.object({
  items: z.array(grammarExerciseSchema),
});

export type GenerateGrammarExercisesResponseDto = z.infer<
  typeof generateGrammarExercisesResponseSchema
>;

export const liveCallModeSchema = z.enum(["bilingual_tutor", "english_only"]);
export type LiveCallModeDto = z.infer<typeof liveCallModeSchema>;

export const liveCallHistoryMessageSchema = z.object({
  role: z.enum(["user", "assistant"]),
  text: z.string().max(1200),
});
export type LiveCallHistoryMessageDto = z.infer<typeof liveCallHistoryMessageSchema>;

export const liveCallTurnRequestSchema = z.object({
  userMessage: z.string().trim().min(1).max(1200),
  cefrLevel: cefrLevelSchema.optional().default("B1"),
  topic: z.string().trim().max(160).optional(),
  mode: liveCallModeSchema.optional().default("bilingual_tutor"),
  history: z.array(liveCallHistoryMessageSchema).max(16).optional().default([]),
});
export type LiveCallTurnRequestDto = z.infer<typeof liveCallTurnRequestSchema>;

export const liveCallSaveSessionSchema = z.object({
  topic: z.string().trim().min(1).max(160),
  cefrLevel: cefrLevelSchema.optional().default("B1"),
  mode: liveCallModeSchema.optional().default("bilingual_tutor"),
  durationSeconds: z.coerce.number().int().min(0).max(14400).optional().default(0),
  turns: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        text: z.string().min(1).max(2000),
        viSubtitle: z.string().max(2000).optional(),
        correction: z.string().max(1000).optional(),
      }),
    )
    .min(1)
    .max(200),
});
export type LiveCallSaveSessionDto = z.infer<typeof liveCallSaveSessionSchema>;

export const liveCallSttResponseSchema = z.object({
  text: z.string(),
});
export type LiveCallSttResponseDto = z.infer<typeof liveCallSttResponseSchema>;

// ============================================================================
// LUMA COACH v3.1 — PHASE 2 CONTRACTS (/api/v1/coach/*)
// ============================================================================

export const coachAssessedLevelSchema = z.enum([
  "PRE_A1",
  "A1",
  "A2",
  "B1",
  "B2",
  "C1",
  "C2",
]);
export type CoachAssessedLevelDto = z.infer<typeof coachAssessedLevelSchema>;

export const coachModeSchema = z.enum(["GUIDED", "FREE"]);
export type CoachModeDto = z.infer<typeof coachModeSchema>;

export const coachGoalStatusSchema = z.enum([
  "ACTIVE",
  "ACHIEVED",
  "MAINTENANCE",
  "PAUSED",
]);
export type CoachGoalStatusDto = z.infer<typeof coachGoalStatusSchema>;

export const coachVerificationStatusSchema = z.enum([
  "UNVERIFIED",
  "PARTIALLY_VERIFIED",
  "FULLY_VERIFIED",
]);
export type CoachVerificationStatusDto = z.infer<typeof coachVerificationStatusSchema>;

export const coachSkillSchema = z.enum([
  "listening",
  "reading",
  "grammarVocab",
  "writing",
  "speaking",
]);
export type CoachSkillDto = z.infer<typeof coachSkillSchema>;

export const coachMasteryStatusSchema = z.enum([
  "NOT_STARTED",
  "LEARNING",
  "PROVISIONAL_MASTERED",
  "REVIEWING",
  "MASTERED",
  "RELAPSED",
  "NEEDS_REVIEW",
]);
export type CoachMasteryStatusDto = z.infer<typeof coachMasteryStatusSchema>;

export const coachLessonTypeSchema = z.enum([
  "BALANCED",
  "SPEAKING_FOCUS",
  "LISTENING_FOCUS",
  "READING_FOCUS",
  "VOCABULARY_FOCUS",
  "GRAMMAR_REPAIR",
  "WRITING_WORKSHOP",
  "REVIEW",
  "CHALLENGE",
  "REMEDIAL",
]);
export type CoachLessonTypeDto = z.infer<typeof coachLessonTypeSchema>;

export const coachSessionStatusSchema = z.enum([
  "GENERATING",
  "VALIDATING",
  "READY",
  "IN_PROGRESS",
  "GRADING",
  "COMPLETED_PENDING_GRADE",
  "COMPLETED",
  "FAILED",
]);
export type CoachSessionStatusDto = z.infer<typeof coachSessionStatusSchema>;

export const coachExamTypeSchema = z.enum([
  "PLACEMENT",
  "CHALLENGE",
  "WEEKLY_CHECK",
  "LEVEL_UP",
  "SUPPLEMENTAL_SPEAKING",
]);
export type CoachExamTypeDto = z.infer<typeof coachExamTypeSchema>;

export const coachExamStatusSchema = z.enum([
  "GENERATING",
  "IN_PROGRESS",
  "GRADING",
  "COMPLETED_PENDING_GRADE",
  "COMPLETED",
  "FAILED",
  "EXPIRED",
]);
export type CoachExamStatusDto = z.infer<typeof coachExamStatusSchema>;

export const coachInputModeSchema = z.enum(["CHOICE", "TEXT", "VOICE_STT"]);
export type CoachInputModeDto = z.infer<typeof coachInputModeSchema>;

export const coachGradingStatusSchema = z.enum([
  "PENDING_GRADE",
  "GRADED",
  "FAILED",
  "DISPUTED",
]);
export type CoachGradingStatusDto = z.infer<typeof coachGradingStatusSchema>;

export const coachQuestionReportStatusSchema = z.enum([
  "REPORTED",
  "UNDER_REVIEW",
  "CONFIRMED_INVALID",
  "DISMISSED",
]);
export type CoachQuestionReportStatusDto = z.infer<
  typeof coachQuestionReportStatusSchema
>;

export const coachProfileSchema = z.object({
  id: z.string(),
  userId: z.string(),
  mode: coachModeSchema,
  goal: z.string(),
  goalStatus: coachGoalStatusSchema,
  hasMicrophone: z.boolean(),
  assessedLevel: coachAssessedLevelSchema,
  verifiedLevel: coachAssessedLevelSchema,
  learningLevel: cefrLevelSchema,
  targetLevel: cefrLevelSchema,
  verificationStatus: coachVerificationStatusSchema,
  curriculumCode: z.string(),
  curriculumVersion: z.string(),
  policyVersion: z.string(),
  skillProfiles: z.record(z.string(), z.unknown()),
  version: z.number().int(),
  updatedAt: z.string(),
});
export type CoachProfileDto = z.infer<typeof coachProfileSchema>;

export const updateCoachProfileSchema = z.object({
  mode: coachModeSchema.optional(),
  goal: z.string().trim().min(1).max(80).optional(),
  goalStatus: coachGoalStatusSchema.optional(),
  hasMicrophone: z.boolean().optional(),
  targetLevel: cefrLevelSchema.optional(),
  curriculumCode: z.string().trim().min(2).max(60).optional(),
  expectedVersion: z.number().int().min(1).optional(),
});
export type UpdateCoachProfileDto = z.infer<typeof updateCoachProfileSchema>;

export const coachRoadmapCompetencySchema = z.object({
  code: z.string(),
  cefrLevel: cefrLevelSchema,
  skill: coachSkillSchema,
  tier: z.string(),
  canDoEn: z.string(),
  canDoVi: z.string(),
  orderIndex: z.number().int(),
  prerequisiteCodes: z.array(z.string()),
  conceptCodes: z.array(z.string()),
  status: coachMasteryStatusSchema,
  masteryScore: z.number().int().min(0).max(100),
  assessmentConfidence: z.number().min(0).max(1),
  remainingContextsForMastered: z.number().int().min(0),
  unlocked: z.boolean(),
});
export type CoachRoadmapCompetencyDto = z.infer<typeof coachRoadmapCompetencySchema>;

export const coachRoadmapResponseSchema = z.object({
  profile: coachProfileSchema,
  curriculumCode: z.string(),
  curriculumVersion: z.string(),
  supportedLevels: z.array(cefrLevelSchema),
  masteryGate: z.object({
    level: cefrLevelSchema,
    readyForLevelUpExam: z.boolean(),
    weightedCoveragePct: z.number(),
    criticalMasteredCount: z.number().int(),
    criticalTotalCount: z.number().int(),
    weakestSkill: coachSkillSchema.nullable(),
    blockingReasonsVi: z.array(z.string()),
  }),
  dueReviewCount: z.number().int().min(0),
  activeMistakeCount: z.number().int().min(0),
  pendingVoiceCompetencyCodes: z.array(z.string()),
  competencies: z.array(coachRoadmapCompetencySchema),
});
export type CoachRoadmapResponseDto = z.infer<typeof coachRoadmapResponseSchema>;

export const startCoachPlacementSchema = z.object({
  idempotencyKey: z.string().trim().min(4).max(120).optional(),
  hasMicrophone: z.boolean().default(true),
  targetLevel: cefrLevelSchema.default("A2"),
  goal: z.string().trim().min(1).max(80).default("general"),
});
export type StartCoachPlacementDto = z.infer<typeof startCoachPlacementSchema>;

export const coachPlacementQuestionSchema = z.object({
  itemKey: z.string(),
  itemCode: z.string(),
  skill: coachSkillSchema,
  cefrLevel: cefrLevelSchema,
  difficultyScore: z.number(),
  blockType: z.string(),
  inputMode: coachInputModeSchema,
  payload: z.record(z.string(), z.unknown()),
});
export type CoachPlacementQuestionDto = z.infer<typeof coachPlacementQuestionSchema>;

export const coachPlacementSessionSchema = z.object({
  examId: z.string(),
  status: coachExamStatusSchema,
  hasMicrophone: z.boolean(),
  answeredCount: z.number().int().min(0),
  minimumRequiredItems: z.number().int().min(1),
  nextQuestion: coachPlacementQuestionSchema.nullable(),
  canComplete: z.boolean(),
});
export type CoachPlacementSessionDto = z.infer<typeof coachPlacementSessionSchema>;

export const submitCoachPlacementAnswerSchema = z.object({
  idempotencyKey: z.string().trim().min(4).max(120),
  itemKey: z.string().trim().min(1).max(120),
  inputMode: coachInputModeSchema,
  answerText: z.string().max(4000).optional(),
  selectedIndex: z.number().int().min(0).max(10).optional(),
  sttWordCount: z.number().int().min(0).max(2000).optional(),
  audioDurationSec: z.number().min(0).max(600).optional(),
});
export type SubmitCoachPlacementAnswerDto = z.infer<
  typeof submitCoachPlacementAnswerSchema
>;

export const coachPlacementAnswerResponseSchema = z.object({
  examId: z.string(),
  itemKey: z.string(),
  score: z.number().int().min(0).max(100),
  passed: z.boolean(),
  estimatedTheta: z.number(),
  answeredCount: z.number().int().min(0),
  canComplete: z.boolean(),
  nextQuestion: coachPlacementQuestionSchema.nullable(),
});
export type CoachPlacementAnswerResponseDto = z.infer<
  typeof coachPlacementAnswerResponseSchema
>;

export const completeCoachPlacementResponseSchema = z.object({
  examId: z.string(),
  assessedLevel: coachAssessedLevelSchema,
  verifiedLevel: coachAssessedLevelSchema,
  learningLevel: cefrLevelSchema,
  verificationStatus: coachVerificationStatusSchema,
  pendingVoiceCompetencyCodes: z.array(z.string()),
  skillProfiles: z.record(z.string(), z.unknown()),
  summaryVi: z.string(),
});
export type CompleteCoachPlacementResponseDto = z.infer<
  typeof completeCoachPlacementResponseSchema
>;

export const createCoachSessionSchema = z.object({
  idempotencyKey: z.string().trim().min(4).max(120).optional(),
  preferredLessonType: coachLessonTypeSchema.optional(),
  preferredSkill: coachSkillSchema.optional(),
  focusCompetencyCode: z.string().trim().min(1).max(120).optional(),
});
export type CreateCoachSessionDto = z.infer<typeof createCoachSessionSchema>;

export const coachSessionBlockSchema = z.object({
  itemKey: z.string(),
  itemId: z.string(),
  itemCode: z.string(),
  competencyCode: z.string(),
  conceptCodes: z.array(z.string()),
  cefrLevel: cefrLevelSchema,
  skill: coachSkillSchema,
  blockType: z.string(),
  itemFamily: z.string(),
  contextCategory: z.string(),
  inputMode: coachInputModeSchema,
  payload: z.record(z.string(), z.unknown()),
  serverHintsUsed: z.number().int().min(0),
  completed: z.boolean(),
  lastScore: z.number().int().min(0).max(100).nullable(),
  gradingStatus: coachGradingStatusSchema.nullable(),
});
export type CoachSessionBlockDto = z.infer<typeof coachSessionBlockSchema>;

export const coachConceptBriefSchema = z.object({
  titleVi: z.string(),
  titleEn: z.string(),
  explanationVi: z.string(),
  teachingNotesVi: z.string().nullable().optional(),
  examples: z
    .array(z.object({ en: z.string(), vi: z.string() }))
    .default([]),
  commonMistakes: z
    .array(
      z.object({
        wrongEn: z.string(),
        rightEn: z.string(),
        whyVi: z.string(),
      }),
    )
    .default([]),
});
export type CoachConceptBriefDto = z.infer<typeof coachConceptBriefSchema>;

export const coachSessionSchema = z.object({
  id: z.string(),
  idempotencyKey: z.string(),
  lessonType: coachLessonTypeSchema,
  status: coachSessionStatusSchema,
  primarySkill: coachSkillSchema,
  targetCompetencyCodes: z.array(z.string()),
  pendingGradeCount: z.number().int().min(0),
  conceptBrief: coachConceptBriefSchema.nullable().optional(),
  blocks: z.array(coachSessionBlockSchema),
  version: z.number().int(),
  completedAt: z.string().nullable(),
  createdAt: z.string(),
});
export type CoachSessionDto = z.infer<typeof coachSessionSchema>;

export const requestCoachHintSchema = z.object({
  itemKey: z.string().trim().min(1).max(120),
});
export type RequestCoachHintDto = z.infer<typeof requestCoachHintSchema>;

export const askCoachTutorSchema = z.object({
  itemKey: z.string().trim().min(1).max(120),
  question: z.string().trim().min(2).max(500),
  lastAnswerText: z.string().max(1000).optional(),
  history: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        text: z.string().max(1200),
      }),
    )
    .max(10)
    .optional(),
});
export type AskCoachTutorDto = z.infer<typeof askCoachTutorSchema>;

export const coachTutorReplySchema = z.object({
  replyVi: z.string(),
  itemKey: z.string(),
});
export type CoachTutorReplyDto = z.infer<typeof coachTutorReplySchema>;

export const coachHintResponseSchema = z.object({
  sessionId: z.string(),
  itemKey: z.string(),
  hintTier: z.number().int().min(1).max(3),
  serverHintsUsed: z.number().int().min(1),
  hintTextVi: z.string(),
  guidedCapApplied: z.boolean(),
  solutionViewed: z.boolean(),
});
export type CoachHintResponseDto = z.infer<typeof coachHintResponseSchema>;

export const submitCoachAttemptSchema = z.object({
  idempotencyKey: z.string().trim().min(4).max(120),
  itemKey: z.string().trim().min(1).max(120),
  inputMode: coachInputModeSchema,
  answerText: z.string().max(4000).optional(),
  selectedIndex: z.number().int().min(0).max(10).optional(),
  sttWordCount: z.number().int().min(0).max(2000).optional(),
  audioDurationSec: z.number().min(0).max(600).optional(),
  hasWordTimestamps: z.boolean().optional(),
});
export type SubmitCoachAttemptDto = z.infer<typeof submitCoachAttemptSchema>;

export const coachSubmitAttemptResponseSchema = z.object({
  attemptId: z.string(),
  sessionId: z.string(),
  sessionStatus: coachSessionStatusSchema,
  itemKey: z.string(),
  gradingStatus: coachGradingStatusSchema,
  serverHintsUsed: z.number().int().min(0),
  serverAttemptNo: z.number().int().min(1),
  rawScore: z.number().int().min(0).max(100).nullable(),
  effectiveScore: z.number().int().min(0).max(100).nullable(),
  passed: z.boolean().nullable(),
  explanationVi: z.string(),
  conceptIds: z.array(z.string()),
  teachingLoopAction: z.enum(["NONE", "REEXPLAIN_RETRY", "NEEDS_REVIEW"]),
  masteryStatus: coachMasteryStatusSchema,
  masteryScore: z.number().int().min(0).max(100),
  correctIndex: z.number().int().nullable().optional(),
  deduplicated: z.boolean(),
});
export type CoachSubmitAttemptResponseDto = z.infer<
  typeof coachSubmitAttemptResponseSchema
>;

export const startCoachExamSchema = z.object({
  idempotencyKey: z.string().trim().min(4).max(120).optional(),
  examType: z.enum(["CHALLENGE", "WEEKLY_CHECK", "LEVEL_UP", "SUPPLEMENTAL_SPEAKING"]),
  targetLevel: cefrLevelSchema.default("A1"),
  hasMicrophone: z.boolean().optional(),
});
export type StartCoachExamDto = z.infer<typeof startCoachExamSchema>;

export const coachExamSchema = z.object({
  id: z.string(),
  examType: coachExamTypeSchema,
  targetLevel: cefrLevelSchema,
  status: coachExamStatusSchema,
  blueprintVersion: z.string(),
  rubricVersion: z.string(),
  hasMicrophone: z.boolean(),
  items: z.array(coachPlacementQuestionSchema),
  overallScore: z.number().int().min(0).max(100).nullable(),
  passed: z.boolean().nullable(),
  verificationStatus: coachVerificationStatusSchema,
  remedialRequired: z.boolean(),
  remedialCompetencyCodes: z.array(z.string()),
  cooldownUntil: z.string().nullable(),
  version: z.number().int(),
  createdAt: z.string(),
});
export type CoachExamDto = z.infer<typeof coachExamSchema>;

export const submitCoachExamSchema = z.object({
  idempotencyKey: z.string().trim().min(4).max(120),
  answers: z
    .array(
      z.object({
        itemKey: z.string().trim().min(1).max(120),
        inputMode: coachInputModeSchema,
        answerText: z.string().max(4000).optional(),
        selectedIndex: z.number().int().min(0).max(10).optional(),
        sttWordCount: z.number().int().min(0).max(2000).optional(),
        audioDurationSec: z.number().min(0).max(600).optional(),
      }),
    )
    .min(1)
    .max(50),
});
export type SubmitCoachExamDto = z.infer<typeof submitCoachExamSchema>;

export const coachExamResultSchema = z.object({
  examId: z.string(),
  examType: coachExamTypeSchema,
  targetLevel: cefrLevelSchema,
  status: coachExamStatusSchema,
  overallScore: z.number().int().min(0).max(100),
  passed: z.boolean(),
  verificationStatus: coachVerificationStatusSchema,
  promotedVerifiedLevel: coachAssessedLevelSchema,
  newLearningLevel: cefrLevelSchema,
  remedialRequired: z.boolean(),
  remedialCompetencyCodes: z.array(z.string()),
  skillResults: z.record(z.string(), z.number()),
  summaryVi: z.string(),
});
export type CoachExamResultDto = z.infer<typeof coachExamResultSchema>;

export const reportCoachAttemptSchema = z.object({
  reason: z.string().trim().min(5).max(500),
});
export type ReportCoachAttemptDto = z.infer<typeof reportCoachAttemptSchema>;

export const reviewCoachReportSchema = z.object({
  nextStatus: z.enum(["UNDER_REVIEW", "CONFIRMED_INVALID", "DISMISSED"]),
  adminNote: z.string().trim().max(500).optional(),
  revokeItem: z.boolean().optional().default(false),
});
export type ReviewCoachReportDto = z.infer<typeof reviewCoachReportSchema>;

export const coachAttemptReportResponseSchema = z.object({
  attemptId: z.string(),
  assessmentItemId: z.string().nullable(),
  reportStatus: coachQuestionReportStatusSchema,
  masteryRecomputed: z.boolean(),
  recomputedMasteryStatus: coachMasteryStatusSchema.nullable(),
  recomputedMasteryScore: z.number().int().min(0).max(100).nullable(),
});
export type CoachAttemptReportResponseDto = z.infer<
  typeof coachAttemptReportResponseSchema
>;

export const coachMistakeItemSchema = z.object({
  id: z.string(),
  conceptCode: z.string(),
  conceptTitleVi: z.string().optional(),
  status: z.string(),
  occurrences: z.number().int(),
  lastWrongSample: z.string().nullable(),
  explanationVi: z.string().nullable(),
  lastSeenAt: z.string(),
});
export type CoachMistakeItemDto = z.infer<typeof coachMistakeItemSchema>;

export const coachMistakeListSchema = z.array(coachMistakeItemSchema);

export const coachReviewItemSchema = z.object({
  id: z.string(),
  targetType: z.enum(["COMPETENCY", "CONCEPT_MISTAKE"]),
  targetKey: z.string(),
  targetTitleVi: z.string().optional(),
  state: z.string(),
  stability: z.number(),
  difficulty: z.number(),
  reps: z.number().int(),
  lapses: z.number().int(),
  nextDueAt: z.string(),
});
export type CoachReviewItemDto = z.infer<typeof coachReviewItemSchema>;
export const coachReviewListSchema = z.array(coachReviewItemSchema);

export const coachGraduationReportSchema = z.object({
  userId: z.string(),
  curriculumCode: z.string(),
  curriculumVersion: z.string(),
  verifiedLevel: coachAssessedLevelSchema,
  learningLevel: cefrLevelSchema,
  targetLevel: cefrLevelSchema,
  verificationStatus: coachVerificationStatusSchema,
  goalStatus: coachGoalStatusSchema,
  totalCompetencies: z.number().int().min(0),
  masteredCompetencies: z.number().int().min(0),
  provisionalCompetencies: z.number().int().min(0),
  completionPct: z.number().min(0).max(100),
  skillAverages: z.record(z.string(), z.number()),
  strongestSkill: coachSkillSchema.nullable(),
  weakestSkill: coachSkillSchema.nullable(),
  recentExamsPassed: z.number().int().min(0),
  recommendedNextTracks: z.array(
    z.object({
      code: z.string(),
      titleVi: z.string(),
      titleEn: z.string(),
    }),
  ),
  summaryVi: z.string(),
  generatedAt: z.string(),
});
export type CoachGraduationReportDto = z.infer<
  typeof coachGraduationReportSchema
>;

export const aiCostSummaryItemSchema = z.object({
  provider: z.string(),
  model: z.string(),
  task: z.string(),
  requestCount: z.number().int().min(0),
  successCount: z.number().int().min(0),
  failedCount: z.number().int().min(0),
  blockedCount: z.number().int().min(0),
  promptTokens: z.number().int().min(0),
  completionTokens: z.number().int().min(0),
  estimatedCostUsd: z.number().min(0),
  avgLatencyMs: z.number().int().min(0),
});

export const aiCostSummarySchema = z.object({
  windowDays: z.number().int().min(1).max(90),
  dailyPaidBudgetUsd: z.number().min(0),
  allowPaidFallback: z.boolean(),
  todayEstimatedPaidUsd: z.number().min(0),
  windowEstimatedPaidUsd: z.number().min(0),
  totalRequests: z.number().int().min(0),
  freeRequests: z.number().int().min(0),
  blockedPolicyRequests: z.number().int().min(0),
  byModelTask: z.array(aiCostSummaryItemSchema),
  generatedAt: z.string(),
});
export type AiCostSummaryDto = z.infer<typeof aiCostSummarySchema>;






