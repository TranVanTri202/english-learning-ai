import {
  addCoreVocabularyResultSchema,
  aiCostSummarySchema,
  authResponseSchema,
  checkListeningResultSchema,
  checkListeningWordResultSchema,
  coreVocabularyListSchema,
  customDeckListSchema,
  customVocabDeckSchema,
  healthResponseSchema,
  lessonSchema,
  listeningExerciseSetSchema,
  listeningHintResultSchema,
  listeningHistorySchema,
  paginatedLessonsSchema,
  paginatedVocabularySchema,
  processingJobSchema,
  quickAddVocabularyResultSchema,
  quickTranslateResponseSchema,
  readingStorySchema,
  roleplayTurnResponseSchema,
  sendSpeakingTurnResponseSchema,
  generateGrammarExercisesResponseSchema,
  liveCallSttResponseSchema,
  type GenerateGrammarExercisesDto,
  type GenerateGrammarExercisesResponseDto,
  type LiveCallSaveSessionDto,
  type LiveCallSttResponseDto,
  type LiveCallTurnRequestDto,
  coachAttemptReportResponseSchema,
  coachExamResultSchema,
  coachExamSchema,
  coachGraduationReportSchema,
  coachHintResponseSchema,
  coachMistakeListSchema,
  coachPlacementAnswerResponseSchema,
  coachPlacementSessionSchema,
  coachProfileSchema,
  coachReviewListSchema,
  coachRoadmapResponseSchema,
  coachSessionSchema,
  coachSubmitAttemptResponseSchema,
  coachTutorReplySchema,
  completeCoachPlacementResponseSchema,
  type AiCostSummaryDto,
  type AskCoachTutorDto,
  type CoachAttemptReportResponseDto,
  type CoachExamDto,
  type CoachExamResultDto,
  type CoachGraduationReportDto,
  type CoachHintResponseDto,
  type CoachMistakeItemDto,
  type CoachPlacementAnswerResponseDto,
  type CoachPlacementSessionDto,
  type CoachProfileDto,
  type CoachReviewItemDto,
  type CoachRoadmapResponseDto,
  type CoachSessionDto,
  type CoachSubmitAttemptResponseDto,
  type CoachTutorReplyDto,
  type CompleteCoachPlacementResponseDto,
  type CreateCoachSessionDto,
  type ReportCoachAttemptDto,
  type RequestCoachHintDto,
  type ReviewCoachReportDto,
  type StartCoachExamDto,
  type StartCoachPlacementDto,
  type SubmitCoachAttemptDto,
  type SubmitCoachExamDto,
  type SubmitCoachPlacementAnswerDto,
  type UpdateCoachProfileDto,
  speakingSessionSchema,
  toeicBankResponseSchema,
  revealListeningWordResultSchema,
  submitReviewResultSchema,
  transcriptSchema,
  translationEvaluationResultSchema,
  translationLessonSetSchema,
  translationPackSchema,
  generateTranslationPackResultSchema,
  topicTranslationItemSchema,
  userPreferenceSchema,
  userProfileSchema,
  userVocabularyItemSchema,
  vocabularyLookupResponseSchema,
  weakTranslationItemSchema,
  writingEvaluationResultSchema,
  writingPromptsResponseSchema,
  aiTaskConfigSchema,
  aiCoachChatResponseSchema,
  progressSummarySchema,
  type AiCoachChatRequestDto,
  type AiCoachChatResponseDto,
  type AddCoreVocabularyDto,
  type AddCoreVocabularyResultDto,
  type AiTaskConfigDto,
  type AuthResponseDto,
  type AiGenerateDeckWordsDto,
  type BulkAddDeckWordsDto,
  type CreateCustomDeckDto,
  type CustomDeckListDto,
  type CustomVocabDeckDto,
  type UpdateCustomDeckDto,
  type CheckListeningDto,
  type CheckListeningResultDto,
  type CheckListeningWordDto,
  type CheckListeningWordResultDto,
  type CoreVocabularyListDto,
  type RevealListeningWordDto,
  type RevealListeningWordResultDto,
  type CreateLessonDto,
  type EvaluatePackTranslationDto,
  type EvaluateTopicTranslationDto,
  type EvaluateTranslationDto,
  type GenerateTopicTranslationDto,
  type GenerateTranslationPackDto,
  type GenerateTranslationPackResultDto,
  type QuickTranslateDto,
  type QuickTranslateResponseDto,
  type TopicTranslationItemDto,
  type GenerateReadingStoryDto,
  type ReadingStoryDto,
  type GenerateToeicItemDto,
  type RecordToeicAttemptDto,
  type ToeicBankResponseDto,
  type EvaluateWritingDto,
  type HealthResponse,
  type ImportUrlLessonDto,
  type ImportYouTubeLessonDto,
  type LessonDto,
  type ListeningDifficultyApi,
  type ListeningExerciseSetDto,
  type ListeningHintDto,
  type ListeningHintResultDto,
  type ListeningHistoryDto,
  type ListeningModeApi,
  type LoginDto,
  type PaginatedLessonsDto,
  type PaginatedVocabularyDto,
  type ProcessingJobDto,
  type ProgressSummaryDto,
  type QuickAddVocabularyDto,
  type QuickAddVocabularyResultDto,
  type RegisterDto,
  type SaveVocabularyDto,
  type SubmitReviewDto,
  type SubmitReviewResultDto,
  type TranscriptDto,
  type TranslationEvaluationResultDto,
  type TranslationLessonSetDto,
  type WeakTranslationItemDto,
  type TranslationPackDto,
  type UpdateAiTaskConfigDto,
  type UpdateLessonDto,
  type UpdatePreferencesDto,
  type UpdateProfileDto,
  type UpdateUserVocabularyDto,
  type UserPreferenceDto,
  type CreateCustomSpeakingSessionDto,
  type RoleplayTurnRequestDto,
  type RoleplayTurnResponseDto,
  type SendSpeakingTurnDto,
  type SendSpeakingTurnResponseDto,
  type SpeakingSessionDto,
  type StartSpeakingSessionDto,
  type UserProfileDto,
  type UserVocabularyItemDto,
  type VocabularyLookupRequestDto,
  type VocabularyLookupResponseDto,
  type WritingEvaluationResultDto,
  type WritingPromptsResponseDto,
} from "@english-learning/contracts";

interface SchemaParser<T> {
  parse: (data: unknown) => T;
}

export interface ApiClientConfig {
  baseUrl: string;
  getAccessToken?: () => string | null;
  getCsrfToken?: () => string | null;
  onSessionRefreshed?: (auth: AuthResponseDto) => void;
  onAuthExpired?: () => void;
}

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly body?: unknown,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export class ApiClient {
  private readonly baseUrl: string;
  private readonly getAccessToken?: () => string | null;
  private readonly getCsrfToken?: () => string | null;
  private readonly onSessionRefreshed?: (auth: AuthResponseDto) => void;
  private readonly onAuthExpired?: () => void;
  private refreshInFlight: Promise<AuthResponseDto> | null = null;
  private lastRefreshedAt = 0;

  constructor(config: ApiClientConfig) {
    this.baseUrl = config.baseUrl.replace(/\/+$/, "");
    this.getAccessToken = config.getAccessToken;
    this.getCsrfToken = config.getCsrfToken;
    this.onSessionRefreshed = config.onSessionRefreshed;
    this.onAuthExpired = config.onAuthExpired;
  }

  getLastRefreshedAt(): number {
    return this.lastRefreshedAt;
  }

  /**
   * Single-flight session refresh: concurrent callers share one HTTP /auth/refresh
   * request so refresh-token rotation never trips reuse detection.
   */
  async refreshSessionOnce(): Promise<AuthResponseDto | null> {
    try {
      return await this.refresh();
    } catch {
      return null;
    }
  }

  private async fetchWithAuthRetry(
    url: string,
    buildInit: (token: string | null) => RequestInit,
    allowAuthRetry: boolean,
  ): Promise<Response> {
    const initialToken = this.getAccessToken?.() ?? null;
    const response = await fetch(url, buildInit(initialToken));

    if (response.status !== 401 || !allowAuthRetry) {
      return response;
    }

    // If another concurrent request already rotated the access token while this
    // request was in flight, retry immediately with the fresh token (no duplicate refresh).
    const currentToken = this.getAccessToken?.() ?? null;
    if (currentToken && currentToken !== initialToken) {
      return fetch(url, buildInit(currentToken));
    }

    const refreshed = await this.refreshSessionOnce();
    const nextToken = refreshed?.accessToken ?? this.getAccessToken?.() ?? null;
    if (!nextToken || (nextToken === initialToken && !refreshed)) {
      return response;
    }

    return fetch(url, buildInit(nextToken));
  }

  private async request<T>(
    path: string,
    options: RequestInit & { schema?: SchemaParser<T>; includeCsrf?: boolean } = {},
  ): Promise<T> {
    const { schema, includeCsrf, headers: customHeaders, ...init } = options;
    const allowAuthRetry = !path.startsWith("/auth/");

    const response = await this.fetchWithAuthRetry(
      `${this.baseUrl}${path}`,
      (token) => {
        const headers = new Headers(customHeaders);
        headers.set("Accept", "application/json");
        if (init.body && !headers.has("Content-Type")) {
          headers.set("Content-Type", "application/json");
        }
        if (token) {
          headers.set("Authorization", `Bearer ${token}`);
        }
        if (includeCsrf) {
          const csrf = this.getCsrfToken?.();
          if (csrf) {
            headers.set("X-CSRF-Token", csrf);
          }
        }
        return {
          ...init,
          headers,
          credentials: "include",
          cache: "no-store",
        };
      },
      allowAuthRetry,
    );

    if (!response.ok) {
      let errorBody: unknown;
      let message = `Request failed with status ${response.status}`;
      try {
        errorBody = await response.json();
        if (
          typeof errorBody === "object" &&
          errorBody !== null &&
          "message" in errorBody &&
          typeof (errorBody as { message: unknown }).message === "string"
        ) {
          message = (errorBody as { message: string }).message;
        }
      } catch {
        // Ignore JSON parse error on non-JSON error responses
      }
      throw new ApiError(response.status, message, errorBody);
    }

    if (response.status === 204) {
      return undefined as T;
    }

    const data: unknown = await response.json();
    return schema ? schema.parse(data) : (data as T);
  }

  getHealth(): Promise<HealthResponse> {
    return this.request("/health", { method: "GET", schema: healthResponseSchema });
  }

  register(dto: RegisterDto): Promise<AuthResponseDto> {
    return this.request("/auth/register", {
      method: "POST",
      body: JSON.stringify(dto),
      schema: authResponseSchema,
    });
  }

  login(dto: LoginDto): Promise<AuthResponseDto> {
    return this.request("/auth/login", {
      method: "POST",
      body: JSON.stringify(dto),
      schema: authResponseSchema,
    });
  }

  loginWithGoogleCredential(credential: string): Promise<AuthResponseDto> {
    return this.request("/auth/google/credential", {
      method: "POST",
      body: JSON.stringify({ credential }),
      schema: authResponseSchema,
    });
  }

  refresh(): Promise<AuthResponseDto> {
    if (this.refreshInFlight) {
      return this.refreshInFlight;
    }

    const promise = this.request("/auth/refresh", {
      method: "POST",
      includeCsrf: true,
      schema: authResponseSchema,
    })
      .then((auth) => {
        this.lastRefreshedAt = Date.now();
        this.onSessionRefreshed?.(auth);
        return auth;
      })
      .catch((err: unknown) => {
        if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
          this.onAuthExpired?.();
        }
        throw err;
      })
      .finally(() => {
        this.refreshInFlight = null;
      });

    this.refreshInFlight = promise;
    return promise;
  }

  logout(): Promise<void> {
    return this.request("/auth/logout", {
      method: "POST",
      includeCsrf: true,
    });
  }

  getMe(): Promise<UserProfileDto> {
    return this.request("/users/me", { method: "GET", schema: userProfileSchema });
  }

  updateMe(dto: UpdateProfileDto): Promise<UserProfileDto> {
    return this.request("/users/me", {
      method: "PATCH",
      body: JSON.stringify(dto),
      schema: userProfileSchema,
    });
  }

  updateMyPreferences(dto: UpdatePreferencesDto): Promise<UserPreferenceDto> {
    return this.request("/users/me/preferences", {
      method: "PATCH",
      body: JSON.stringify(dto),
      schema: userPreferenceSchema,
    });
  }

  listLessons(params?: {
    page?: number;
    limit?: number;
    search?: string;
    status?: string;
    scope?: "mine" | "community";
  }): Promise<PaginatedLessonsDto> {
    const query = new URLSearchParams();
    if (params?.page) query.set("page", String(params.page));
    if (params?.limit) query.set("limit", String(params.limit));
    if (params?.search) query.set("search", params.search);
    if (params?.status) query.set("status", params.status);
    if (params?.scope) query.set("scope", params.scope);
    const qs = query.toString();
    return this.request(`/lessons${qs ? `?${qs}` : ""}`, {
      method: "GET",
      schema: paginatedLessonsSchema,
    });
  }

  getLesson(id: string): Promise<LessonDto> {
    return this.request(`/lessons/${encodeURIComponent(id)}`, {
      method: "GET",
      schema: lessonSchema,
    });
  }

  createLesson(dto: CreateLessonDto): Promise<LessonDto> {
    return this.request("/lessons", {
      method: "POST",
      body: JSON.stringify(dto),
      schema: lessonSchema,
    });
  }

  updateLesson(id: string, dto: UpdateLessonDto): Promise<LessonDto> {
    return this.request(`/lessons/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify(dto),
      schema: lessonSchema,
    });
  }

  deleteLesson(id: string): Promise<void> {
    return this.request(`/lessons/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
  }

  getJob(id: string): Promise<ProcessingJobDto> {
    return this.request(`/jobs/${encodeURIComponent(id)}`, {
      method: "GET",
      schema: processingJobSchema,
    });
  }

  retryJob(id: string): Promise<ProcessingJobDto> {
    return this.request(`/jobs/${encodeURIComponent(id)}/retry`, {
      method: "POST",
      schema: processingJobSchema,
    });
  }

  importLessonFromUrl(dto: ImportUrlLessonDto): Promise<LessonDto> {
    return this.request("/lessons/import/url", {
      method: "POST",
      body: JSON.stringify(dto),
      schema: lessonSchema,
    });
  }

  async uploadLessonFile(params: {
    file: File;
    title: string;
    category?: string;
    cefrLevel?: string;
    retainVideo?: boolean;
  }): Promise<LessonDto> {
    const formData = new FormData();
    formData.append("file", params.file);
    formData.append("title", params.title);
    if (params.category) formData.append("category", params.category);
    if (params.cefrLevel) formData.append("cefrLevel", params.cefrLevel);
    if (params.retainVideo !== undefined) {
      formData.append("retainVideo", String(params.retainVideo));
    }

    const response = await this.fetchWithAuthRetry(
      `${this.baseUrl}/lessons/import/upload`,
      (token) => {
        const headers = new Headers();
        if (token) {
          headers.set("Authorization", `Bearer ${token}`);
        }
        return {
          method: "POST",
          headers,
          body: formData,
          credentials: "include",
        };
      },
      true,
    );

    if (!response.ok) {
      let message = `Upload failed with status ${response.status}`;
      try {
        const body = (await response.json()) as { message?: string };
        if (body.message) message = body.message;
      } catch {
        // Ignore parse error
      }
      throw new ApiError(response.status, message);
    }

    const data: unknown = await response.json();
    return lessonSchema.parse(data);
  }

  getLessonTranscript(lessonId: string): Promise<TranscriptDto> {
    return this.request(`/lessons/${encodeURIComponent(lessonId)}/transcript`, {
      method: "GET",
      schema: transcriptSchema,
    });
  }

  retryLesson(lessonId: string): Promise<LessonDto> {
    return this.request(`/lessons/${encodeURIComponent(lessonId)}/retry`, {
      method: "POST",
      schema: lessonSchema,
    });
  }

  getListeningExercises(
    lessonId: string,
    mode: ListeningModeApi,
    difficulty: ListeningDifficultyApi,
  ): Promise<ListeningExerciseSetDto> {
    const qs = new URLSearchParams({ mode, difficulty }).toString();
    return this.request(`/listening/lessons/${encodeURIComponent(lessonId)}?${qs}`, {
      method: "GET",
      schema: listeningExerciseSetSchema,
    });
  }

  checkListeningAnswer(dto: CheckListeningDto): Promise<CheckListeningResultDto> {
    return this.request("/listening/check", {
      method: "POST",
      body: JSON.stringify(dto),
      schema: checkListeningResultSchema,
    });
  }

  checkListeningWord(dto: CheckListeningWordDto): Promise<CheckListeningWordResultDto> {
    return this.request("/listening/check-word", {
      method: "POST",
      body: JSON.stringify(dto),
      schema: checkListeningWordResultSchema,
    });
  }

  revealListeningWord(dto: RevealListeningWordDto): Promise<RevealListeningWordResultDto> {
    return this.request("/listening/reveal-word", {
      method: "POST",
      body: JSON.stringify(dto),
      schema: revealListeningWordResultSchema,
    });
  }

  getListeningHint(dto: ListeningHintDto): Promise<ListeningHintResultDto> {
    return this.request("/listening/hint", {
      method: "POST",
      body: JSON.stringify(dto),
      schema: listeningHintResultSchema,
    });
  }

  getListeningHistory(lessonId: string): Promise<ListeningHistoryDto> {
    return this.request(`/listening/lessons/${encodeURIComponent(lessonId)}/history`, {
      method: "GET",
      schema: listeningHistorySchema,
    });
  }

  async fetchLessonAudioBlobUrl(lessonId: string): Promise<string> {
    const response = await this.fetchWithAuthRetry(
      `${this.baseUrl}/media/${encodeURIComponent(lessonId)}/audio`,
      (token) => {
        const headers = new Headers();
        if (token) {
          headers.set("Authorization", `Bearer ${token}`);
        }
        return { headers, credentials: "include" };
      },
      true,
    );
    if (!response.ok) {
      throw new ApiError(response.status, "Failed to load lesson audio");
    }
    const blob = await response.blob();
    return URL.createObjectURL(blob);
  }

  lookupVocabulary(dto: VocabularyLookupRequestDto): Promise<VocabularyLookupResponseDto> {
    return this.request("/vocabulary/lookup", {
      method: "POST",
      body: JSON.stringify(dto),
      schema: vocabularyLookupResponseSchema,
    });
  }

  saveVocabulary(dto: SaveVocabularyDto): Promise<UserVocabularyItemDto> {
    return this.request("/vocabulary/save", {
      method: "POST",
      body: JSON.stringify(dto),
      schema: userVocabularyItemSchema,
    });
  }

  listVocabulary(params?: {
    search?: string;
    status?: string;
    dueOnly?: boolean;
  }): Promise<PaginatedVocabularyDto> {
    const qs = new URLSearchParams();
    if (params?.search) qs.set("search", params.search);
    if (params?.status) qs.set("status", params.status);
    if (params?.dueOnly) qs.set("dueOnly", "true");
    const q = qs.toString();
    return this.request(`/vocabulary${q ? `?${q}` : ""}`, {
      method: "GET",
      schema: paginatedVocabularySchema,
    });
  }

  updateVocabulary(id: string, dto: UpdateUserVocabularyDto): Promise<UserVocabularyItemDto> {
    return this.request(`/vocabulary/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify(dto),
      schema: userVocabularyItemSchema,
    });
  }

  deleteVocabulary(id: string): Promise<void> {
    return this.request(`/vocabulary/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
  }

  listCoreVocabulary(params?: {
    topic?: string;
    cefrLevel?: string;
    search?: string;
  }): Promise<CoreVocabularyListDto> {
    const query = new URLSearchParams();
    if (params?.topic) query.set("topic", params.topic);
    if (params?.cefrLevel) query.set("cefrLevel", params.cefrLevel);
    if (params?.search) query.set("search", params.search);
    const qs = query.toString();
    return this.request(`/vocabulary/core${qs ? `?${qs}` : ""}`, {
      method: "GET",
      schema: coreVocabularyListSchema,
    });
  }

  addCoreVocabulary(dto: AddCoreVocabularyDto): Promise<AddCoreVocabularyResultDto> {
    return this.request("/vocabulary/core/add", {
      method: "POST",
      body: JSON.stringify(dto),
      schema: addCoreVocabularyResultSchema,
    });
  }

  quickAddVocabulary(dto: QuickAddVocabularyDto): Promise<QuickAddVocabularyResultDto> {
    return this.request("/vocabulary/quick-add", {
      method: "POST",
      body: JSON.stringify(dto),
      schema: quickAddVocabularyResultSchema,
    });
  }

  listCustomDecks(): Promise<CustomDeckListDto> {
    return this.request("/vocabulary/decks", {
      method: "GET",
      schema: customDeckListSchema,
    });
  }

  createCustomDeck(dto: CreateCustomDeckDto): Promise<CustomVocabDeckDto> {
    return this.request("/vocabulary/decks", {
      method: "POST",
      body: JSON.stringify(dto),
      schema: customVocabDeckSchema,
    });
  }

  updateCustomDeck(id: string, dto: UpdateCustomDeckDto): Promise<CustomVocabDeckDto> {
    return this.request(`/vocabulary/decks/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify(dto),
      schema: customVocabDeckSchema,
    });
  }

  deleteCustomDeck(id: string): Promise<{ deleted: boolean }> {
    return this.request(`/vocabulary/decks/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
  }

  bulkAddCustomDeckWords(id: string, dto: BulkAddDeckWordsDto): Promise<CustomVocabDeckDto> {
    return this.request(`/vocabulary/decks/${encodeURIComponent(id)}/bulk-add`, {
      method: "POST",
      body: JSON.stringify(dto),
      schema: customVocabDeckSchema,
    });
  }

  aiGenerateCustomDeckWords(id: string, dto: AiGenerateDeckWordsDto): Promise<CustomVocabDeckDto> {
    return this.request(`/vocabulary/decks/${encodeURIComponent(id)}/ai-generate`, {
      method: "POST",
      body: JSON.stringify(dto),
      schema: customVocabDeckSchema,
    });
  }

  cloneCustomDeck(id: string): Promise<CustomVocabDeckDto> {
    return this.request(`/vocabulary/decks/${encodeURIComponent(id)}/clone`, {
      method: "POST",
      schema: customVocabDeckSchema,
    });
  }

  getVocabCatalogTracks(): Promise<{
    tracks: Array<{
      id: string;
      badge: string;
      titleVi: string;
      titleEn: string;
      descriptionVi: string;
      descriptionEn: string;
      accentColor: string;
      softBg: string;
      wordCount: number;
      topics: Array<{
        id: string;
        titleVi: string;
        titleEn: string;
        subtitleVi: string;
        subtitleEn: string;
        illustration: string;
        wordCount: number;
        terms: string[];
      }>;
    }>;
  }> {
    return this.request("/vocabulary/catalog/tracks", {
      method: "GET",
    });
  }

  getVocabCatalogTopicWords(
    topicSlug: string,
    params?: {
      page?: number;
      limit?: number;
      search?: string;
      cefr?: string;
    },
  ): Promise<{
    topic: {
      id: string;
      trackId: string;
      titleVi: string;
      titleEn: string;
      subtitleVi: string;
      subtitleEn: string;
      illustration: string;
    };
    items: Array<{
      id: string;
      term: string;
      ipa: string;
      pos: string;
      cefr: "A1" | "A2" | "B1" | "B2" | "C1";
      meaningVi: string;
      exampleEn: string;
      exampleVi: string;
    }>;
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    const query = new URLSearchParams();
    if (params?.page) query.set("page", String(params.page));
    if (params?.limit) query.set("limit", String(params.limit));
    if (params?.search) query.set("search", params.search);
    if (params?.cefr) query.set("cefr", params.cefr);
    const qs = query.toString();
    return this.request(
      `/vocabulary/catalog/topics/${encodeURIComponent(topicSlug)}/words${qs ? `?${qs}` : ""}`,
      {
        method: "GET",
      },
    );
  }

  getDueReviews(): Promise<UserVocabularyItemDto[]> {
    return this.request("/review/due", {
      method: "GET",
      schema: {
        parse: (data: unknown) => {
          if (!Array.isArray(data)) throw new Error("Expected review array");
          return data.map((item) => userVocabularyItemSchema.parse(item));
        },
      },
    });
  }

  submitReview(dto: SubmitReviewDto): Promise<SubmitReviewResultDto> {
    return this.request("/review/submit", {
      method: "POST",
      body: JSON.stringify(dto),
      schema: submitReviewResultSchema,
    });
  }

  getWeakTranslations(): Promise<WeakTranslationItemDto[]> {
    return this.request("/review/weak-translations", {
      method: "GET",
      schema: {
        parse: (data: unknown) => {
          if (!Array.isArray(data)) throw new Error("Expected weak translations array");
          return data.map((item) => weakTranslationItemSchema.parse(item));
        },
      },
    });
  }

  getTranslationLesson(lessonId: string): Promise<TranslationLessonSetDto> {
    return this.request(`/translation/lessons/${encodeURIComponent(lessonId)}`, {
      method: "GET",
      schema: translationLessonSetSchema,
    });
  }

  evaluateTranslation(dto: EvaluateTranslationDto): Promise<TranslationEvaluationResultDto> {
    return this.request("/translation/evaluate", {
      method: "POST",
      body: JSON.stringify(dto),
      schema: translationEvaluationResultSchema,
    });
  }

  getTranslationPacks(): Promise<TranslationPackDto[]> {
    return this.request("/translation/packs", {
      method: "GET",
      schema: {
        parse: (data: unknown) => {
          if (!Array.isArray(data)) throw new Error("Expected packs array");
          return data.map((item) => translationPackSchema.parse(item));
        },
      },
    });
  }

  generateTranslationPack(
    dto: GenerateTranslationPackDto,
  ): Promise<GenerateTranslationPackResultDto> {
    return this.request("/translation/packs/generate", {
      method: "POST",
      body: JSON.stringify(dto),
      schema: generateTranslationPackResultSchema,
    });
  }

  listReadingStories(): Promise<ReadingStoryDto[]> {
    return this.request("/reading/stories", {
      method: "GET",
      schema: {
        parse: (data: unknown) => {
          if (!Array.isArray(data)) throw new Error("Expected reading stories array");
          return data.map((item) => readingStorySchema.parse(item));
        },
      },
    });
  }

  generateReadingStory(dto: GenerateReadingStoryDto): Promise<ReadingStoryDto> {
    return this.request("/reading/generate", {
      method: "POST",
      body: JSON.stringify(dto),
      schema: readingStorySchema,
    });
  }

  importReadingFromUrl(dto: {
    url: string;
    cefrLevel?: "A1" | "A2" | "B1" | "B2" | "C1" | "C2";
    sourceLabel?: string;
  }): Promise<ReadingStoryDto> {
    return this.request("/reading/import-url", {
      method: "POST",
      body: JSON.stringify(dto),
      schema: readingStorySchema,
    });
  }

  deleteReadingStory(storyId: string): Promise<{ deleted: boolean }> {
    return this.request(`/reading/stories/${encodeURIComponent(storyId)}`, {
      method: "DELETE",
    });
  }

  getToeicBank(): Promise<ToeicBankResponseDto> {
    return this.request("/toeic/bank", {
      method: "GET",
      schema: toeicBankResponseSchema,
    });
  }

  generateToeicItem(dto: GenerateToeicItemDto): Promise<unknown> {
    return this.request("/toeic/generate", {
      method: "POST",
      body: JSON.stringify(dto),
    });
  }

  recordToeicAttempt(dto: RecordToeicAttemptDto): Promise<{ ok: boolean }> {
    return this.request("/toeic/attempts", {
      method: "POST",
      body: JSON.stringify(dto),
    });
  }

  evaluatePackTranslation(
    dto: EvaluatePackTranslationDto,
  ): Promise<TranslationEvaluationResultDto> {
    return this.request("/translation/evaluate-pack", {
      method: "POST",
      body: JSON.stringify(dto),
      schema: translationEvaluationResultSchema,
    });
  }

  quickTranslate(dto: QuickTranslateDto): Promise<QuickTranslateResponseDto> {
    return this.request("/translation/quick-translate", {
      method: "POST",
      body: JSON.stringify(dto),
      schema: quickTranslateResponseSchema,
    });
  }

  listTopicTranslationItems(): Promise<TopicTranslationItemDto[]> {
    return this.request("/translation/topics", {
      method: "GET",
      schema: {
        parse: (data: unknown) => {
          if (!Array.isArray(data)) throw new Error("Expected array");
          return data.map((item) => topicTranslationItemSchema.parse(item));
        },
      },
    });
  }

  generateTopicTranslation(
    dto: GenerateTopicTranslationDto,
  ): Promise<TopicTranslationItemDto[]> {
    return this.request("/translation/topics/generate", {
      method: "POST",
      body: JSON.stringify(dto),
      schema: {
        parse: (data: unknown) => {
          if (!Array.isArray(data)) throw new Error("Expected array");
          return data.map((item) => topicTranslationItemSchema.parse(item));
        },
      },
    });
  }

  evaluateTopicTranslation(
    dto: EvaluateTopicTranslationDto,
  ): Promise<TranslationEvaluationResultDto> {
    return this.request("/translation/topics/evaluate", {
      method: "POST",
      body: JSON.stringify(dto),
      schema: translationEvaluationResultSchema,
    });
  }

  getWritingPrompts(lessonId?: string): Promise<WritingPromptsResponseDto> {
    const qs = lessonId ? `?lessonId=${encodeURIComponent(lessonId)}` : "";
    return this.request(`/writing/prompts${qs}`, {
      method: "GET",
      schema: writingPromptsResponseSchema,
    });
  }

  evaluateWriting(dto: EvaluateWritingDto): Promise<WritingEvaluationResultDto> {
    return this.request("/writing/evaluate", {
      method: "POST",
      body: JSON.stringify(dto),
      schema: writingEvaluationResultSchema,
    });
  }

  getProgressSummary(): Promise<ProgressSummaryDto> {
    return this.request("/progress/summary", {
      method: "GET",
      schema: progressSummarySchema,
    });
  }

  askAiCoach(dto: AiCoachChatRequestDto): Promise<AiCoachChatResponseDto> {
    return this.request("/progress/coach", {
      method: "POST",
      body: JSON.stringify(dto),
      schema: aiCoachChatResponseSchema,
    });
  }

  getAdminAiConfigs(): Promise<AiTaskConfigDto[]> {
    return this.request("/admin/ai/configs", {
      method: "GET",
      schema: {
        parse: (data: unknown) => {
          if (!Array.isArray(data)) throw new Error("Expected array");
          return data.map((item) => aiTaskConfigSchema.parse(item));
        },
      },
    });
  }

  updateAdminAiConfig(task: string, dto: UpdateAiTaskConfigDto): Promise<AiTaskConfigDto> {
    return this.request(`/admin/ai/configs/${encodeURIComponent(task)}`, {
      method: "PATCH",
      body: JSON.stringify(dto),
      schema: aiTaskConfigSchema,
    });
  }

  importYouTubeLesson(dto: ImportYouTubeLessonDto): Promise<LessonDto> {
    return this.request("/lessons/import/youtube", {
      method: "POST",
      body: JSON.stringify(dto),
      schema: lessonSchema,
    });
  }

  roleplayTurn(dto: RoleplayTurnRequestDto): Promise<RoleplayTurnResponseDto> {
    return this.request("/speaking/roleplay/turn", {
      method: "POST",
      body: JSON.stringify(dto),
      schema: roleplayTurnResponseSchema,
    });
  }

  listSpeakingScenarios(): Promise<Array<Record<string, unknown>>> {
    return this.request("/speaking/scenarios", {
      method: "GET",
      schema: {
        parse: (data: unknown) => {
          if (!Array.isArray(data)) throw new Error("Expected speaking scenarios array");
          return data as Array<Record<string, unknown>>;
        },
      },
    });
  }

  listSpeakingSessions(): Promise<SpeakingSessionDto[]> {
    return this.request("/speaking/sessions", {
      method: "GET",
      schema: {
        parse: (data: unknown) => {
          if (!Array.isArray(data)) throw new Error("Expected speaking sessions array");
          return data.map((row) => speakingSessionSchema.parse(row));
        },
      },
    });
  }

  startSpeakingSession(dto: StartSpeakingSessionDto): Promise<SpeakingSessionDto> {
    return this.request("/speaking/sessions/start", {
      method: "POST",
      body: JSON.stringify(dto),
      schema: speakingSessionSchema,
    });
  }

  createCustomSpeakingSession(
    dto: CreateCustomSpeakingSessionDto,
  ): Promise<SpeakingSessionDto> {
    return this.request("/speaking/sessions/custom", {
      method: "POST",
      body: JSON.stringify(dto),
      schema: speakingSessionSchema,
    });
  }

  sendSpeakingTurn(
    sessionId: string,
    dto: SendSpeakingTurnDto,
  ): Promise<SendSpeakingTurnResponseDto> {
    return this.request(`/speaking/sessions/${encodeURIComponent(sessionId)}/turn`, {
      method: "POST",
      body: JSON.stringify(dto),
      schema: sendSpeakingTurnResponseSchema,
    });
  }

  finishSpeakingSession(sessionId: string): Promise<SpeakingSessionDto> {
    return this.request(`/speaking/sessions/${encodeURIComponent(sessionId)}/finish`, {
      method: "POST",
      schema: speakingSessionSchema,
    });
  }

  deleteSpeakingSession(sessionId: string): Promise<{ deleted: boolean }> {
    return this.request(`/speaking/sessions/${encodeURIComponent(sessionId)}`, {
      method: "DELETE",
    });
  }

  generateGrammarExercises(
    dto: GenerateGrammarExercisesDto,
  ): Promise<GenerateGrammarExercisesResponseDto> {
    return this.request("/grammar/generate", {
      method: "POST",
      body: JSON.stringify(dto),
      schema: generateGrammarExercisesResponseSchema,
    });
  }

  async transcribeLiveAudio(audioBlob: Blob, signal?: AbortSignal): Promise<LiveCallSttResponseDto> {
    const formData = new FormData();
    formData.append("audio", audioBlob, "turn.webm");
    const response = await this.fetchWithAuthRetry(
      `${this.baseUrl}/speaking/live/stt`,
      (token) => {
        const headers = new Headers();
        if (token) headers.set("Authorization", `Bearer ${token}`);
        return {
          method: "POST",
          headers,
          body: formData,
          credentials: "include",
          signal,
        };
      },
      true,
    );
    if (!response.ok) {
      throw new ApiError(response.status, "Failed to transcribe speech");
    }
    const json: unknown = await response.json();
    return liveCallSttResponseSchema.parse(json);
  }

  async streamLiveTurn(
    dto: LiveCallTurnRequestDto,
    onDelta: (chunk: string) => void,
    signal?: AbortSignal,
  ): Promise<void> {
    const response = await this.fetchWithAuthRetry(
      `${this.baseUrl}/speaking/live/turn`,
      (token) => {
        const headers = new Headers({ "Content-Type": "application/json" });
        if (token) headers.set("Authorization", `Bearer ${token}`);
        return {
          method: "POST",
          headers,
          body: JSON.stringify(dto),
          credentials: "include",
          signal,
        };
      },
      true,
    );
    if (!response.ok || !response.body) {
      throw new ApiError(response.status, "Failed to stream AI reply");
    }
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          const payload = line.slice(6).trim();
          if (!payload || payload === "[DONE]") continue;
          try {
            const parsed = JSON.parse(payload) as { delta?: string; error?: string };
            if (parsed.error) throw new Error(parsed.error);
            if (parsed.delta) onDelta(parsed.delta);
          } catch (err) {
            if (err instanceof Error && err.message && !err.message.includes("JSON")) {
              throw err;
            }
          }
        }
      }
    } finally {
      reader.releaseLock();
    }
  }

  saveLiveCallSession(dto: LiveCallSaveSessionDto): Promise<{ id: string }> {
    return this.request("/speaking/live/save", {
      method: "POST",
      body: JSON.stringify(dto),
    });
  }

  async fetchLessonVideoBlobUrl(lessonId: string): Promise<string> {
    const response = await this.fetchWithAuthRetry(
      `${this.baseUrl}/media/${encodeURIComponent(lessonId)}/video`,
      (token) => {
        const headers = new Headers();
        if (token) {
          headers.set("Authorization", `Bearer ${token}`);
        }
        return { headers, credentials: "include" };
      },
      true,
    );
    if (!response.ok) {
      throw new ApiError(response.status, "Failed to load lesson video");
    }
    const blob = await response.blob();
    return URL.createObjectURL(blob);
  }

  getLessonThumbnailUrl(lessonId: string): string {
    return `${this.baseUrl}/media/${encodeURIComponent(lessonId)}/thumbnail`;
  }

  // ---- Luma Coach v3.1 ----

  getCoachProfile(): Promise<CoachProfileDto> {
    return this.request("/coach/profile", {
      method: "GET",
      schema: coachProfileSchema,
    });
  }

  updateCoachProfile(dto: UpdateCoachProfileDto): Promise<CoachProfileDto> {
    return this.request("/coach/profile", {
      method: "PUT",
      body: JSON.stringify(dto),
      schema: coachProfileSchema,
    });
  }

  getCoachRoadmap(curriculumCode?: string): Promise<CoachRoadmapResponseDto> {
    const qs = curriculumCode
      ? `?curriculumCode=${encodeURIComponent(curriculumCode)}`
      : "";
    return this.request(`/coach/roadmap${qs}`, {
      method: "GET",
      schema: coachRoadmapResponseSchema,
    });
  }

  startCoachPlacement(dto: StartCoachPlacementDto): Promise<CoachPlacementSessionDto> {
    return this.request("/coach/placement/start", {
      method: "POST",
      body: JSON.stringify(dto),
      schema: coachPlacementSessionSchema,
    });
  }

  submitCoachPlacementAnswer(
    examId: string,
    dto: SubmitCoachPlacementAnswerDto,
  ): Promise<CoachPlacementAnswerResponseDto> {
    return this.request(`/coach/placement/${encodeURIComponent(examId)}/answer`, {
      method: "POST",
      body: JSON.stringify(dto),
      schema: coachPlacementAnswerResponseSchema,
    });
  }

  completeCoachPlacement(examId: string): Promise<CompleteCoachPlacementResponseDto> {
    return this.request(`/coach/placement/${encodeURIComponent(examId)}/complete`, {
      method: "POST",
      schema: completeCoachPlacementResponseSchema,
    });
  }

  createNextCoachSession(dto: CreateCoachSessionDto = {}): Promise<CoachSessionDto> {
    return this.request("/coach/sessions/next", {
      method: "POST",
      body: JSON.stringify(dto),
      schema: coachSessionSchema,
    });
  }

  getCoachSession(sessionId: string): Promise<CoachSessionDto> {
    return this.request(`/coach/sessions/${encodeURIComponent(sessionId)}`, {
      method: "GET",
      schema: coachSessionSchema,
    });
  }

  getActiveCoachSession(): Promise<CoachSessionDto | null> {
    return this.request("/coach/sessions/active", {
      method: "GET",
      schema: coachSessionSchema.nullable(),
    });
  }

  requestCoachHint(
    sessionId: string,
    dto: RequestCoachHintDto,
  ): Promise<CoachHintResponseDto> {
    return this.request(`/coach/sessions/${encodeURIComponent(sessionId)}/hint`, {
      method: "POST",
      body: JSON.stringify(dto),
      schema: coachHintResponseSchema,
    });
  }

  askCoachTutor(
    sessionId: string,
    dto: AskCoachTutorDto,
  ): Promise<CoachTutorReplyDto> {
    return this.request(`/coach/sessions/${encodeURIComponent(sessionId)}/ask`, {
      method: "POST",
      body: JSON.stringify(dto),
      schema: coachTutorReplySchema,
    });
  }

  submitCoachAttempt(
    sessionId: string,
    dto: SubmitCoachAttemptDto,
  ): Promise<CoachSubmitAttemptResponseDto> {
    return this.request(`/coach/sessions/${encodeURIComponent(sessionId)}/submit`, {
      method: "POST",
      body: JSON.stringify(dto),
      schema: coachSubmitAttemptResponseSchema,
    });
  }

  startCoachExam(dto: StartCoachExamDto): Promise<CoachExamDto> {
    return this.request("/coach/exams/start", {
      method: "POST",
      body: JSON.stringify(dto),
      schema: coachExamSchema,
    });
  }

  submitCoachExam(
    examId: string,
    dto: SubmitCoachExamDto,
  ): Promise<CoachExamResultDto> {
    return this.request(`/coach/exams/${encodeURIComponent(examId)}/submit`, {
      method: "POST",
      body: JSON.stringify(dto),
      schema: coachExamResultSchema,
    });
  }

  reportCoachAttempt(
    attemptId: string,
    dto: ReportCoachAttemptDto,
  ): Promise<CoachAttemptReportResponseDto> {
    return this.request(`/coach/attempts/${encodeURIComponent(attemptId)}/report`, {
      method: "POST",
      body: JSON.stringify(dto),
      schema: coachAttemptReportResponseSchema,
    });
  }

  reviewCoachReport(
    attemptId: string,
    dto: ReviewCoachReportDto,
  ): Promise<CoachAttemptReportResponseDto> {
    return this.request(`/coach/admin/reports/${encodeURIComponent(attemptId)}`, {
      method: "PATCH",
      body: JSON.stringify(dto),
      schema: coachAttemptReportResponseSchema,
    });
  }

  listCoachMistakes(): Promise<CoachMistakeItemDto[]> {
    return this.request("/coach/mistakes", {
      method: "GET",
      schema: coachMistakeListSchema,
    });
  }

  listCoachDueReviews(): Promise<CoachReviewItemDto[]> {
    return this.request("/coach/reviews/due", {
      method: "GET",
      schema: coachReviewListSchema,
    });
  }

  getCoachGraduationReport(): Promise<CoachGraduationReportDto> {
    return this.request("/coach/reports/graduation", {
      method: "GET",
      schema: coachGraduationReportSchema,
    });
  }

  getAdminAiCostSummary(days = 7): Promise<AiCostSummaryDto> {
    const qs = new URLSearchParams({ days: String(days) }).toString();
    return this.request(`/admin/ai/cost-summary?${qs}`, {
      method: "GET",
      schema: aiCostSummarySchema,
    });
  }
}

export function createApiClient(
  baseUrlOrConfig: string | ApiClientConfig,
): ApiClient {
  if (typeof baseUrlOrConfig === "string") {
    return new ApiClient({ baseUrl: baseUrlOrConfig });
  }
  return new ApiClient(baseUrlOrConfig);
}
