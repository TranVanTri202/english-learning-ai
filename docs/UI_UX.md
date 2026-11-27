# UI/UX Design System — Luma AI

Reference prototype: [`luma_ai_english_learning_platform.tsx`](../luma_ai_english_learning_platform.tsx)

## 1. Visual Direction
- **Style**: Clean, calm, minimalist SaaS learning workspace ("Luma AI").
- **Color Tokens**:
  - Light Canvas: `#F8F9F5`, Surface: `#FFFFFF`, Elevated: `#F2F5F0`
  - Primary Brand (Sage/Mint): `#6B9D89` (Action: `#4E7E6A`, Soft: `#E8F2EC`, Text: `#396654`)
  - Secondary Accent (Lavender): `#A6A1D9` (Action: `#6A63B5`, Soft: `#F0EEF9`)
  - Warm Accent (Streak/Amber): `#F5D99B` (Soft: `#FDF6E5`, Text: `#7D5B14`)
  - Dark Mode: Canvas `#19221E`, Surface `#232F29`, Elevated `#2B3932`
- **Typography**: `Plus Jakarta Sans` + `Be Vietnam Pro` (for crisp Vietnamese diacritics).
- **Default Language**: Vietnamese (`vi`) with instant toggle to English (`en`).

## 2. Navigation & Layout
- **Sidebar**: Collapsible desktop sidebar + mobile drawer & bottom bar (`Overview`, `My Lessons`, `Listening`, `Translation`, `Writing`, `My Vocabulary`, `Daily Review`, `My Progress`, `Settings`, plus `Create Lesson` CTA).
- **Top Bar**: Breadcrumb, Study Streak pill, Daily Goal pill, VI/EN switcher, Light/Dark toggle, Notifications.
- **Desktop Listening Workspace**: 3-panel layout (Left: transcript & sentence list; Center: audio/video player & exercise; Right: contextual vocabulary lookup).
