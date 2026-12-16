import type {
  TopicIllustrationId,
  TrackIllustrationId,
} from "@/components/vocab-illustrations";
import { BASIC_VOCAB_TOPICS_PART1 } from "./vocab-basic-topics-part1";
import { BASIC_VOCAB_TOPICS_PART2 } from "./vocab-basic-topics-part2";
import { TOEIC_VOCAB_TOPICS } from "./vocab-toeic-topics";
import { IELTS_VOCAB_TOPICS } from "./vocab-ielts-topics";
import { COMMON_VOCAB_TOPICS } from "./vocab-common-topics";
import { COMM_VOCAB_TOPICS_PART1 } from "./vocab-comm-topics-part1";
import { COMM_VOCAB_TOPICS_PART2 } from "./vocab-comm-topics-part2";

export interface CuratedVocabWord {
  term: string;
  ipa: string;
  pos: string;
  cefr: "A1" | "A2" | "B1" | "B2" | "C1";
  meaningVi: string;
  exampleEn: string;
  exampleVi: string;
}

export interface VocabTopic {
  id: string;
  titleVi: string;
  titleEn: string;
  subtitleVi: string;
  subtitleEn: string;
  illustration: TopicIllustrationId;
  words: CuratedVocabWord[];
}

export interface VocabTrack {
  id: TrackIllustrationId;
  badge: string;
  titleVi: string;
  titleEn: string;
  descriptionVi: string;
  descriptionEn: string;
  accentColor: string;
  softBg: string;
  topics: VocabTopic[];
}

export const VOCAB_TRACKS: VocabTrack[] = [
  {
    id: "basic",
    badge: "A1–A2 Nền tảng",
    titleVi: "Từ vựng Căn bản",
    titleEn: "Basic English (A1–A2)",
    descriptionVi:
      "300 từ tiếng Anh hay gặp nhất cho người mới bắt đầu (Oxford 3000 A1 & NGSL Top 500) qua 10 chủ đề đời sống quen thuộc.",
    descriptionEn:
      "300 highest-frequency beginner words (Oxford 3000 A1 & NGSL Top 500) across 10 everyday topics.",
    accentColor: "#0EA5E9",
    softBg: "rgba(14, 165, 233, 0.14)",
    topics: [...BASIC_VOCAB_TOPICS_PART1, ...BASIC_VOCAB_TOPICS_PART2],
  },
  {
    id: "toeic",
    badge: "TSL & Barron's 600",
    titleVi: "TOEIC Thiết yếu",
    titleEn: "Essential TOEIC",
    descriptionVi:
      "200 từ vựng cốt lõi chuẩn TOEIC Service List (TSL) & Barron's 600 qua 8 chủ đề kinh doanh, tài chính, nhân sự và vận hành.",
    descriptionEn:
      "200 high-frequency TOEIC Service List (TSL) & Barron's words across 8 business, finance, HR, and operations domains.",
    accentColor: "#4E7E6A",
    softBg: "rgba(107, 157, 137, 0.12)",
    topics: TOEIC_VOCAB_TOPICS,
  },
  {
    id: "ielts",
    badge: "AWL & Band 6.5–8.5",
    titleVi: "IELTS Học thuật",
    titleEn: "IELTS Academic",
    descriptionVi:
      "200 từ vựng học thuật chuẩn Academic Word List (AWL — Averil Coxhead) & Cambridge IELTS cho Reading và Writing Band 6.5–8.5.",
    descriptionEn:
      "200 core Academic Word List (AWL) & Cambridge IELTS words tailored for Band 6.5–8.5 Reading and Writing.",
    accentColor: "#6D67B0",
    softBg: "rgba(166, 161, 217, 0.16)",
    topics: IELTS_VOCAB_TOPICS,
  },
  {
    id: "common",
    badge: "Oxford 3000 · NGSL",
    titleVi: "Thông dụng hằng ngày",
    titleEn: "Everyday Essentials",
    descriptionVi:
      "160 từ vựng thông dụng chuẩn Oxford 3000 & NGSL (A1–B2) dùng mỗi ngày trong giao tiếp, đọc hiểu, xem phim và nghe podcast.",
    descriptionEn:
      "160 high-frequency Oxford 3000 & NGSL words (A1–B2) for everyday conversation, movies, podcasts, and reading.",
    accentColor: "#C8922E",
    softBg: "rgba(245, 217, 155, 0.24)",
    topics: COMMON_VOCAB_TOPICS,
  },
  {
    id: "communication",
    badge: "300 Cụm Thực Chiến",
    titleVi: "Giao tiếp thực tế",
    titleEn: "Real-life Communication",
    descriptionVi:
      "300 cụm từ, thành ngữ và cách diễn đạt tự nhiên như người bản xứ qua 10 tình huống đời sống, công sở, du lịch và phỏng vấn.",
    descriptionEn:
      "300 natural expressions, phrasal verbs, and idioms across 10 real-life situations from cafés to interviews.",
    accentColor: "#E07A5F",
    softBg: "rgba(224, 122, 95, 0.14)",
    topics: [...COMM_VOCAB_TOPICS_PART1, ...COMM_VOCAB_TOPICS_PART2],
  },
];
