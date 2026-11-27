# Product Requirements Document (PRD) — English Learning AI Platform (Luma AI)

## 1. Product Vision
Transform user-provided audio (MP3), video (MP4), and supported direct media URLs into personalized, interactive English lessons for Vietnamese learners.

## 2. Target Audience
- Primary: Vietnamese learners of English (levels A1–C2).
- Default UI language: Vietnamese (`vi`), with instant switching to English (`en`).

## 3. Core Learning Flow
`Import content → Generate lesson → Practice listening → Save vocabulary → Practice translation → Practice writing → Review mistakes → Track progress`

## 4. Functional Modules
1. **Authentication & User Management**: Registration, login/logout, rotating refresh tokens, Argon2id password hashing, profile, preferences (UI language, theme, CEFR level, daily study goal), admin & user roles.
2. **Dashboard**: Continue learning, recently studied lessons, daily goal progress, study streak, total time, vocabulary stats, listening/translation/writing accuracy, weekly activity.
3. **Lesson Import**: MP3/MP4 upload (max 100 MB, 30 min configurable), direct HTTP/HTTPS audio/video URLs with SSRF protection, FFprobe inspection, FFmpeg audio extraction & normalization, source hash deduplication.
4. **Automated Lesson Generation Pipeline**: Resumable async pipeline (`pending → downloading → extracting_audio → transcribing → analyzing → generating_exercises → ready | failed`).
5. **Listening Practice**: Custom HTML5 player + WaveSurfer.js waveform, 0.5x–2.0x speed, sentence repeat, word-level highlighting, interactive transcript, 4 exercise modes (Fill in blanks, Dictation, Listen & Read, Listen & Repeat), 3 difficulty levels (Easy 10-15%, Normal 25-35%, Hard 40-50%), deterministic answer checking.
6. **Vocabulary**: Clickable word/phrase lookup with IPA, POS, Vietnamese meaning, English definition, context explanation, collocations, synonyms, CEFR, Web Speech pronunciation, one-click save, deduplication with multiple contexts.
7. **Vietnamese-to-English Translation**: Sentence translation exercises with AI formative evaluation (0–100 score, dimension breakdown, corrected sentence, alternatives, Vietnamese mistake explanations).
8. **Writing Practice**: Sentence construction, rewriting, guided writing, paragraph translation, lesson summarization, free writing, writing with saved vocabulary; AI grammar/spelling/naturalness feedback.
9. **Smart Review (FSRS)**: Spaced repetition flashcards (EN→VI, VI→EN, listening fill, spelling, translation, context practice) with Again/Hard/Good/Easy ratings.
10. **Learning Progress**: Detailed analytics by date, lesson, and skill; recurring mistakes tracking.

## 5. Constraints
- Single Ubuntu VPS (~2 vCPU, 4 GB RAM, ~120,000 VND/month).
- Local disk media storage; no S3/R2/Supabase/GPU required.
- Free AI models by default (Groq Whisper + OpenRouter free models); paid fallback disabled by default.
