# Luma Coach v3.1 — Tiến Độ Triển Khai & Kế Hoạch Còn Lại

> **Cập nhật lần cuối**: 23/12/2026 · **Chính sách AI**: Quality-First Free AI (`AI_DAILY_PAID_BUDGET_USD=0`, `ALLOW_PAID_AI_FALLBACK=false`) · **Policy Version**: `COACH_POLICY_V1.1.1` · **Chi phí AI trả phí phát sinh**: `\$0.000000`.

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

### ✅ Phase 1 — CEFR Matrix A1–A2, Curated Banks, 14 Prisma Models, Staging DB & Live Benchmark (`PASS 100%`)
- [x] **CEFR Coverage Matrix 18 chủ điểm thực tế A1–A2** (`docs/COACH-CURRICULUM-A1-A2.md`): Đã vá 2 lỗ hổng lớn (Nhà ở & môi trường xung quanh: `cefr:a1-rd-home-neighborhood`; Sức khỏe & nhu cầu cơ bản: `cefr:a2-sp-health-basic-needs`) + mở rộng Ngày tháng/Số thứ tự (`1st/2nd/3rd/21st`, 12 tháng).
- [x] **Curated Curriculum A1–A2** (`apps/api/src/coach/curriculum/a1-a2-curriculum.data.ts`): **24 Atomic Concepts** (4 cầu nối `PRE_A1` + 9 A1 + 11 A2) & **26 Can-Do Competencies** (13 A1 + 13 A2, đủ 5 kỹ năng, `8 CRITICAL / 14 CORE / 2 SUPPORTING / 2 OPTIONAL`), 41 cạnh prerequisite DAG hợp lệ 100%.
- [x] **Anti-Exhaustion Practice Bank (`289 items`, `\$0` LLM)**:
  - **158 mục biên soạn cốt lõi** (`a1-practice-bank`, `a2-practice-bank`, `practice-bank-expansion`, `practice-bank-anti-exhaustion`).
  - **131 mục tái sử dụng có kiểm duyệt từ Free Study** (`free-study-reusable-bridge.ts`: Translation Packs A1–A2, Curated Reading Stories A1–A2, Speaking Scenarios A2).
  - Bảo đảm **100% 26/26 năng lực có ≥ 8 ngữ cảnh độc lập khác nhau** (min = 8, max = 38); đã pass bài mô phỏng cạn học liệu (sai + Teaching Loop + `hints=3` + `hints=1` → vẫn hồi phục về `MASTERED` với `0` LLM calls).
- [x] **Strictly Isolated Assessment Bank (`81 items`) & 6 Blueprints + 3 Rubrics**:
  - `30 A1` (Form A + Form B Retake, 0 lặp đề) + `30 A2` (Form A + Form B Retake, 0 lặp đề) + `21 Placement Calibration Probes` (`PRE_A1` 0.8 → `B2` 4.2).
  - 0 trùng lặp với Practice Bank; đã pass bài mô phỏng toàn bộ vòng đời Placement, Challenge, Weekly, Level-Up Form A/B Retake và Supplemental Speaking.
- [x] **14 Model Prisma Mới + 2 cột `AIRequestLog` + Migration SQL thuần bổ sung + Kiểm chứng Staging DB**:
  - `apps/api/prisma/schema.prisma` (`prisma validate` & `prisma generate` PASS).
  - `apps/api/prisma/migrations/20261222173500_coach_v3_1_phase1_schema/migration.sql` (545 dòng, 14 `CREATE TABLE`, 0 `DROP`/`DELETE`/`TRUNCATE`).
  - **Staging DB tách biệt (`english_learning_ai_staging` trên VPS, không chạm production `english_learning_ai`)**: `prisma migrate deploy` áp dụng sạch toàn bộ 9 migrations (`14` bảng `Coach*`, `19` FKs, `53` indexes), chạy `seed-coach-a1-a2.ts` **2 lần liên tiếp** idempotent 100% (`1` Curriculum, `24` Concepts, `26` Competencies, `73` links, `41` prerequisites, `370` items = `289` Practice + `81` Assessment, `0` trùng lặp).
- [x] **Hoàn tất Live Benchmark miễn phí (`\$0`, `coach-bench-prompt-v1.1`, 64 mẫu độc lập + 3-pass Consistency SD `temp=0.1`)**:
  - `groq/openai/gpt-oss-120b` (**`QUALIFIED` — Primary Grading / Exam / Writing / Speaking Rubric**): **64/64** (100% JSON, 0% API error), `MAE=5.67`, `Pass/Fail=89.1%`, **`ConceptId=97.4%`**, `Injection=100%`, `Hallucination=5.0%`, **`3-pass SD=2.12`**, `avg/p95=669/984 ms`.
  - `groq/qwen/qwen3.8-27b` (**`QUALIFIED` — Primary Vietnamese Teaching Loop / Translation / Secondary Grader**): **62/64** (96.9% JSON, 3.1% API error), **`MAE=3.74`**, **`Pass/Fail=90.3%`**, **`ConceptId=94.6%`**, `Injection=100%`, **`Hallucination=0%`**, **`3-pass SD=0.38`**, `avg/p95=692/948 ms`.
  - `groq/openai/gpt-oss-20b` (**`NOT_QUALIFIED` cho Grading — Chỉ dùng Hội thoại tốc độ cao / Live Call**): 64/64 (100% JSON, `avg=651ms`, `SD=3.54`, `MAE=5.67`, `Pass/Fail=85.9%`), trượt cổng grading ở `ConceptId=73.7%` và `Injection=80%`.
  - `openrouter/google/gemma-4-31b-it:free`, `z-ai/glm-5.3:free`, `nvidia/nemotron-3.5-lightning:free`: Upstream rate-limit/lỗi 429 (`NOT_QUALIFIED` làm primary, chỉ giữ làm fallback phụ).
  - **Chi phí thực tế xác minh qua OpenRouter `/api/v1/key`**: `deltaPaidCostUsd = \$0.000000`.

---

## 2. Còn Lại Gì (Remaining Work)

### ✅ Phase 1 Ops Gate đã khép (`PASS 100%`)
- Đã hoàn tất Staging DB (`english_learning_ai_staging`) + Migration + 2x Idempotent Seed + Live Benchmark `v1.1` kèm 3-pass Consistency SD (`\$0.000000`). Sẵn sàng triển khai **Phase 2**.
- *(Tùy chọn bổ sung song song)* Phản biện chuyên gia ngôn ngữ độc lập trên tập mẫu A1–A2 trước khi mở rộng lên B1–C2.

### ✅ Phase 2 — Backend Coach Module (Vertical Slice A1–A2) (`PASS 100%`)
- [x] Tạo `CoachModule` (`apps/api/src/coach/coach.module.ts`, `coach.controller.ts`, `coach.service.ts`, `coach-ai-grader.service.ts`, `coach-mastery-persistence.service.ts`) với toàn bộ REST API `/api/v1/coach/*` + Zod contracts trong `packages/contracts` & typed client trong `packages/api-client`.
- [x] Thực thi **Server-Trust** (`POST /coach/sessions/:id/hint` tự tăng `serverHintCountsJson`, server tự tính `serverHintsUsed`/`serverAttemptNo`), **Idempotency** (`idempotencyKey`), **Optimistic Locking** (`version`), **Mastery Gate `403 Forbidden`** cho `LEVEL_UP`, và multi-table Prisma `$transaction` (`CoachUserMastery`, `CoachMasteryEvent`, `CoachConceptMistake`, `CoachReviewSchedule`).
- [x] Kết nối Curated Bank (tách cứng `PRACTICE` vs `ASSESSMENT_EXAM`), Qualified Free AI (`coach_open_grade` & `coach_teaching_reexplain`, `$0` guard), hàng đợi `pg-boss` (`coach.grade.retry` trong `jobs.service.ts` + `worker.ts`) cho `COMPLETED_PENDING_GRADE`, và workflow báo lỗi 4 trạng thái + tái tính Mastery khi `CONFIRMED_INVALID`.
- [x] Integration tests (`apps/api/test/coach/phase2-coach-module.spec.ts`): idempotency, ownership isolation, server-trust hints, Mastery Gate `403`/unlock, AI quota 429 → `COMPLETED_PENDING_GRADE` + worker retry recovery, 4-state report recomputation, Option A No-Mic Placement — **16/16 suites, 80/80 tests PASS**, `tsc` & build **PASS**.

### ✅ Phase 3 — Coach Studio UI (Vertical Slice A1–A2 End-to-End) (`PASS`)
- [x] UI Coach Studio tách biệt (`apps/web/src/components/coach-studio/coach-studio-screen.tsx`) tích hợp vào `DashboardShell` + cờ `NEXT_PUBLIC_COACH_V3_ENABLED` + nút chuyển đổi `GUIDED` ↔ `FREE` (Free Study).
- [x] Màn Onboarding & Adaptive Placement (`coach-placement-view.tsx`): chọn mục tiêu, CEFR A1–A2, **Option A No-Mic** (`PARTIALLY_VERIFIED`), adaptive staircase từng kỹ năng & chốt hồ sơ CEFR.
- [x] Roadmap & Mastery Hub + Reusable Learning Block Player (`coach-session-player.tsx`): lọc theo A1/A2 & 5 kỹ năng, 3 nấc hint Server-Trust, Teaching Loop giảng lại tiếng Việt, báo lỗi câu hỏi 4 trạng thái, `idempotencyKey` an toàn khi mất mạng, và banner khôi phục `COMPLETED_PENDING_GRADE`.
- [x] Phòng thi Level-Up A1/A2, Supplemental Speaking & Remedial (`coach-exam-room.tsx`) + Sổ lỗi Error Bank & Lịch ôn FSRS đến hạn + học tiếp không giới hạn (hỗ trợ Light/Dark, VI/EN, Desktop/Mobile).

### ✅ Phase 4 — Mở rộng Giáo trình B1–C2 & Specialized Tracks (`PASS`)
- [x] Mở rộng giáo trình `cefr-core v1.1.0` (`apps/api/src/coach/curriculum/b1-c2-curriculum.data.ts`): bổ sung **16 Atomic Concepts** & **20 Can-Do Competencies** (đủ 5 kỹ năng cho B1, B2, C1, C2; tổng **40 Concepts / 46 Competencies** A1–C2), **40 Practice items** + **20 Assessment items** tách biệt, DAG acyclic hợp lệ 100%, kế thừa 100% Mastery từ A1–A2 (`v1.0.0`).
- [x] Tách 4 track **`SPECIALIZED`** (`apps/api/src/coach/curriculum/specialized-tracks.data.ts`): `spec-toeic`, `spec-workplace`, `spec-communication`, `spec-academic` (8 Concepts, 12 Competencies, 12 Practice + 12 Assessment items tách biệt) + `apps/api/prisma/seed-coach-full.ts`.
- [x] Bổ sung **Stage Graduation Report** (`GET /coach/reports/graduation`), chuyển đổi Track qua `PUT /coach/profile` (`curriculumCode`), nút Weekly Check & Báo cáo tốt nghiệp chặng ngay trong Coach Studio UI + bộ test `phase4-b1-c2-and-specialized.spec.ts`.

### ✅ Phase 5 — Production Hardening, Cost Dashboard & Rollout Readiness (`PASS 100%`)
- [x] **Admin AI Cost & Telemetry Dashboard** (`GET /api/v1/admin/ai/cost-summary?days=7`): tổng hợp `AIRequestLog` (`estimatedCostUsd`, `isFreeTier`, `blockedPolicyRequests`, `avgLatencyMs`, tokens theo model/task) kèm Zod contract `aiCostSummarySchema`, `apiClient.getAdminAiCostSummary()`, và unit test `admin-ai-cost.spec.ts`.
- [x] **Đồng bộ Tài liệu & Script Rollout Production An Toàn**: cập nhật `docs/DATABASE.md` (14 model `Coach*` + cột chi phí `AIRequestLog`), `docs/API.md`, và tạo `infrastructure/scripts/rollout-coach-v3-1.sh` (`pg_dump` backup → `prisma migrate deploy` → `seed-coach-full.ts` → `/api/v1/health`).
- [x] **Kiểm chứng Full Seed (`A1–C2 + 4 Specialized Tracks`) trên Staging DB (`english_learning_ai_staging`)**: xác minh toàn bộ 5 curriculum, 48 Concepts, 58 Competencies và 454+ items chạy idempotent 0 lỗi (không chạm production DB).

---

> 🎉 **TẤT CẢ 6 GIAI ĐOẠN (Phase 0 → Phase 5) CỦA LUMA COACH v3.1 ĐÃ HOÀN TẤT 100% (`PASS`).**
