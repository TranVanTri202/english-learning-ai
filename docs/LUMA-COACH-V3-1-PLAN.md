# Luma Coach v3.1 — Tiến Độ Triển Khai & Kế Hoạch Còn Lại

> **Cập nhật lần cuối**: 22/12/2026 · **Chính sách AI**: Quality-First Free AI (`AI_DAILY_PAID_BUDGET_USD=0`, `ALLOW_PAID_AI_FALLBACK=false`) · **Policy Version**: `COACH_POLICY_V1.1.1` · **Chi phí AI trả phí phát sinh**: `\$0.000000`.

---

## 1. Tóm tắt Đã Làm Tới Đâu (Completed)

### ✅ Phase 0 — Logic Specification, Pure Policy Engine & `$0` AI Guard (`PASS`)
- [x] Chốt đặc tả nghiệp vụ Luma Coach v3.1 (`COACH_POLICY_V1.1.1`), đồng bộ 100% giữa đặc tả và implementation.
- [x] Xây dựng `AiModelPolicyGuard` fail-closed (`apps/api/src/ai/ai-model-policy.ts`) khóa cứng ngân sách trả phí `\$0` trên **toàn bộ 4 đường dẫn gọi AI** (`OpenRouterLlmService`, `LiveCallService` STT + LLM, `DailyNewsService`, `GroqSttService`) + 8 regression tests.
- [x] Triển khai Pure Policy Engine thuần TypeScript (`apps/api/src/coach/engine/`):
  - `coach-policy.config.ts`: `resolveLearningLevel()`, `evaluateCurriculumScope()`, `resolveGoalStatus()` (`ACTIVE | ACHIEVED | MAINTENANCE | PAUSED`), unified Mastery Gate weights (`MASTERED=1.0`, `PROVISIONAL_MASTERED=0.5`, `REVIEWING` & khác `=0.0`).
  - `mastery-engine.ts`: Anti-farming câu lặp (`delta = 0`), Guided Cap `70` chỉ chặn chiều tăng, `hintsUsed >= 3` bỏ qua cập nhật Mastery (`SOLUTION_VIEWED`), tách `assessmentConfidence` / `gradingConfidence` / `masteryScore`, 3 quy tắc Context Novelty nhất quán, Challenge `followUpPlan`, 4 trạng thái báo lỗi câu hỏi (`REPORTED → UNDER_REVIEW → CONFIRMED_INVALID | DISMISSED`), Option A No-Mic (`PARTIALLY_VERIFIED` + `pendingVoiceCompetencyIds`), Windowed EMA Skill Score tách `TEXT` khỏi `speaking`.
  - `adaptive-placement.ts`: Heuristic Adaptive Staircase, `minimumRequiredItems` (`4` closed / `2` open), chặn xác nhận `verifiedLevel` khi thiếu coverage.
  - `adaptive-selector.ts`: Tách Stage 1 Hard Constraints (`REMEDIAL`, prerequisites) khỏi Stage 2 Priority Scoring `[0, 100]`, anti-review-starvation, tự động đưa `PROVISIONAL_MASTERED` vào `REVIEW`, auto `CHALLENGE`.
  - `curriculum-dag.ts`: Kahn DAG cycle check, cross-level check, cấm phi-Speaking phụ thuộc Voice Speaking, kế thừa Mastery theo `competencyCode`.
  - `teaching-loop-and-validator.ts`: Teaching Loop tối đa 2 vòng → `NEEDS_REVIEW`, `COMPLETED_PENDING_GRADE`, FSRS mapper an toàn biên/NaN, `evaluateSpeakingAssessmentCapabilities()` (không chấm WPM/fluency khi thiếu STT timing), phòng thủ Prompt Injection đa lớp, xử lý bất đồng 2 model.
- [x] 20 invariant unit tests (fake clock) + 8 AI policy guard tests + 36 Free Study regression tests: **100% PASS**.

### 🟡 Phase 1 — CEFR Matrix A1–A2, Curated Banks, 14 Prisma Models & Benchmark (`PARTIAL — Mã nguồn & Kiểm thử PASS 100%, chờ Staging DB & hoàn tất Benchmark`)
- [x] **CEFR Coverage Matrix 18 chủ điểm thực tế A1–A2** (`docs/COACH-CURRICULUM-A1-A2.md`): Đã vá 2 lỗ hổng lớn (Nhà ở & môi trường xung quanh: `cefr:a1-rd-home-neighborhood`; Sức khỏe & nhu cầu cơ bản: `cefr:a2-sp-health-basic-needs`) + mở rộng Ngày tháng/Số thứ tự (`1st/2nd/3rd/21st`, 12 tháng).
- [x] **Curated Curriculum A1–A2** (`apps/api/src/coach/curriculum/a1-a2-curriculum.data.ts`): **24 Atomic Concepts** (4 cầu nối `PRE_A1` + 9 A1 + 11 A2) & **26 Can-Do Competencies** (13 A1 + 13 A2, đủ 5 kỹ năng, `8 CRITICAL / 14 CORE / 2 SUPPORTING / 2 OPTIONAL`), 41 cạnh prerequisite DAG hợp lệ 100%.
- [x] **Anti-Exhaustion Practice Bank (`289 items`, `\$0` LLM)**:
  - **158 mục biên soạn cốt lõi** (`a1-practice-bank`, `a2-practice-bank`, `practice-bank-expansion`, `practice-bank-anti-exhaustion`).
  - **131 mục tái sử dụng có kiểm duyệt từ Free Study** (`free-study-reusable-bridge.ts`: Translation Packs A1–A2, Curated Reading Stories A1–A2, Speaking Scenarios A2).
  - Bảo đảm **100% 26/26 năng lực có ≥ 8 ngữ cảnh độc lập khác nhau** (min = 8, max = 38); đã pass bài mô phỏng cạn học liệu (sai + Teaching Loop + `hints=3` + `hints=1` → vẫn hồi phục về `MASTERED` với `0` LLM calls).
- [x] **Strictly Isolated Assessment Bank (`81 items`) & 6 Blueprints + 3 Rubrics**:
  - `30 A1` (Form A + Form B Retake, 0 lặp đề) + `30 A2` (Form A + Form B Retake, 0 lặp đề) + `21 Placement Calibration Probes` (`PRE_A1` 0.8 → `B2` 4.2).
  - 0 trùng lặp với Practice Bank; đã pass bài mô phỏng toàn bộ vòng đời Placement, Challenge, Weekly, Level-Up Form A/B Retake và Supplemental Speaking.
- [x] **14 Model Prisma Mới + 2 cột `AIRequestLog` + Migration SQL thuần bổ sung**:
  - `apps/api/prisma/schema.prisma` (`prisma validate` & `prisma generate` PASS).
  - `apps/api/prisma/migrations/20261222173500_coach_v3_1_phase1_schema/migration.sql` (545 dòng, 14 `CREATE TABLE`, 0 `DROP`/`DELETE`/`TRUNCATE`).
  - `apps/api/prisma/seed-coach-a1-a2.ts` (seed idempotent đã test chạy 3 lần liên tiếp 0 trùng, giữ nguyên trạng thái `REVOKED` của admin, không đụng dữ liệu người học).
- [x] **Mở rộng Golden Benchmark Dataset lên 64 mẫu độc lập** (`golden-dataset.v1.json`) & **chạy Live Benchmark miễn phí (`\$0`) có checkpoint**:
  - `groq/openai/gpt-oss-120b`: Hoàn thành **64/64 mẫu hợp lệ** (100% JSON, 0 lỗi API, `MAE=6.14`, `Pass/Fail=92.2%`, `Injection=5/5`, `Hallucination=5%`, `avg=1.16s`, `ConceptId=65.8%` cần tinh chỉnh prompt/deterministic assist).
  - `groq/qwen/qwen3.8-27b`: Đã lưu checkpoint **19/64 mẫu hợp lệ** (`MAE=2.37`, `Pass/Fail=94.7%`, `ConceptId=80%`, `Hallucination=0%`, `avg=0.89s`).
  - `groq/openai/gpt-oss-20b`: Đã lưu checkpoint **9/64 mẫu** (5 hợp lệ sau khi chuyển `reasoning_effort: low`).
  - `openrouter/google/gemma-4-31b-it:free` & `z-ai/glm-5.3:free`: Đang bị upstream HTTP 429 rate-limit (`NOT_QUALIFIED` làm primary).
  - **Chi phí thực tế xác minh qua OpenRouter `/api/v1/key`**: `deltaPaidCostUsd = \$0.000000`.

---

## 2. Còn Lại Gì (Remaining Work)

### 🔜 Việc cần chốt để khép Phase 1 sang `PASS` 100%
1. **PostgreSQL Staging (cần xác nhận hạ tầng trước khi chạy)**:
   - Máy local hiện chưa cài PostgreSQL/Docker và `.env` đang trỏ sang VPS DB (`:5435/english_learning_ai`).
   - Cần chọn 1 phương án an toàn (không chạm production DB): (A) Cài Postgres/Docker local, hoặc (B) Tạo 1 database staging riêng (`english_learning_ai_staging`) trên VPS.
   - Sau khi có DB staging: chạy `prisma migrate deploy`, xác minh FK/unique/index, chạy `seed-coach-a1-a2.ts` tối thiểu 2 lần và kiểm thử trên bản dữ liệu cũ đã ẩn danh.
2. **Hoàn tất nốt Live Benchmark miễn phí (`\$0`, khôi phục từ checkpoint có sẵn)**:
   - Chạy nốt checkpoint 45 mẫu còn lại cho `groq/qwen/qwen3.8-27b`, 55 mẫu cho `groq/openai/gpt-oss-20b`, và chạy 3-pass Consistency SD (`temp=0.1`) trên 6 mẫu đại diện.
   - Tinh chỉnh prompt phân loại `conceptId` (nâng từ `65.8%` lên `≥ 85%`) + cải thiện xử lý nhiễu đồng âm STT trước khi chốt bảng Model Routing cuối cho Phase 2.
3. **Phản biện chuyên gia ngôn ngữ độc lập (tùy chọn bổ sung)**: Rà soát mẫu ngôn ngữ thực tế ngoài kiểm định tự động & ngữ nghĩa nội bộ.

### 📋 Phase 2 — Backend Coach Module (Vertical Slice A1–A2) *(Chưa bắt đầu)*
- [ ] Tạo `CoachModule` với toàn bộ REST API `/api/v1/coach/*` + Zod contracts trong `packages/contracts`.
- [ ] Thực thi Server-Trust (`POST /coach/sessions/:id/hint`, server tự tính `hintsUsed`/`attemptNo`), `idempotencyKey`, optimistic locking `version`, transaction đa bảng.
- [ ] Kết nối Curated Bank + Validated Cache + Qualified Free AI (theo kết quả benchmark), hàng đợi `pg-boss` retry cho `COMPLETED_PENDING_GRADE`, workflow báo lỗi 4 trạng thái + tái tính Mastery khi `CONFIRMED_INVALID`.
- [ ] Integration tests (idempotency, ownership isolation, Mastery Gate `403`/unlock, quota failure → `COMPLETED_PENDING_GRADE`).

### 📋 Phase 3 — Coach Studio UI (Vertical Slice A1–A2 End-to-End) *(Chưa bắt đầu)*
- [ ] UI Coach Studio tách biệt + công tắc chuyển Free Study (`COACH_V3_ENABLED`).
- [ ] Màn Onboarding & Adaptive Placement (5 kỹ năng riêng + Option A No-Mic).
- [ ] Roadmap & Mastery Hub + Reusable Learning Block Player (3 nấc hint, Teaching Loop, báo lỗi câu hỏi, khôi phục khi mất mạng).
- [ ] Phòng thi Level-Up A1/A2 + Remedial + Học tiếp không giới hạn + Browser QA E2E Desktop & Mobile (Light/Dark, VI/EN).

### 📋 Phase 4 — Mở rộng Giáo trình B1–C2 & Specialized Tracks *(Chưa bắt đầu)*
- [ ] Mở rộng Concepts, Competencies, Practice/Assessment Banks cho B1, B2, C1, C2 (`cefr-core-v1.1`).
- [ ] Tách track `SPECIALIZED` (TOEIC, Công việc, Giao tiếp thực chiến, Học thuật) + Weekly Assessment + Báo cáo tốt nghiệp chặng.

### 📋 Phase 5 — Production Hardening, Cost Dashboard & Docs *(Chưa bắt đầu)*
- [ ] Cost Dashboard từ `AIRequestLog.estimatedCostUsd`, tinh chỉnh ngưỡng `COACH_POLICY` từ dữ liệu học viên thật, cập nhật `docs/API.md` & `docs/DATABASE.md`, chạy staging migration + backup `pg_dump` trước khi lên production.
