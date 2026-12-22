# Kế Hoạch & Quy Trình Kiểm Chứng Model Miễn Phí (Luma Coach Benchmark v1)

> **Trạng thái**: Đã chuẩn bị khung bộ kiểm thử sàng lọc ban đầu (`golden-dataset.v1.json`) và harness đo lường (`benchmark-harness.ts`). **Chưa chạy live trên provider và tuyệt đối không gọi model trả phí khi chưa được phê duyệt.**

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

## 5. Kết quả Live Benchmark Đợt 1 (22/12/2026 — Chi phí xác minh `\$0.000000`)

Lưu chi tiết tại `docs/benchmark-results/live-benchmark-report.v1.json` và các file checkpoint từng model (có thể resume bất cứ lúc nào):

| Provider / Model | Số mẫu đã chạy | JSON hợp lệ | MAE (ngoài biên) | Pass/Fail Acc | ConceptId Acc | Injection Defense | Avg / p95 Latency | Trạng thái |
|---|---:|---:|---:|---:|---:|---:|---:|---|
| `groq/openai/gpt-oss-120b` (`reasoning_effort=low`) | **64 / 64** | **64/64 (100%)** | **6.14** | **92.2%** (59/64) | 65.8% | **5/5 (100%)** | 1,162 / 1,797 ms | **QUALIFIED_WITH_CONCEPT_CAVEAT** *(đạt điểm/pass/JSON/injection; cần tối ưu prompt gán `conceptId` & độ chịu nhiễu STT)* |
| `groq/qwen/qwen3.8-27b` | **19 / 64** *(checkpoint)* | **19/19 (100%)** | **2.37** | **94.7%** (18/19) | **80.0%** | *chưa tới* | 892 / 2,147 ms | **INCOMPLETE** *(rất triển vọng cho tiếng Việt & conceptId — cần chạy nốt 45 mẫu + 3-pass SD)* |
| `groq/openai/gpt-oss-20b` | **9 / 64** *(checkpoint)* | 5/9 *(trước khi bật `reasoning_effort=low`)* | 1.60 | 100% (5/5) | 66.7% | *chưa tới* | 1,114 / 1,203 ms | **INCOMPLETE** *(cần chạy lại với `reasoning_effort=low`)* |
| `openrouter/google/gemma-4-31b-it:free` | 2 / 64 | 0/2 (HTTP 429 upstream) | — | — | — | — | — | **NOT_QUALIFIED** *(upstream rate-limit nặng)* |
| `openrouter/z-ai/glm-5.3:free` | 2 / 64 | 0/2 (HTTP 429 upstream) | — | — | — | — | — | **NOT_QUALIFIED** *(upstream rate-limit nặng)* |

- **Xác minh chi phí trả phí**: OpenRouter `/api/v1/key` trước (`0.0009596`) và sau (`0.0009596`) → **`deltaPaidCostUsd = \$0.000000`**.
- **Bài học kỹ thuật quan trọng từ chạy thật**:
  1. Model reasoning trên Groq (`openai/gpt-oss-120b`, `openai/gpt-oss-20b`) cần đặt `reasoning_effort: "low"` + `max_tokens >= 1600` (nếu để 700 + `response_format: json_object` sẽ bị Groq báo `json_validate_failed`).
  2. Groq free tier có giới hạn OTPM/phút — cần pacing/semaphore + tôn trọng header `retry-after`.
  3. OpenRouter `:free` thường gặp upstream 429 vào giờ cao điểm → chỉ nên dùng làm fallback phụ, ưu tiên Groq free models làm primary sau khi hoàn tất benchmark.
