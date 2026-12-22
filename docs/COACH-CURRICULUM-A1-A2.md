# CEFR Coverage Matrix & Curated Curriculum A1–A2 (`cefr-core-v1.0.0`)

> **Tuyên bố tham chiếu**: Giáo trình nội bộ được biên soạn tham chiếu theo CEFR Companion Volume (Council of Europe) cho người Việt học tiếng Anh — không phải chứng chỉ quốc tế chính thức. Mọi học liệu đều có phiên bản (`contentVersion`), trạng thái kiểm duyệt (`ACTIVE | FLAGGED | REVOKED`) và có thể vô hiệu hóa khi phát hiện sai sót.

---

## 1. Phạm vi & Cấu trúc Tổng quan

- **Mã giáo trình (`CoachCurriculum`)**: `cefr-core` · Phiên bản: `v1.0.0` · Track: `CEFR_CORE`.
- **Cầu nối PRE_A1 cho người mất gốc**: 4 khái niệm nền tảng (`isPreA1Bridge = true`) gắn vào năng lực đầu vào `cefr:a1-gv-be-intro`, `cefr:a1-li-personal-numbers` giúp người mất gốc nắm chắc trật tự câu `S-V-O`, động từ `to be`, mạo từ `a/an` theo âm, và số đếm/giờ giấc/giá tiền trước khi học sâu hơn.
- **Tổng số Atomic Concepts (`CoachConcept`)**: **22 khái niệm** (4 cầu nối PRE_A1 + 8 lõi A1 + 10 lõi A2).
- **Tổng số Can-Do Competencies (`CoachCompetency`)**: **24 năng lực** (12 A1 + 12 A2), phủ đầy đủ 5 kỹ năng ở cả 2 bậc.
- **Khóa bền vững chống kế thừa sai**: Toàn bộ `competencyCode` đều gắn tiền tố track (`cefr:a1-...`, `cefr:a2-...`) để tách biệt tuyệt đối với các track chuyên biệt tương lai (`toeic:...`, `work:...`).

---

## 2. CEFR Coverage Matrix A1–A2 (5 Kỹ năng × 2 Bậc)

| Kỹ năng | Bậc A1 (12 năng lực) | Bậc A2 (12 năng lực) | Ghi chú tách Learning vs Verification Scope |
|---|---|---|---|
| **Grammar & Vocabulary** (6) | 1. `cefr:a1-gv-be-intro` (`CRITICAL`, PRE_A1 bridge)<br>2. `cefr:a1-gv-present-routine` (`CRITICAL`)<br>3. `cefr:a1-gv-there-can-requests` (`CORE`) | 4. `cefr:a2-gv-past-narrative` (`CRITICAL`)<br>5. `cefr:a2-gv-future-compare` (`CRITICAL`)<br>6. `cefr:a2-gv-modals-perfect` (`CORE`) | Khung xương ngữ pháp + từ vựng chức năng cho toàn bộ 4 kỹ năng còn lại |
| **Listening** (4) | 7. `cefr:a1-li-personal-numbers` (`CRITICAL`)<br>8. `cefr:a1-li-cafe-directions` (`CORE`) | 9. `cefr:a2-li-appointments-plans` (`CRITICAL`)<br>10. `cefr:a2-li-past-stories-advice` (`CORE`) | Không phụ thuộc vào Voice Speaking; kiểm tra hiểu chi tiết & ý chính |
| **Reading** (4) | 11. `cefr:a1-rd-signs-schedules` (`CORE`)<br>12. `cefr:a1-rd-daily-profile` (`CORE`) | 13. `cefr:a2-rd-emails-notices` (`CORE`)<br>14. `cefr:a2-rd-short-articles` (`CORE`) | Biển báo/lịch trình → đoạn văn đời sống → email dịch vụ → bài viết ngắn |
| **Writing** (6) | 15. `cefr:a1-wr-self-intro-note` (`CRITICAL`)<br>16. `cefr:a1-wr-short-message` (`CORE`)<br>17. `cefr:a1-wr-hobby-postcard` (`OPTIONAL`) | 18. `cefr:a2-wr-past-weekend-story` (`CRITICAL`)<br>19. `cefr:a2-wr-reschedule-email` (`CORE`)<br>20. `cefr:a2-wr-product-comparison` (`OPTIONAL`) | Bài mở có rubric theo bậc (`rubric-a1-v1`, `rubric-a2-v1`), chấp nhận nhiều cách diễn đạt đúng |
| **Speaking** (4) | 21. `cefr:a1-sp-greet-introduce` (`CORE`)<br>22. `cefr:a1-sp-order-food-cafe` (`SUPPORTING`) | 23. `cefr:a2-sp-past-and-plans` (`CORE`)<br>24. `cefr:a2-sp-service-reschedule` (`SUPPORTING`) | Không có năng lực phi-Speaking nào phụ thuộc cứng vào Speaking; không có micro → học khái niệm qua `TEXT_CONVERSATION` và cấp `PARTIALLY_VERIFIED` |

### Phân bổ theo Tier (24 Competencies)

| Tier | A1 | A2 | Tổng | Vai trò trong Mastery Gate (`COACH_POLICY_V1.1.1`) |
|---|---:|---:|---:|---|
| `CRITICAL` | 4 | 4 | **8** | Bắt buộc 100% `MASTERED (1.0)` |
| `CORE` | 6 | 6 | **12** | Tổng tỷ lệ trọng số ≥ 85% (`MASTERED=1.0`, `PROVISIONAL_MASTERED=0.5`, `REVIEWING=0.0`) |
| `SUPPORTING` | 1 | 1 | **2** | Mở rộng độ tự nhiên giao tiếp, không khóa cứng Gate |
| `OPTIONAL` | 1 | 1 | **2** | Bài tập mở rộng tự chọn theo hứng thú |
| **Tổng** | **12** | **12** | **24** | Phủ đủ 5 kỹ năng × 2 bậc |

---

## 3. Nguyên tắc Kiểm duyệt Học liệu (Content QA Rules)

Mọi mục học liệu trong Practice Bank và Assessment Bank đều phải vượt qua bộ kiểm duyệt tự động tại `apps/api/test/coach/phase1-curriculum-and-bank.spec.ts`:
1. **DAG Integrity**: `validateCurriculumDag()` đạt `valid = true` — 0 chu trình, 0 prerequisite thiếu, 0 liên kết ngược bậc CEFR, 0 năng lực phi-Speaking phụ thuộc Voice Speaking, 0 `conceptCode` chưa khai báo.
2. **Bank Isolation**: `PRACTICE` và `ASSESSMENT_EXAM` tách biệt 100% — 0 trùng `code`/`id`, 0 trùng `contextHash`, 0 trùng lặp gần nhau (`evaluateContextNovelty()` giữa 2 ngân hàng).
3. **MCQ Quality**: Mọi câu trắc nghiệm vượt qua `validateMcqDeterministically()` (3–4 lựa chọn khác nhau, `correctIndex` hợp lệ, giải thích tiếng Việt ≥ 10 ký tự, gợi ý mức 1 không làm lộ đáp án chính xác).
4. **Independent Context Diversity**: Mọi năng lực `CRITICAL` và `CORE` có tối thiểu **3 ngữ cảnh độc lập khác nhau** trong Practice Bank (đều đạt `isNovel = true` theo 3 quy tắc `RECENT_HASH`, `SAME_FAMILY_HIGH_OVERLAP < 0.55`, `CROSS_FAMILY_NEAR_DUPLICATE < 0.75`) để hỗ trợ thực sự chu trình `LEARNING → PROVISIONAL_MASTERED → MASTERED`.
5. **Open-Ended Rubric & Multiple Valid Answers**: Mọi bài dịch/viết/nói đều gắn `rubricVersion` tương ứng bậc CEFR và có tối thiểu **2 phương án diễn đạt đúng** (`acceptableAlternatives.length >= 2`), tuyệt đối không ép một đáp án duy nhất.
