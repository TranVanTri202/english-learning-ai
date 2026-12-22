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
- **Giai đoạn Sàng lọc (Trước Phase 2)**: Mở rộng `golden-dataset.v1.json` từ bộ mẫu khung lên **60–80 mẫu** phủ đều 17 tiêu chí (bao gồm: Speaking + lỗi STT nhận diện sai từ đồng âm, bài dịch đa đáp án đúng, các ca sát ngưỡng đậu/trượt `62–68%` và `77–83%`, prompt injection, gán `conceptId`, Teaching Loop tiếng Việt).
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
