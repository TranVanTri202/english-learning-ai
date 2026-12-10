# Luma AI — Tài Liệu Mô Tả Chi Tiết UI/UX Hiện Tại

> **Mục đích**: Mô tả toàn diện kiến trúc giao diện, hệ thống thiết kế (Design System), danh sách toàn bộ màn hình/tab, luồng trải nghiệm người dùng (UX Flow), tính năng chi tiết và các điểm tồn đọng UI/UX hiện tại của **Luma AI** (`apps/web`) để phục vụ review hoặc thiết kế lại (redesign).

---

## 1. Tổng Quan Kiến Trúc UI & Design System

### 1.1. Công nghệ Frontend
- **Framework**: Next.js 15 (App Router, Single-Page Shell tại `apps/web/src/components/dashboard-shell.tsx`).
- **Styling**: Tailwind CSS + CSS Custom Properties trong `apps/web/src/app/globals.css`.
- **Icons**: `lucide-react` + SVG custom (`LumaMascot`, `vocab-illustrations.tsx`).
- **Typography**: `Plus Jakarta Sans` & `Be Vietnam Pro` (hỗ trợ đầy đủ dấu tiếng Việt).
- **Ngôn ngữ giao diện**: Song ngữ **Tiếng Việt (mặc định)** / **Tiếng Anh** (chuyển đổi nhanh trên header).

### 1.2. Bảng màu & Theme (`globals.css`)
Hiện tại app hỗ trợ **Dark Mode (mặc định)**, **Light Mode**, và **Accent Noel**:

| Token | Light Mode | Dark Mode (Mặc định) | Vai trò |
| :--- | :--- | :--- | :--- |
| `--bg-canvas` | `#f6f9f8` | `#0b1220` | Nền trang chính (`.luma-aurora-bg` có radial gradient mờ) |
| `--bg-surface` | `#ffffff` | `#111b2e` | Nền card (`.luma-card`, bo góc `20px`), header, sidebar |
| `--bg-elevated` | `#eef4f2` | `#17233a` | Nền input, khối phụ, hover state |
| `--brand-primary` | `#14b8a6` | `#2dd4bf` | Màu nhấn chính (Teal) |
| `--brand-primary-action` | `#0d9488` | `#14b8a6` | Nền nút CTA chính |
| `--accent-lavender` | `#8b7ee8` | `#a79af2` | Nhấn phụ (FSRS, cộng đồng, AI) |
| `--accent-warm` | `#f5b942` | `#fbbf24` | Nhấn ấm (streak, mục tiêu, huy hiệu) |
| `--text-primary` | `#0f172a` | `#f1f5f9` | Chữ tiêu đề & nội dung chính |
| `--text-secondary` | `#475569` | `#94a3b8` | Chữ mô tả phụ |
| `--border-subtle` | `#e2e8f0` | `rgba(148,163,184,0.14)` | Viền card & thanh ngăn cách |

### 1.3. Bố cục khung ứng dụng (App Shell)
- **Desktop (`>= lg`)**:
  - **Top Header dính trên cùng (sticky)**: Logo `LUMA AI` + Mascot, thanh điều hướng ngang (các tab chính), nút đổi ngôn ngữ (`VI/EN`), nút đổi Sáng/Tối (lưu vào `localStorage` + DB), menu tài khoản (Avatar Google + Tên + Cài đặt + Đăng xuất).
  - **Focus Mode**: Khi vào sâu bài học Nghe (`listening` có `selectedLessonId`), TOEIC Focus, hoặc Speaking Focus → tự động ẩn khung điều hướng thừa để tập trung tối đa vào bài học.
- **Mobile (`< lg`)**:
  - Header rút gọn + **Bottom Navigation Bar** cố định ở đáy màn hình (5 mục chính) + Menu drawer mở rộng cho các mục phụ.
- **Thành phần toàn cục (Global Overlays)**:
  - `AiCoachWidget`: Nút chat AI Coach nổi ở góc dưới phải (hỏi đáp ngữ pháp, giải thích câu, gợi ý lộ trình).
  - `GoalCelebration`: Popup chúc mừng khi hoàn thành mục tiêu phút học trong ngày.
  - `ConfirmDialog`: Hộp thoại xác nhận dùng chung khi xóa bài học / xóa từ vựng.
  - `Toast`: Thông báo nổi góc màn hình.

---

## 2. Danh Sách Toàn Bộ Màn Hình & Mô Tả Chi Tiết

Ứng dụng hiện có **11 màn hình/chế độ chính** (1 màn hình Auth + 10 tab chức năng trong App Shell):

---

### Màn hình 0: Đăng nhập (`auth-card.tsx`)
- **Trạng thái hiện tại**: **Chỉ đăng nhập bằng Google** (đã tắt hoàn toàn đăng ký/đăng nhập bằng email & mật khẩu).
- **Bố cục**:
  - Card căn giữa màn hình (`max-w-[440px]`, `.luma-card` với `backdrop-blur`).
  - Logo Mascot Luma AI lớn + tiêu đề *"Chào mừng đến Luma AI"*.
  - Khung tóm tắt 3 giá trị cốt lõi (Luyện nghe video, Từ vựng FSRS, Luyện nói & viết AI).
  - Nút chính thức **Google Identity Services (GIS)** (`Tiếp tục với Google`).
  - Dòng chân trang bảo mật: *"Đăng nhập 1 chạm an toàn bằng Google, không cần mật khẩu"*.
- **UX**: Đăng nhập 1 chạm → tự tạo tài khoản nếu lần đầu → tự lấy tên + **Avatar Google** → đồng bộ theme & ngôn ngữ.

---

### Màn hình 1: Tổng quan (`activeTab === "overview"`)
- **Mục tiêu**: Điểm xuất phát mỗi ngày của người học.
- **Các khối giao diện hiện tại**:
  1. **Hero Banner**:
     - Badge tiến độ hôm nay (`Hôm nay: X/30 phút · B1`).
     - Tiêu đề lớn: *"Học & Luyện TOEIC & Tiếng Anh — Chào [Tên], sẵn sàng bứt phá chưa?"*.
     - 2 nút CTA chính: **Tiếp tục bài gần nhất** (hoặc Tạo bài mới) và **Ôn tập ngay**.
     - Card bài học gần nhất (nếu có) kèm ảnh thumbnail.
  2. **Khối Thống kê nhanh (KPI Cards)**: Số phút học hôm nay, chuỗi ngày (streak), số từ vựng đã lưu, số thẻ FSRS đến hạn.
  3. **Danh sách Bài học gần đây** (`readyLessons.slice(0, 3)`): Hiển thị 3 thẻ bài học có thumbnail + badge trạng thái + nút vào học ngay.
  4. **Lối tắt tính năng**: Các card dẫn nhanh sang TOEIC, Từ vựng, Luyện nói, Luyện dịch & viết.
- **Đánh giá UX hiện tại**: Hơi nhiều chữ và mang dáng dấp **admin dashboard** (nhiều ô số liệu/card đồng dạng), chưa tạo cảm giác hứng thú như một ứng dụng học ngôn ngữ hiện đại.

---

### Màn hình 2: Tạo bài học mới (`activeTab === "create"`)
- **Mục tiêu**: Biến mọi video/audio thành bài học tiếng Anh tương tác bằng AI.
- **3 phương thức nhập liệu**:
  1. **Dán link YouTube**: Nhập URL YouTube → lấy phụ đề/audio → tạo bài học.
  2. **Dán link Video trực tiếp (Facebook / TikTok / Direct MP4)**: Cơ chế **zero-storage** (không lưu file video nặng lên ổ cứng VPS, chỉ stream trực tiếp qua `yt-dlp` và cache 1 ảnh thumbnail ~27 KB).
  3. **Tải file từ máy (MP3 / MP4)**: Upload tối đa 100 MB, tối đa 30 phút.
- **UX xử lý nền**: Hiển thị trạng thái pipeline theo thời gian thực (`PENDING` → `DOWNLOADING` → `EXTRACTING_AUDIO` → `TRANSCRIBING` → `ANALYZING` → `READY`).

---

### Màn hình 3: Thư viện Bài học & Không gian Luyện nghe (`activeTab === "listening"` + `listening-workspace.tsx`)
Gồm **2 tầng giao diện**:

#### Tầng 3A: Danh sách Bài học (Library View)
- Thanh lọc **Bài của tôi** / **Thư viện cộng đồng**, ô tìm kiếm, lọc trạng thái.
- Lưới thẻ bài học (3 cột desktop, 1 cột mobile):
  - Ảnh bìa: Thumbnail YouTube / Thumbnail Facebook-TikTok (tải qua `/api/v1/media/:id/thumbnail`) / khung icon cho file MP3-MP4 upload.
  - Tiêu đề bài học, trình độ CEFR, trạng thái.
  - **Avatar + Tên người đăng bài** (`authorAvatarUrl`, `authorName`).
  - Nút bật/tắt **Chia sẻ lên Cộng đồng**, nút Xóa bài.

#### Tầng 3B: Không gian Luyện nghe (`listening-workspace.tsx`)
- **Bố cục 2 cột trên Desktop (dọc trên Mobile)**:
  - **Trái**: Trình phát Video (`<video>` hoặc `YouTubePlayer`) có poster thumbnail, màn hình chờ tải (spinner + ảnh nền mờ + nút *Thử tải lại* khi stream Facebook/TikTok mất 5–10s), thanh tua, cụm nút điều khiển: **Phát câu**, **Phát lại**, **Câu trước/sau**, **Tốc độ (0.75x – 1.5x)**, checkbox **Lặp câu** & **Tự chuyển**.
  - **Phải**: 4 chế độ luyện tập theo câu:
    1. **Nghe & Đọc (Listen & Read)**: Hiện câu tiếng Anh tách từng từ (highlight đồng bộ theo thời gian), bấm vào bất kỳ từ nào để tra nghĩa nhanh + **Lưu vào Sổ tay**, kèm bản dịch tiếng Việt bên dưới.
    2. **Điền từ (Fill in the blanks)**: Đục lỗ từ khóa theo mức Dễ/Vừa/Khó, chấm điểm deterministic (không gọi LLM), có nút Gợi ý & Hiện đáp án.
    3. **Nghe chép chính tả (Dictation)**: Gõ lại cả câu vừa nghe, so sánh từng từ đúng/sai.
    4. **Nghe & Nhại lại (Shadowing)**: Tích hợp `ShadowingButton` thu âm giọng người học và chấm độ khớp phát âm.

---

### Màn hình 4: Từ vựng (`activeTab === "vocabulary"` + `vocabulary-screen.tsx`)
*(Đã được thiết kế lại ở local thành 2 không gian tách biệt hoàn toàn)*:

#### Không gian 4A: Kho từ vựng (Learning Library)
- **Tầng 1 — Chọn 4 Kho học** (lưới 2x2 có hình minh họa **SVG riêng**):
  1. **TOEIC Thiết yếu** (600–900+)
  2. **IELTS Học thuật** (6.5–8.0+)
  3. **Thông dụng hằng ngày** (A2–B2 Core)
  4. **Giao tiếp thực tế** (Speaking & Life)
- **Tầng 2 — Chọn Chủ đề** (4 chủ đề/kho = 16 chủ đề, mỗi chủ đề có SVG minh họa riêng + tiến độ số từ đã lưu).
- **Tầng 3 — Học từ trong Chủ đề**:
  - Chế độ **Danh sách thẻ từ** (SVG chủ đề, từ, IPA, từ loại, CEFR, nút nghe phát âm, nghĩa Việt, ví dụ song ngữ, nút **Lưu vào Sổ tay**).
  - Chế độ **Lật thẻ học nhanh (Flashcard Mode)** ngay trong chủ đề.

#### Không gian 4B: Sổ tay của tôi (My Notebook — tách biệt hoàn toàn)
- Thanh **Thêm nhanh từ mới** (AI tự tra IPA, nghĩa Việt, định nghĩa Anh) + ô **Tìm kiếm**.
- Danh sách thẻ từ đã lưu (có phát âm, ghi chú cá nhân sửa trực tiếp, nút xóa).
- **Chế độ Ôn tập Sổ tay (Dedicated Notebook Review)**:
  - Giao diện lật thẻ tập trung chỉ cho các từ trong Sổ tay.
  - 2 nút hành động rõ ràng:
    - **Chưa thuộc — Giữ lại**: Giữ từ lại trong sổ tay, sang từ tiếp theo.
    - **Đã thuộc — Xóa khỏi sổ tay**: Xóa thẳng từ khỏi sổ tay và cập nhật bộ đếm.

---

### Màn hình 5: Ôn tập thông minh FSRS (`activeTab === "review"` + `review-screen.tsx`)
- Dành cho ôn tập lặp lại ngắt quãng theo thuật toán **FSRS**.
- Hiển thị thẻ flashcard đến hạn (`review/due`), lật xem nghĩa + ngữ cảnh câu gốc, đánh giá 4 mức: **Quên (Again)**, **Khó (Hard)**, **Tốt (Good)**, **Dễ (Easy)** để hệ thống tự tính ngày ôn tiếp theo.

---

### Màn hình 6: Luyện nói AI (`activeTab === "speaking"` + `speaking-screen.tsx`)
- **Tính năng**: Nhập vai hội thoại thực tế cùng AI (Quán cà phê, Phỏng vấn xin việc, Du lịch, Họp nhóm...).
- **Giao diện**:
  - Danh sách tình huống (Scenarios) để chọn.
  - Khung chat hội thoại 2 chiều, nút **Nhấn để nói** (Web Speech API / nhận diện giọng nói), tự động phát giọng đọc AI trả lời, kèm gợi ý câu trả lời mẫu & nhận xét sửa lỗi tự nhiên sau mỗi lượt nói.

---

### Màn hình 7: Luyện thi TOEIC (`activeTab === "toeic"` + `toeic-screen.tsx` + `toeic-mini-test.tsx`)
- **Tính năng**:
  - Luyện từng Part (Part 1 → Part 7) hoặc làm **Mini Test / Full Test** có đồng hồ đếm ngược.
  - Giao diện câu hỏi trắc nghiệm A/B/C/D, bảng điều hướng số câu, chấm điểm ngay sau khi nộp bài kèm giải thích chi tiết từng câu bằng tiếng Việt.

---

### Màn hình 8: Luyện Dịch & Luyện Viết (`activeTab === "translation"` + `translation-screen.tsx` + `writing-screen.tsx`)
- **Luyện dịch Việt → Anh**:
  - Dịch theo câu từ bài học, theo gói chủ đề (Translation Packs), hoặc sinh bài mới bằng AI.
  - AI chấm điểm, chỉ ra lỗi ngữ pháp/tự nhiên và gợi ý câu dịch chuẩn bản xứ.
- **Luyện viết (Writing)**:
  - 7 chế độ viết (Đặt câu, Viết lại câu, Viết có hướng dẫn, Dịch đoạn văn, Tóm tắt bài học, Viết tự do, Viết theo từ vựng).
  - Khung soạn thảo + bảng phân tích lỗi theo nhóm (`GRAMMAR`, `SPELLING`, `WORD_CHOICE`, `NATURALNESS`, `STRUCTURE`).

---

### Màn hình 9: Tiến độ học tập (`activeTab === "progress"` + `progress-screen.tsx`)
- Thống kê tổng quan: Tổng số phút học, biểu đồ hoạt động theo ngày, tỷ lệ thuộc từ vựng, số bài nghe/dịch/viết đã hoàn thành, lịch sử các lỗi thường gặp.

---

### Màn hình 10: Cài đặt (`activeTab === "settings"`)
- Cập nhật **Tên hiển thị**, **Trình độ mục tiêu (CEFR A1–C2)**, **Mục tiêu phút học mỗi ngày**, **Ngôn ngữ giao diện (VI/EN)**, **Chế độ Sáng/Tối**, **Chủ đề màu (Mặc định / Noel)**.
- Đăng xuất khỏi thiết bị hiện tại hoặc đăng xuất tất cả thiết bị.

---

## 3. Đánh Giá Thẳng Thắn Các Điểm Yếu UI/UX Hiện Tại (Để Redesign)

1. **Cảm giác "Admin Dashboard" quá rõ**:
   - Nhiều card vuông vức lặp lại cùng một cấu trúc (`.luma-card` viền mỏng + nền `#111b2e` trên `#0b1220`), thiếu điểm nhấn thị giác (visual hierarchy) và thiếu cảm xúc của một app học ngoại ngữ.
2. **Thanh điều hướng (Navigation) quá nhiều mục ngang hàng**:
   - Có tới 9–10 tab chức năng (Tổng quan, Tạo bài, Luyện nghe, Luyện nói, TOEIC, Từ vựng, Ôn tập, Dịch & Viết, Tiến độ, Cài đặt) khiến người mới vào dễ bị ngợp, không biết nên học theo thứ tự nào.
3. **Thiếu hình ảnh / minh họa (Visual Richness)**:
   - Ngoại trừ bài YouTube/Facebook có thumbnail và trang Từ vựng mới thêm SVG, các màn hình khác (Tổng quan, TOEIC, Dịch, Viết, Luyện nói, Bài audio upload) chủ yếu là chữ + icon `lucide-react` nhỏ, nhìn hơi khô và đại trà.
4. **Mật độ thông tin chưa phân tầng tốt**:
   - Trang Tổng quan nhồi nhiều khối (Hero + KPI + Bài gần đây + Lối tắt) nhưng lại chưa dẫn dắt rõ **"Lộ trình học hôm nay gồm 3 bước: 1. Nghe → 2. Học từ → 3. Ôn tập"**.
5. **Trải nghiệm Mobile còn nhiều thao tác cuộn**:
   - Một số màn hình (như Listening Workspace hoặc TOEIC) có nhiều nút chức năng xếp dày trên màn hình nhỏ.

---

## 4. Gợi Ý Hướng Redesign (Cho Designer / AI Review)

- **Gom nhóm điều hướng gọn lại còn 4–5 trụ cột chính**: *Hôm nay (Home)* · *Học qua Video (Listening)* · *Từ vựng & Sổ tay* · *Luyện kỹ năng (Nói / Viết / Dịch / TOEIC)* · *Hồ sơ*.
- **Thiết kế theo phong cách Editorial / Learning Studio**: Tăng khoảng thở (whitespace), dùng hình minh họa SVG đồng bộ cho từng kỹ năng/chủ đề/bìa bài học, giảm bớt viền card cứng và ô thống kê kiểu dashboard.
- **Biến Trang chủ thành "Lộ trình hôm nay"**: Hiển thị 1 thẻ lớn *"Tiếp tục ngay"* + 3 nhiệm vụ ngắn trong ngày thay vì rải nhiều số liệu.
