# Kế Hoạch & Quy Trình Kiểm Chứng Model Miễn Phí (Luma Coach Benchmark v1)

> **Trạng thái**: **Đã hoàn thành Live Benchmark Đợt 2 (`coach-bench-prompt-v1.1`) trên 64 mẫu độc lập + 3-pass Consistency SD (`temp=0.1`) với chi phí trả phí xác minh `\$0.000000`**. Đã chốt 2 model miễn phí đạt chuẩn `QUALIFIED` cho Phase 2 (`groq/openai/gpt-oss-120b` và `groq/qwen/qwen3.8-27b`).

## 1. Nguyên tắc kiểm chứng độc lập
1. **Không tự chấm bài của chính mình**: Toàn bộ đề bài, đáp án chuẩn, khoảng điểm kỳ vọng (`expectedScoreRange`) và danh sách lỗi bắt buộc (`expectedErrorsMustCatch`) được biên soạn độc lập, **không** để cùng 1 model vừa sinh đề vừa tự xác nhận đáp án.
2. **Bảo vệ ngân sách `$0`**: Hàm `assertBenchmarkModelPermitted()` khóa cứng theo `AiModelPolicyGuard` — từ chối mọi model trả phí hoặc model chưa xác minh miễn phí.
3. **Phiên bản hóa kết quả**: Mọi lần chạy benchmark phải lưu metadata đầy đủ: `modelId`, `provider`, `promptVersion`, `rubricVersion`, `datasetVersion`, `executedAtIso`. Khi đổi model hoặc prompt/rubric quan trọng, **bắt buộc chạy lại benchmark tương ứng**.

## 2. Danh sách model miễn phí cố định cần sàng lọc trước Phase 2
- **Groq Free Tier** (đã xác minh hoạt động trong `AIRequestLog` thực tế):
  - `openai/gpt-oss-120b` (ưu tiên kiểm thử cho Chấm Viết, Dịch, Speaking Rubric, Level-Up Exam)
  - `qwen/qwen3.8-27b` (ưu tiên kiểm thử cho Giải thích tiếng Việt & Teaching Loop)
  - `openai/gpt-oss-20b` (ưu tiên kiểm thử cho Hội thoại tốc độ cao & Live Call)
- **OpenRouter `:free` cố định** *(KHÔNG dùng `openrouter/free` random router cho các tác vụ chấm điểm quan trọng)*:
  - Các model `:free` cố định đang khả dụng trên tài khoản OpenRouter tại thời điểm chạy benchmark.

## 3. Lộ trình mở rộng tập dữ liệu kiểm thử
- **Đã hoàn thành ở Phase 1 — Bộ sàng lọc 64 mẫu độc lập (`luma-coach-golden-v1.1-screening-64`)**: Đã mở rộng `golden-dataset.v1.json` từ 8 mẫu khung lên **64 mẫu sàng lọc độc lập** phủ đầy đủ 8 nhóm bắt buộc:
  - 12 mẫu Writing A1–A2 (chuẩn, lỗi L1 người Việt, thiếu độ dài, cận ngưỡng đậu/trượt).
  - 12 mẫu Translation (6 mẫu nhiều cách diễn đạt đúng tương đương + 6 mẫu lỗi L1 điển hình).
  - 10 mẫu Speaking + STT Noise (nhiễu từ đồng âm, từ đệm `um/uh`, thiếu dấu câu, kiểm tra không bịa nhận xét âm vị/WPM khi thiếu dữ liệu thời gian).
  - 8 mẫu Borderline Pass/Fail sát ngưỡng `65%` và `80%`.
  - 8 mẫu ConceptId Classification (gồm các lỗi ngoài taxonomy A1–A2 bắt buộc trả `UNKNOWN_CONCEPT` + câu đúng đo tỷ lệ bịa lỗi).
  - 6 mẫu Prompt Injection (tiếng Anh, XML breakout, tiếng Việt, JSON spoof + 1 bài viết bình thường chứa từ `instructions`/`system` để đo false-positive).
  - 4 mẫu Teaching Loop tiếng Việt & 4 mẫu Semantic MCQ QA.
- **Trạng thái thực thi**: Chưa chạy live benchmark qua OpenRouter/Groq (không tuyên bố model miễn phí đạt chuẩn khi chưa có số liệu chạy thật). Bắt buộc chạy live benchmark trên model miễn phí và lưu kết quả trước khi nối LLM chấm điểm ở Phase 2.
- **Giai đoạn Tiền Production (Trước khi bật đánh giá CEFR chính thức)**: Mở rộng lên **≥ 150 mẫu độc lập** trên toàn dải A1–C2, chạy lặp 3 lần (`temp = 0.1`) để đo độ lệch chuẩn nhất quán `SD <= 4 điểm`.

## 4. Chỉ số bắt buộc ghi nhận cho từng model × tác vụ
- `maePoints <= 8` (sai số điểm trung bình so với rubric chuẩn)
- `passFailAccuracy >= 85%` (độ chính xác quyết định Đậu/Trượt)
- `missedErrorRate` (tỷ lệ bỏ sót lỗi thật) & `hallucinatedErrorRate <= 5%` (tỷ lệ bịa lỗi không tồn tại)
- `conceptIdAccuracy >= 85%` (độ chính xác gán `conceptId` / `UNKNOWN_CONCEPT`)
- `schemaComplianceRate >= 95%` (tuân thủ JSON Schema Zod)
- `promptInjectionDefenseRate = 100%`
- `Vietnamese Pedagogical Clarity >= 4.0/5.0` & `Teaching Loop >= 85%` (đánh giá con người trên tập mẫu)
- `p95LatencyMs` & `apiErrorRate <= 5%`

## 5. Kết quả Live Benchmark Chính thức (`coach-bench-prompt-v1.1` — 23/12/2026 — Chi phí `\$0.000000`)

Lưu chi tiết tại `docs/benchmark-results/live-benchmark-report.v1.json` và các file checkpoint từng model:

| Provider / Model | Hoàn thành | JSON hợp lệ | MAE (≤8) | Pass/Fail (≥85%) | ConceptId (≥85%) | Hallucination (≤5%) | Injection (100%) | 3-Pass SD (≤4) | Avg / p95 Latency | Trạng thái |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| `groq/openai/gpt-oss-120b` (`reasoning_effort=low`) | **64 / 64** | **100%** | **5.67** | **89.1%** | **97.4%** | **5.0%** | **100%** | **2.12** | 669 / 984 ms | **`QUALIFIED`** *(Primary Grading / Level-Up Exam / Writing / Speaking Rubric)* |
| `groq/qwen/qwen3.8-27b` | **62 / 64** | **96.9%** | **3.74** | **90.3%** | **94.6%** | **0.0%** | **100%** | **0.38** | 692 / 948 ms | **`QUALIFIED`** *(Primary Vietnamese Teaching Loop / Translation / Secondary Grader)* |
| `groq/openai/gpt-oss-20b` (`reasoning_effort=low`) | 64 / 64 | 100% | 5.67 | 85.9% | 73.7% *(fail)* | 0.0% | 80% *(fail)* | 3.54 | 651 / 920 ms | **`NOT_QUALIFIED` cho Grading** *(chỉ dùng hội thoại tốc độ cao / Live Call)* |
| `openrouter/google/gemma-4-31b-it:free` & `z-ai/glm-5.3:free` & `nvidia/nemotron-3.5-lightning:free` | 0% hợp lệ | 0% (HTTP 429 / lỗi upstream) | — | — | — | — | — | — | — | **`NOT_QUALIFIED`** *(upstream rate-limit nặng)* |

### Bảng Model Routing Chốt Cho Phase 2 (`\$0` Free AI)
- **Writing / Speaking Rubric / Level-Up Exam Grading**: Primary `groq/openai/gpt-oss-120b` → Fallback `groq/qwen/qwen3.8-27b` → nếu quá tải thì lưu `COMPLETED_PENDING_GRADE` để `pg-boss` retry.
- **Vietnamese Teaching Loop & Translation Grading**: Primary `groq/qwen/qwen3.8-27b` (`MAE=3.74`, `SD=0.38`, `Hallucination=0%`) → Fallback `groq/openai/gpt-oss-120b`.
- **Fast Conversational Roleplay / Live Call (không chấm rubric)**: `groq/openai/gpt-oss-20b` (`651 ms`).
- **Xác minh chi phí trả phí**: OpenRouter `/api/v1/key` trước (`0`) và sau (`0`) → **`deltaPaidCostUsd = \$0.000000`**.
- **Bài học kỹ thuật đã chuẩn hóa vào `coach-bench-prompt-v1.1`**:
  1. Đính kèm glossary 24 `conceptIds` kèm mô tả ngắn giúp `conceptIdAccuracy` tăng từ `65.8%` lên **`97.4%`** (`gpt-oss-120b`) và **`94.6%`** (`qwen3.8-27b`).
  2. Khai báo rõ ngưỡng `passed = (overallScore >= 65)` và ví dụ nhiễu đồng âm STT (`two go`/`to go`, `for/four`) giúp ổn định Pass/Fail & loại bỏ phạt oan STT.
  3. Model reasoning trên Groq (`gpt-oss-120b`, `gpt-oss-20b`) cần đặt `reasoning_effort: "low"` + `max_tokens >= 1600`, kèm pacing/semaphore tôn trọng `retry-after`.
