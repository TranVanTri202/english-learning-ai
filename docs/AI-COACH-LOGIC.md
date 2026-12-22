# Logic Gia sư AI Kèm 1-1 (Luma AI)

Tài liệu tóm tắt đầy đủ luồng hoạt động hiện tại của chế độ **AI Kèm 1-1** (`coach-store.ts`, `ai-placement-modal.tsx`, `today-home.tsx`, `ai-guided-bar.tsx`).

---

## 1. Tổng quan luồng hoạt động

```mermaid
flowchart TD
    A["Chọn chế độ học trên Home"] --> B{"AI Kèm 1-1 hay Học tự do?"}
    B -- "Học tự do" --> C["Hiện đầy đủ kỹ năng tự chọn"]
    B -- "AI Kèm 1-1" --> D{"Đã làm bài chẩn đoán?"}
    D -- "Chưa" --> E["Modal Thiết lập & Chẩn đoán 2 phút"]
    E --> E1["1. Chọn Mục tiêu + Trình độ đích (A2/B1/B2/C1)"]
    E1 --> E2["2. Làm 6 câu chẩn đoán nhanh"]
    E2 --> E3["3. Tính trình độ (A1–B2) + 2 kỹ năng yếu"]
    E3 --> F["Sinh Lộ trình 3 chặng hôm nay (xoay vòng theo ngày)"]
    D -- "Rồi" --> F
    F --> G["Học lần lượt Chặng 1 → 2 → 3"]
    G --> H["Thanh AI Guided Bar bám theo trên mọi màn hình"]
    H --> I{"Xong 3/3 chặng?"}
    I -- "Chưa" --> G
    I -- "Rồi" --> J["Mở 2 tùy chọn"]
    J --> J1["⚡ Học thêm 3 chặng mới hôm nay (xoay kỹ năng khác)"]
    J --> J2["🚀 Nâng cấp lên bậc tiếp theo (tối đa 1 lần/ngày + đồng bộ CEFR)"]
```

---

## 2. Giai đoạn 1: Chọn chế độ & Thiết lập mục tiêu

1. **Chuyển đổi chế độ trên Trang chủ (`TodayHome`)**:
   - **AI Kèm 1-1 (`guided`)**: Mặc định cho người mới — hiển thị lộ trình 3 chặng ngắn mỗi ngày kèm thanh **AI Guided Bar** bám theo trên mọi tab.
   - **Học tự do (`free`)**: Dành cho người muốn tự chọn kỹ năng học bất kỳ lúc nào (vẫn giữ nguyên dữ liệu lộ trình nếu muốn bật lại).
2. **Chọn Mục tiêu học tập (`CoachGoal`)**:
   - 🌱 **Lấy lại gốc (`A1–A2`)**: Từ vựng, 12 thì, phản xạ nói cơ bản.
   - 💼 **Giao tiếp & Công việc (`A2–B2`)**: Giao tiếp AI, tình huống thực tế, luyện dịch.
   - 🏆 **Luyện thi TOEIC (`A2–C1`)**: 7 Part TOEIC, tốc độ & độ chính xác.
   - 📰 **Đọc báo & Tài liệu (`B1–C1`)**: Tin tức song ngữ, từ vựng chuyên ngành.
3. **Chọn Trình độ mục tiêu đầu ra (`targetLevel`)**:
   - Người học chọn đích đến của lộ trình: **`A2` / `B1` / `B2` / `C1`** (mặc định `B2`).
   - Trên Home sẽ hiển thị badge lộ trình rõ ràng, ví dụ: **`A1 → B2`**.

---

## 3. Giai đoạn 2: Bài chẩn đoán nhanh (6 câu — ~2 phút)

- Gồm 6 câu trắc nghiệm phủ các kỹ năng: **Ngữ pháp** (3 câu), **Từ vựng** (1 câu), **Đọc hiểu** (1 câu), **Luyện dịch** (1 câu).
- **Cách chấm trình độ (`assessedLevel`)**:
  | Số câu đúng | Trình độ xếp loại |
  |---|---|
  | 0 – 2 câu | **A1** |
  | 3 câu | **A2** |
  | 4 – 5 câu | **B1** |
  | 6 câu | **B2** |
- **Cách xác định điểm yếu (`weakSkills`)**:
  - Lấy tối đa **2 kỹ năng có câu trả lời sai** trong bài test.
  - Nếu đúng cả 6/6 câu, mặc định ưu tiên rèn phản xạ chủ động: `["speaking", "reading"]`.

---

## 4. Giai đoạn 3: Cách AI kèm hằng ngày (Lộ trình 3 chặng)

Mỗi ngày (dựa trên ngày giờ Việt Nam `UTC+7`), hàm `buildDailySteps()` tự động sinh **3 chặng (~15 phút)** theo cấu trúc chuẩn **Khởi động → Nạp đầu vào → Thực hành đầu ra**, **xoay vòng theo ngày** (`getDaySeed(today)`) và gắn đúng trình độ **`assessedLevel`**:

| Chặng | Vai trò | Logic chọn bài |
|---|---|---|
| **Chặng 1** (3–4 phút) | **Khởi động** | Nếu có từ vựng đến hạn ôn (**FSRS**) → ưu tiên `Ôn X từ sắp quên`. Nếu chưa có → xoay vòng giữa **Từ vựng** và **Ngữ pháp (12 Thì)** theo ngày. |
| **Chặng 2** (6 phút) | **Nạp đầu vào (Input)** | Xoay vòng theo ngày giữa **Nghe & chép**, **Đọc song ngữ**, **Ngữ pháp** (hoặc ưu tiên **TOEIC** / **Đọc tin tức** theo mục tiêu đã chọn). |
| **Chặng 3** (5 phút) | **Thực hành đầu ra (Output)** | Xoay vòng theo ngày giữa **Giao tiếp AI**, **Luyện dịch Việt → Anh**, và **Luyện viết có AI chấm bài**. |

- **Thanh AI Guided Bar (`ai-guided-bar.tsx`)**: Khi người học bấm vào bất kỳ chặng nào, thanh gia sư luôn bám ở đầu màn hình để nhắc đang ở chặng mấy/3, lý do cần học chặng này, nút **"Xong chặng này ✓"** và nút chuyển thẳng sang chặng tiếp theo để không bị lạc lối.

---

## 5. Khi làm ĐÚNG vs làm SAI trong từng kỹ năng

| Tình huống | Hệ thống xử lý như thế nào? |
|---|---|
| **Làm ĐÚNG** | - Cộng điểm tiến độ bài học / Part (TOEIC chỉ cộng tiến độ khi làm đúng).<br>- Cộng chuỗi ngày học (Streak) & thời gian học hôm nay.<br>- Từ vựng trong **FSRS** được giãn lịch ôn dài hơn (1d → 3d → 7d...).<br>- Ở **Luyện viết**, bài đạt từ **60/100 điểm** trở lên mới tính hoàn thành đạt chuẩn. |
| **Làm SAI** | - **TOEIC**: Không cộng vào thanh tiến độ hoàn thành; tự động đưa câu sai vào **Kho lỗi sai (Error Bank)** (vd: *"2 câu làm sai ở P5 đang chờ ôn lại"*).<br>- **Ngữ pháp / Luyện dịch / Luyện viết / Giao tiếp**: AI hoặc engine chấm chỉ rõ từng lỗi sai (kể cả lỗi ngữ pháp cơ bản như `a/an`, chia động từ) + giải thích bằng tiếng Việt + đưa câu viết lại tự nhiên.<br>- **Từ vựng FSRS**: Khi chọn *Quên / Khó*, hệ thống đặt lại lịch ôn ngắn (1 phút / trong ngày) để nhắc ôn lại ở **Chặng 1** ngày kế tiếp. |

---

## 6. Sau khi hoàn thành 3/3 chặng trong ngày

Khi cả 3 chặng đều chuyển trạng thái **Đã hoàn thành**:
1. **Muốn học tiếp ngay trong ngày**:
   - Hiện nút **`⚡ Học thêm 3 chặng mới hôm nay`** (`generateBonusSet()`).
   - Bấm vào sẽ sinh ngay **Chặng học thêm #1, #2...**, tự động xoay sang các kỹ năng khác (Nghe / Đọc / Viết / Dịch / Giao tiếp) để người chăm học luyện liên tục không bị cụt.
2. **Nâng cấp trình độ (`levelUp`) — Chống spam**:
   - Hiện nút **`🚀 Nâng cấp lên {nextLevel}`** (vd: `A1 → A2`).
   - **Giới hạn an toàn**: Chỉ cho phép nâng **tối đa 1 bậc/ngày** sau khi hoàn thành đủ 3/3 chặng (`lastLevelUpDate !== today`), chặn tình trạng bấm liên tục nhảy từ `A1 → C2` trong 1 ngày.
   - Khi nâng cấp, hệ thống tự động gọi `apiClient.updateMyPreferences({ cefrLevel: upgraded })` để **đồng bộ độ khó mới lên Backend** cho toàn bộ ứng dụng.
3. **Sang ngày hôm sau**:
   - `ensureTodayPlan()` tự động nhận diện ngày mới, reset bộ 3 chặng với `daySeed` mới để xoay sang tổ hợp kỹ năng khác, đồng thời ưu tiên nhắc ôn lại các từ FSRS vừa đến hạn.

---

## 7. Khi đạt tới trình độ mong muốn (`targetLevel`) thì sao?

- Khi `assessedLevel` tiến dần theo từng bậc `A1 → A2 → B1 → B2 → C1 → C2`:
  - **Đạt tới `targetLevel` (vd: `B2 → B2`)**: Bạn vẫn có thể tiếp tục duy trì lịch học 3 chặng hằng ngày để giữ phong độ, hoặc đặt mục tiêu cao hơn (vd: nâng lên `C1`) bất kỳ lúc nào.
  - **Đạt mốc tối đa `C2`**: Nút `🚀 Nâng cấp` tự động ẩn (`getNextLevel() === null`), hệ thống chuyển sang chế độ duy trì chuyên sâu với các chặng xoay vòng hằng ngày và nút `⚡ Học thêm 3 chặng mới hôm nay`.

---

> **Lưu ý kiến trúc hiện tại**: Trạng thái lộ trình AI Coach (`mode`, `goal`, `assessedLevel`, `targetLevel`, `dailySteps`) hiện đang lưu tại `localStorage` (`luma_ai_coach_plan_v1`), còn `cefrLevel` đã đồng bộ lên Backend DB qua `updateMyPreferences`. Trong giai đoạn tiếp theo có thể đồng bộ toàn bộ `coach-store` lên PostgreSQL để giữ nguyên tiến độ 3 chặng khi đổi thiết bị.
