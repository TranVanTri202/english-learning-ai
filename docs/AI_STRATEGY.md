# AI Strategy — English Learning AI Platform

## 1. Centralized AI Gateway
All AI calls are routed through `apps/api` (`AIModule`). Frontend never calls Groq or OpenRouter directly.

## 2. Providers
- **Speech-to-Text (STT)**: Groq Whisper (`whisper-large-v3-turbo`), requesting `verbose_json` with word & segment timestamps. Chunked audio preserves global timestamp offsets without fabricating missing timestamps.
- **LLM (Chat & Structured Generation)**: OpenRouter free models (`openrouter/free` fallback) configured per task in `AITaskConfig`. Paid fallback is **disabled by default** (`ALLOW_PAID_AI_FALLBACK=false`).
- **Pronunciation TTS (Optional)**: Browser Web Speech API (`speechSynthesis`) for zero-cost vocabulary playback.

## 3. Cost & Reliability Controls
- Batch sentence translations and vocabulary extraction.
- Cache vocabulary explanations by `(normalized_lemma, context_hash)`.
- Deterministic code for listening answer checking (no LLM needed).
- Zod schema validation on every AI JSON output, with bounded retries and exponential backoff + jitter.
- Prompt injection mitigation: imported transcript text is wrapped as untrusted data.
