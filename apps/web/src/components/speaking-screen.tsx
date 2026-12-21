"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Bookmark,
  Briefcase,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Eye,
  Flag,
  Heart,
  History,
  Home,
  Languages,
  LayoutGrid,
  Loader2,
  MessageSquare,
  Mic,
  MicOff,
  Plane,
  Play,
  Plus,
  RotateCcw,
  Search,
  Send,
  Sparkles,
  Star,
  Target,
  Trash2,
  Trophy,
  Volume2,
  X,
  Zap,
} from "lucide-react";
import type {
  CefrLevel,
  SpeakingChatMessageDto,
  SpeakingSessionDto,
} from "@english-learning/contracts";
import { apiClient } from "@/lib/api";
import { playSuccessSound } from "@/lib/sound-effects";
import { speakText, stopSpeech, type NeuralVoice } from "@/lib/speech";
import { useGamificationStore } from "@/stores/gamification-store";
import { useUiStore } from "@/stores/ui-store";
import { VOICE_OPTIONS, useVoiceStore } from "@/stores/voice-store";
import { ClayIcon, type ClayIconName } from "@/components/luma-clay-icons";
import { ThemeMascotImage } from "@/components/luma-mascot";
import { ConfirmDialog } from "@/components/confirm-dialog";

interface SpeakingScreenProps {
  t: (en: string, vi: string) => string;
  defaultLevel?: CefrLevel;
  onToast?: (msg: string) => void;
  onFocusModeChange?: (focused: boolean) => void;
}

type ScenarioCategory = "daily" | "work" | "travel";
type HubFilterTab = "all" | "recommended" | "in_progress" | "completed" | "favorites";

const FAVORITES_STORAGE_KEY = "luma_speaking_favorites_v1";

const SCENARIO_DURATION_MAP: Record<string, string> = {
  "coffee-shop": "5–7 phút",
  shopping: "6–8 phút",
  pharmacy: "7–10 phút",
  restaurant: "5–7 phút",
  "project-meeting": "7–10 phút",
  "job-interview": "8–12 phút",
  "colleague-chat": "6–8 phút",
  "status-report": "7–10 phút",
  airport: "6–8 phút",
  hotel: "5–7 phút",
  directions: "5–8 phút",
  tickets: "6–9 phút",
};

const QUICK_TOPIC_CHIPS: Array<{
  labelVi: string;
  labelEn: string;
  promptVi: string;
  promptEn: string;
  emoji: string;
}> = [
  {
    labelVi: "Gọi món ở nhà hàng",
    labelEn: "Order at a restaurant",
    promptVi: "Đặt bàn và gọi món tại nhà hàng Âu cùng bạn bè",
    promptEn: "Reserve a table and order dinner at a restaurant with friends",
    emoji: "🍽️",
  },
  {
    labelVi: "Phỏng vấn xin việc",
    labelEn: "Job interview",
    promptVi: "Phỏng vấn xin việc vị trí Developer bằng tiếng Anh",
    promptEn: "Job interview for a software developer role in English",
    emoji: "💼",
  },
  {
    labelVi: "Check-in sân bay",
    labelEn: "Airport check-in",
    promptVi: "Làm thủ tục check-in sân bay và gửi hành lý ký gửi",
    promptEn: "Airport check-in and luggage drop-off for an international flight",
    emoji: "✈️",
  },
  {
    labelVi: "Trao đổi với đồng nghiệp",
    labelEn: "Chat with a colleague",
    promptVi: "Trao đổi với đồng nghiệp nước ngoài về tiến độ dự án tuần này",
    promptEn: "Discuss this week's project timeline with an international colleague",
    emoji: "🤝",
  },
];

interface ScenarioVocab {
  term: string;
  ipa: string;
  vi: string;
}

interface RoleplayScenario {
  id: string;
  category: ScenarioCategory;
  titleVi: string;
  titleEn: string;
  descVi: string;
  descEn: string;
  personaName: string;
  personaRole: string;
  aiRole: string;
  level: CefrLevel;
  accentBg: string;
  accentColor: string;
  emoji: string;
  image?: string;
  openingEn: string;
  openingVi: string;
  goalsVi: string[];
  goalsEn: string[];
  starterReplies: string[];
  usefulVocab: ScenarioVocab[];
}

interface ChatBubble {
  id: string;
  role: "user" | "assistant";
  content: string;
  replyVi?: string;
  naturalAlternative?: string | null;
  feedbackVi?: string;
  timestamp: string;
}

interface SpeechRecognitionEventLike {
  results: {
    [index: number]: {
      [index: number]: { transcript: string };
    };
  };
}

interface SpeechRecognitionErrorEventLike {
  error?: string;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((e: SpeechRecognitionEventLike) => void) | null;
  onerror: ((e: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
}

const SCENARIOS: RoleplayScenario[] = [
  // Đời sống hằng ngày
  {
    id: "coffee-shop",
    category: "daily",
    titleVi: "Gọi đồ uống ở quán cà phê",
    titleEn: "Ordering at a Coffee Shop",
    descVi: "Đặt đồ uống, hỏi size, thêm topping và thanh toán tự nhiên.",
    descEn: "Order drinks, ask about size, toppings, and pay naturally.",
    personaName: "Emma",
    personaRole: "Barista at Luma Coffee",
    aiRole: "Friendly barista named Emma at Luma Coffee",
    level: "A2",
    accentBg: "rgba(20, 184, 166, 0.14)",
    accentColor: "#0F766E",
    emoji: "☕",
    image: "/illustrations/speaking-coffee.jpg",
    openingEn: "Hi there! Welcome to Luma Coffee. What can I get started for you today?",
    openingVi: "Xin chào! Chào mừng đến Luma Coffee. Hôm nay bạn muốn gọi đồ uống gì ạ?",
    goalsVi: ["Gọi đồ uống và tùy chỉnh theo sở thích", "Hỏi về menu, kích thước và giá", "Xác nhận và thanh toán"],
    goalsEn: ["Order and customize your drink", "Ask about menu, size, and price", "Confirm and pay"],
    starterReplies: ["Hi! Can I have an iced latte, please?", "What's your most popular drink here?"],
    usefulVocab: [
      { term: "latte", ipa: "/ˈlæt.eɪ/", vi: "cà phê latte" },
      { term: "for here or to go", ipa: "/fɔːr hɪr/", vi: "uống tại quán / mang đi" },
      { term: "less ice", ipa: "/les aɪs/", vi: "ít đá" },
      { term: "receipt", ipa: "/rɪˈsiːt/", vi: "hóa đơn" },
    ],
  },
  {
    id: "shopping",
    category: "daily",
    titleVi: "Mua sắm ở cửa hàng",
    titleEn: "Shopping at a Store",
    descVi: "Hỏi size, thử đồ, hỏi giá và thanh toán tại cửa hàng.",
    descEn: "Ask for sizes, try things on, and check out at a store.",
    personaName: "Alex",
    personaRole: "Store Assistant",
    aiRole: "Helpful retail store assistant named Alex",
    level: "A2",
    accentBg: "rgba(245, 158, 11, 0.14)",
    accentColor: "#D97706",
    emoji: "🛍️",
    image: "/illustrations/speaking-shopping.jpg",
    openingEn: "Hello! Let me know if you need help finding a size or anything else today.",
    openingVi: "Xin chào! Hãy báo mình nếu bạn cần tìm size hay hỗ trợ gì nhé.",
    goalsVi: ["Hỏi sản phẩm và kích cỡ phù hợp", "Hỏi giá hoặc chương trình giảm giá", "Quyết định mua và thanh toán"],
    goalsEn: ["Ask for items and sizes", "Ask about price or discounts", "Complete checkout"],
    starterReplies: ["Do you have this jacket in medium?", "Where is the fitting room?"],
    usefulVocab: [
      { term: "fitting room", ipa: "/ˈfɪt.ɪŋ ruːm/", vi: "phòng thử đồ" },
      { term: "on sale", ipa: "/ɑːn seɪl/", vi: "đang giảm giá" },
      { term: "medium", ipa: "/ˈmiː.di.əm/", vi: "cỡ vừa (M)" },
      { term: "exchange", ipa: "/ɪksˈtʃeɪndʒ/", vi: "đổi trả" },
    ],
  },
  {
    id: "pharmacy",
    category: "daily",
    titleVi: "Khám bệnh và mua thuốc",
    titleEn: "Doctor & Pharmacy Visit",
    descVi: "Mô tả triệu chứng nhẹ và hỏi hướng dẫn uống thuốc.",
    descEn: "Describe mild symptoms and ask for medicine instructions.",
    personaName: "Dr. Liam",
    personaRole: "Clinic Pharmacist",
    aiRole: "Caring pharmacist named Dr. Liam",
    level: "B1",
    accentBg: "rgba(56, 189, 248, 0.14)",
    accentColor: "#0284C7",
    emoji: "🩺",
    image: "/illustrations/speaking-pharmacy.jpg",
    openingEn: "Hello, how are you feeling today? What symptoms have you been having?",
    openingVi: "Xin chào, hôm nay bạn thấy trong người thế nào? Bạn có triệu chứng gì?",
    goalsVi: ["Mô tả rõ triệu chứng đang gặp", "Hỏi liều lượng và cách dùng thuốc", "Hỏi lưu ý hoặc tác dụng phụ"],
    goalsEn: ["Describe your symptoms clearly", "Ask about dosage and usage", "Check for side effects"],
    starterReplies: ["I've had a sore throat since yesterday.", "Could you recommend something for a mild headache?"],
    usefulVocab: [
      { term: "sore throat", ipa: "/sɔːr θroʊt/", vi: "đau họng" },
      { term: "dosage", ipa: "/ˈdoʊ.sɪdʒ/", vi: "liều lượng" },
      { term: "prescription", ipa: "/prɪˈskrɪp.ʃən/", vi: "đơn thuốc" },
      { term: "side effect", ipa: "/saɪd ɪˈfekt/", vi: "tác dụng phụ" },
    ],
  },
  {
    id: "restaurant",
    category: "daily",
    titleVi: "Đặt bàn & gọi món nhà hàng",
    titleEn: "Restaurant Reservation & Order",
    descVi: "Đặt bàn, hỏi món đặc sản và thanh toán tại nhà hàng.",
    descEn: "Book a table, ask for specials, and order dinner.",
    personaName: "Sofia",
    personaRole: "Restaurant Server",
    aiRole: "Warm restaurant server named Sofia",
    level: "A2",
    accentBg: "rgba(244, 63, 94, 0.12)",
    accentColor: "#E11D48",
    emoji: "🍽️",
    image: "/illustrations/speaking-restaurant.jpg",
    openingEn: "Good evening! Welcome to Bistro Luma. Do you have a reservation with us?",
    openingVi: "Chào buổi tối! Chào mừng đến Bistro Luma. Bạn đã đặt bàn trước chưa ạ?",
    goalsVi: ["Yêu cầu bàn và chỗ ngồi", "Hỏi món đặc sản và gọi món", "Xin hóa đơn thanh toán"],
    goalsEn: ["Request a table", "Ask for specials and order", "Ask for the check"],
    starterReplies: ["Hi, a table for two please.", "What do you recommend from the menu?"],
    usefulVocab: [
      { term: "reservation", ipa: "/ˌrez.ɚˈveɪ.ʃən/", vi: "đặt bàn trước" },
      { term: "specialty", ipa: "/ˈspeʃ.əl.ti/", vi: "món đặc sản" },
      { term: "appetizer", ipa: "/ˈæp.ə.taɪ.zɚ/", vi: "món khai vị" },
      { term: "split the bill", ipa: "/splɪt ðə bɪl/", vi: "chia tiền hóa đơn" },
    ],
  },

  // Công việc
  {
    id: "project-meeting",
    category: "work",
    titleVi: "Họp dự án / Văn phòng",
    titleEn: "Project Standup Meeting",
    descVi: "Cập nhật tiến độ, nêu vướng mắc và thống nhất bước tiếp theo.",
    descEn: "Share progress, raise blockers, and align on next steps.",
    personaName: "Daniel",
    personaRole: "Product Manager",
    aiRole: "Supportive product manager named Daniel leading a standup",
    level: "B1",
    accentBg: "rgba(99, 102, 241, 0.14)",
    accentColor: "#4F46E5",
    emoji: "💼",
    image: "/illustrations/speaking-meeting.jpg",
    openingEn: "Morning everyone! Ready for our quick sync? How's your task coming along this week?",
    openingVi: "Chào buổi sáng! Sẵn sàng họp nhanh chưa? Công việc tuần này của bạn tiến triển sao rồi?",
    goalsVi: ["Tóm tắt việc đã làm xong", "Nêu vấn đề cần hỗ trợ (nếu có)", "Chốt kế hoạch tiếp theo"],
    goalsEn: ["Summarize completed work", "Mention any blockers", "Confirm next milestones"],
    starterReplies: ["I finished the login page yesterday and I'm testing it now.", "I need a quick review before deploying."],
    usefulVocab: [
      { term: "on track", ipa: "/ɑːn træk/", vi: "đúng tiến độ" },
      { term: "blocker", ipa: "/ˈblɑː.kɚ/", vi: "vướng mắc" },
      { term: "follow up", ipa: "/ˈfɑː.loʊ ʌp/", vi: "theo dõi tiếp" },
      { term: "wrap up", ipa: "/ræp ʌp/", vi: "tổng kết buổi họp" },
    ],
  },
  {
    id: "job-interview",
    category: "work",
    titleVi: "Phỏng vấn xin việc",
    titleEn: "Job Interview",
    descVi: "Giới thiệu bản thân, nói về kinh nghiệm và điểm mạnh.",
    descEn: "Introduce yourself, share experience, and highlight strengths.",
    personaName: "Hannah",
    personaRole: "HR Lead",
    aiRole: "Warm, professional HR interviewer named Hannah",
    level: "B1",
    accentBg: "rgba(20, 184, 166, 0.14)",
    accentColor: "#0F766E",
    emoji: "🎯",
    image: "/illustrations/speaking-interview.jpg",
    openingEn: "Thanks for coming in today! To start off, could you tell me a little bit about yourself?",
    openingVi: "Cảm ơn bạn đã tham gia hôm nay! Để bắt đầu, bạn có thể giới thiệu ngắn về bản thân không?",
    goalsVi: ["Giới thiệu bản thân & kinh nghiệm", "Nêu điểm mạnh phù hợp vị trí", "Đặt 1 câu hỏi ngược lại cho HR"],
    goalsEn: ["Introduce your background", "Share key strengths", "Ask a thoughtful question"],
    starterReplies: ["Thank you for having me. I'm a software developer with 2 years of experience.", "I really enjoy solving user problems."],
    usefulVocab: [
      { term: "background", ipa: "/ˈbæk.ɡraʊnd/", vi: "nền tảng kinh nghiệm" },
      { term: "strength", ipa: "/streŋθ/", vi: "điểm mạnh" },
      { term: "collaborate", ipa: "/kəˈlæb.ə.reɪt/", vi: "phối hợp làm việc" },
      { term: "role", ipa: "/roʊl/", vi: "vai trò / vị trí" },
    ],
  },
  {
    id: "colleague-chat",
    category: "work",
    titleVi: "Trao đổi với đồng nghiệp",
    titleEn: "Discussing with a Colleague",
    descVi: "Góp ý lịch sự, thống nhất giải pháp và phối hợp công việc.",
    descEn: "Give polite feedback and align on a solution with a teammate.",
    personaName: "Lucas",
    personaRole: "Senior Teammate",
    aiRole: "Friendly senior colleague named Lucas",
    level: "B2",
    accentBg: "rgba(139, 92, 246, 0.14)",
    accentColor: "#7C3AED",
    emoji: "💻",
    image: "/illustrations/speaking-colleague.jpg",
    openingEn: "Hey! Got a quick minute? I wanted to get your thoughts on the new design draft.",
    openingVi: "Ê bạn! Có rảnh một phút không? Mình muốn hỏi ý kiến bạn về bản thiết kế mới.",
    goalsVi: ["Đưa nhận xét tích cực trước", "Đề xuất cải thiện lịch sự", "Thống nhất phương án cuối"],
    goalsEn: ["Share positive feedback", "Suggest improvements politely", "Agree on final direction"],
    starterReplies: ["Sure! Overall it looks super clean, though maybe we can simplify the header.", "Happy to take a look right now."],
    usefulVocab: [
      { term: "make sense", ipa: "/meɪk sens/", vi: "hợp lý" },
      { term: "on the same page", ipa: "/seɪm peɪdʒ/", vi: "thống nhất ý kiến" },
      { term: "feedback", ipa: "/ˈfiːd.bæk/", vi: "phản hồi, góp ý" },
      { term: "touch base", ipa: "/tʌtʃ beɪs/", vi: "trao đổi nhanh" },
    ],
  },
  {
    id: "status-report",
    category: "work",
    titleVi: "Báo cáo tiến độ công việc",
    titleEn: "Weekly Status Report",
    descVi: "Trình bày kết quả tuần, số liệu chính và kế hoạch tuần tới.",
    descEn: "Present weekly results, key metrics, and next week's plan.",
    personaName: "Claire",
    personaRole: "Engineering Lead",
    aiRole: "Encouraging engineering lead named Claire",
    level: "B2",
    accentBg: "rgba(14, 165, 233, 0.14)",
    accentColor: "#0369A1",
    emoji: "📊",
    image: "/illustrations/speaking-report.jpg",
    openingEn: "Hi! Before we close out the week, could you walk me through your main highlights?",
    openingVi: "Chào bạn! Trước khi kết thúc tuần, bạn điểm qua vài kết quả chính giúp mình nhé?",
    goalsVi: ["Nêu thành quả nổi bật trong tuần", "Chia sẻ rủi ro hoặc điểm cần lưu ý", "Đề xuất ưu tiên tuần tới"],
    goalsEn: ["Highlight weekly achievements", "Flag risks early", "Propose next week's priority"],
    starterReplies: ["This week we shipped the new vocabulary feature ahead of schedule.", "Next week I'll focus on performance tuning."],
    usefulVocab: [
      { term: "milestone", ipa: "/ˈmaɪl.stoʊn/", vi: "cột mốc quan trọng" },
      { term: "ahead of schedule", ipa: "/əˈhed/", vi: "vượt tiến độ" },
      { term: "priority", ipa: "/praɪˈɔːr.ə.ti/", vi: "ưu tiên hàng đầu" },
      { term: "deliverable", ipa: "/dɪˈlɪv.ɚ.ə.bəl/", vi: "sản phẩm bàn giao" },
    ],
  },

  // Du lịch & Khám phá
  {
    id: "airport",
    category: "travel",
    titleVi: "Check-in sân bay",
    titleEn: "Airport Check-in",
    descVi: "Làm thủ tục bay, gửi hành lý và chọn chỗ ngồi.",
    descEn: "Check in luggage, choose seats, and confirm your gate.",
    personaName: "Maya",
    personaRole: "Airline Agent",
    aiRole: "Helpful airline check-in agent named Maya",
    level: "A2",
    accentBg: "rgba(14, 165, 233, 0.14)",
    accentColor: "#0284C7",
    emoji: "✈️",
    image: "/illustrations/speaking-airport.jpg",
    openingEn: "Good morning! May I see your passport and booking confirmation, please?",
    openingVi: "Chào buổi sáng! Cho mình xem hộ chiếu và mã đặt vé của bạn nhé?",
    goalsVi: ["Xuất trình hộ chiếu & hành lý", "Yêu cầu chỗ ngồi mong muốn", "Hỏi cổng và giờ lên máy bay"],
    goalsEn: ["Present passport & luggage", "Request preferred seat", "Confirm boarding gate & time"],
    starterReplies: ["Here is my passport. Could I have a window seat, please?", "I have one suitcase to check in."],
    usefulVocab: [
      { term: "boarding pass", ipa: "/ˈbɔːr.dɪŋ pæs/", vi: "thẻ lên máy bay" },
      { term: "window seat", ipa: "/ˈwɪn.doʊ siːt/", vi: "ghế cửa sổ" },
      { term: "carry-on", ipa: "/ˈker.i.ɑːn/", vi: "hành lý xách tay" },
      { term: "departure gate", ipa: "/dɪˈpɑːr.tʃɚ ɡeɪt/", vi: "cổng khởi hành" },
    ],
  },
  {
    id: "hotel",
    category: "travel",
    titleVi: "Nhận phòng khách sạn",
    titleEn: "Hotel Check-in",
    descVi: "Nhận phòng, hỏi giờ ăn sáng, Wi-Fi và tiện ích khách sạn.",
    descEn: "Check in, ask about breakfast hours, Wi-Fi, and amenities.",
    personaName: "Chloe",
    personaRole: "Hotel Receptionist",
    aiRole: "Polite hotel receptionist named Chloe",
    level: "A2",
    accentBg: "rgba(245, 158, 11, 0.14)",
    accentColor: "#B45309",
    emoji: "🏨",
    image: "/illustrations/speaking-hotel.jpg",
    openingEn: "Welcome to Horizon Hotel! Are you checking in with us today?",
    openingVi: "Chào mừng đến Horizon Hotel! Hôm nay bạn làm thủ tục nhận phòng phải không ạ?",
    goalsVi: ["Xác nhận tên đặt phòng", "Hỏi giờ ăn sáng & mật khẩu Wi-Fi", "Hỏi giờ trả phòng (check-out)"],
    goalsEn: ["Confirm reservation name", "Ask breakfast & Wi-Fi details", "Confirm check-out time"],
    starterReplies: ["Yes, I have a reservation under my name.", "What time is breakfast served?"],
    usefulVocab: [
      { term: "check in", ipa: "/tʃek ɪn/", vi: "nhận phòng" },
      { term: "key card", ipa: "/kiː kɑːrd/", vi: "thẻ từ mở phòng" },
      { term: "breakfast buffet", ipa: "/bəˈfeɪ/", vi: "buffet sáng" },
      { term: "late check-out", ipa: "/leɪt/", vi: "trả phòng muộn" },
    ],
  },
  {
    id: "directions",
    category: "travel",
    titleVi: "Hỏi đường và di chuyển",
    titleEn: "Asking for Directions",
    descVi: "Hỏi đường đi bộ, trạm tàu điện và thời gian di chuyển.",
    descEn: "Ask for walking directions, subway stops, and travel time.",
    personaName: "Ben",
    personaRole: "Friendly Local",
    aiRole: "Friendly local resident named Ben",
    level: "A2",
    accentBg: "rgba(16, 185, 129, 0.14)",
    accentColor: "#059669",
    emoji: "🗺️",
    image: "/illustrations/speaking-directions.jpg",
    openingEn: "Hey there! You look a little lost — can I help you find somewhere?",
    openingVi: "Chào bạn! Trông bạn có vẻ đang tìm đường — mình giúp gì được không?",
    goalsVi: ["Hỏi đường đến địa điểm cụ thể", "Xác nhận khoảng cách đi bộ / tàu", "Cảm ơn lịch sự"],
    goalsEn: ["Ask how to get to a place", "Confirm walking time or transit", "Thank them politely"],
    starterReplies: ["Excuse me, how do I get to the central station?", "Is it within walking distance from here?"],
    usefulVocab: [
      { term: "landmark", ipa: "/ˈlænd.mɑːrk/", vi: "điểm mốc dễ nhận biết" },
      { term: "within walking distance", ipa: "/ˈwɔː.kɪŋ/", vi: "trong tầm đi bộ" },
      { term: "turn left", ipa: "/tɜːrn left/", vi: "rẽ trái" },
      { term: "subway station", ipa: "/ˈsʌb.weɪ/", vi: "ga tàu điện ngầm" },
    ],
  },
  {
    id: "tickets",
    category: "travel",
    titleVi: "Mua vé tham quan",
    titleEn: "Buying Sightseeing Tickets",
    descVi: "Hỏi giá vé, giờ mở cửa và hướng dẫn âm thanh bảo tàng.",
    descEn: "Ask ticket prices, opening hours, and audio guides.",
    personaName: "Noah",
    personaRole: "Museum Ticket Staff",
    aiRole: "Helpful museum ticket booth staff named Noah",
    level: "B1",
    accentBg: "rgba(168, 85, 247, 0.14)",
    accentColor: "#7E22CE",
    emoji: "🎟️",
    image: "/illustrations/speaking-tickets.jpg",
    openingEn: "Hello! Welcome to the City Art Museum. How many tickets would you like today?",
    openingVi: "Xin chào! Chào mừng đến Bảo tàng Nghệ thuật. Hôm nay bạn muốn mua mấy vé ạ?",
    goalsVi: ["Hỏi giá vé & ưu đãi", "Hỏi về thiết bị thuyết minh", "Thanh toán và hỏi lối vào"],
    goalsEn: ["Ask ticket price & discounts", "Ask about audio guide", "Pay and ask for entrance"],
    starterReplies: ["Two adult tickets, please. Do you have an audio guide?", "What time does the museum close today?"],
    usefulVocab: [
      { term: "admission", ipa: "/ədˈmɪʃ.ən/", vi: "vé vào cổng" },
      { term: "audio guide", ipa: "/ˈɔː.di.oʊ ɡaɪd/", vi: "máy thuyết minh tự động" },
      { term: "exhibition", ipa: "/ˌek.səˈbɪʃ.ən/", vi: "triển lãm" },
      { term: "closing time", ipa: "/ˈkloʊ.zɪŋ taɪm/", vi: "giờ đóng cửa" },
    ],
  },
];

const SCENARIO_VOICES: Record<string, { voice: NeuralVoice; pitch: string; label: string }> = {
  "coffee-shop": { voice: "en-US-EmmaMultilingualNeural", pitch: "+2Hz", label: "Emma · US" },
  shopping: { voice: "en-US-AndrewMultilingualNeural", pitch: "+1Hz", label: "Andrew · US" },
  pharmacy: { voice: "en-GB-RyanNeural", pitch: "-1Hz", label: "Ryan · UK" },
  restaurant: { voice: "en-US-AvaMultilingualNeural", pitch: "+1Hz", label: "Ava · US" },
  "project-meeting": { voice: "en-US-BrianMultilingualNeural", pitch: "+0Hz", label: "Brian · US" },
  "job-interview": { voice: "en-US-AvaMultilingualNeural", pitch: "+0Hz", label: "Ava · US" },
  "colleague-chat": { voice: "en-US-AndrewMultilingualNeural", pitch: "+0Hz", label: "Andrew · US" },
  "status-report": { voice: "en-GB-SoniaNeural", pitch: "+0Hz", label: "Sonia · UK" },
  airport: { voice: "en-US-EmmaMultilingualNeural", pitch: "+1Hz", label: "Emma · US" },
  hotel: { voice: "en-GB-LibbyNeural", pitch: "+1Hz", label: "Libby · UK" },
  directions: { voice: "en-AU-WilliamNeural", pitch: "+1Hz", label: "William · AU" },
  tickets: { voice: "en-US-BrianMultilingualNeural", pitch: "+1Hz", label: "Brian · US" },
};

function nowTimeStr(): string {
  const d = new Date();
  return `${d.getHours().toString().padStart(2, "0")}:${d.getMinutes().toString().padStart(2, "0")}`;
}

function formatSessionDate(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleDateString("vi-VN", {
      day: "2-digit",
      month: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

function pickCustomScenarioImage(session: SpeakingSessionDto): string {
  const haystack = `${session.scenarioTitleEn} ${session.scenarioTitleVi} ${session.aiRole} ${session.personaRole} ${session.scenarioMeta?.descEn ?? ""} ${session.scenarioMeta?.descVi ?? ""}`.toLowerCase();

  if (/(coffee|caf[eé]|barista|cà phê|trà sữa|boba|drink|tea shop)/i.test(haystack)) {
    return "/illustrations/speaking-coffee.jpg";
  }
  if (/(rent|apartment|house|landlord|roommate|flat|estate|thuê nhà|phòng trọ|chung cư|nhà trọ|bất động sản)/i.test(haystack)) {
    return "/illustrations/speaking-housing.jpg";
  }
  if (/(doctor|hospital|clinic|dentist|sick|fever|pain|checkup|health|bác sĩ|bệnh viện|phòng khám|khám bệnh|ốm|đau)/i.test(haystack)) {
    return "/illustrations/speaking-doctor.jpg";
  }
  if (/(pharmac|medicine|drugstore|pill|hiệu thuốc|nhà thuốc|mua thuốc)/i.test(haystack)) {
    return "/illustrations/speaking-pharmacy.jpg";
  }
  if (/(restaurant|dinner|lunch|breakfast|waiter|menu|food|eat|table|nhà hàng|quán ăn|đặt bàn|đặt món|ăn tối)/i.test(haystack)) {
    return "/illustrations/speaking-restaurant.jpg";
  }
  if (/(interview|recruit|resume|cv|hiring|job offer|salary|phỏng vấn|xin việc|tuyển dụng|lương)/i.test(haystack)) {
    return "/illustrations/speaking-interview.jpg";
  }
  if (/(meeting|standup|client|project|deadline|negotiate|họp|dự án|khách hàng|đàm phán|bàn công việc)/i.test(haystack)) {
    return "/illustrations/speaking-meeting.jpg";
  }
  if (/(present|report|pitch|slide|báo cáo|thuyết trình|trình bày)/i.test(haystack)) {
    return "/illustrations/speaking-report.jpg";
  }
  if (/(colleague|coworker|office|boss|manager|đồng nghiệp|văn phòng|sếp|công ty)/i.test(haystack)) {
    return "/illustrations/speaking-colleague.jpg";
  }
  if (/(airport|flight|plane|boarding|customs|immigration|passport|luggage|sân bay|máy bay|chuyến bay|hải quan|hành lý)/i.test(haystack)) {
    return "/illustrations/speaking-airport.jpg";
  }
  if (/(hotel|resort|hostel|check-in|room service|khách sạn|đặt phòng|nhận phòng)/i.test(haystack)) {
    return "/illustrations/speaking-hotel.jpg";
  }
  if (/(direction|street|map|lost|taxi|uber|bus|subway|hỏi đường|lạc đường|chỉ đường|xe buýt)/i.test(haystack)) {
    return "/illustrations/speaking-directions.jpg";
  }
  if (/(ticket|train|concert|cinema|movie|museum|vé|rạp phim|tàu hỏa|xem phim)/i.test(haystack)) {
    return "/illustrations/speaking-tickets.jpg";
  }
  if (/(shop|store|mall|cloth|shirt|shoes|buy|price|discount|return|refund|mua sắm|quần áo|cửa hàng|trả giá|đổi trả|giày)/i.test(haystack)) {
    return "/illustrations/speaking-shopping.jpg";
  }
  if (/(school|university|college|study|class|teacher|professor|exam|ielts|toeic|library|trường|đại học|học tập|giáo viên|thư viện|du học)/i.test(haystack)) {
    return "/illustrations/speaking-study.jpg";
  }
  if (/(friend|date|dating|party|weekend|hobby|hangout|travel buddy|bạn bè|hẹn hò|tiệc|cuối tuần|làm quen|trò chuyện)/i.test(haystack)) {
    return "/illustrations/speaking-friends.jpg";
  }
  return "/illustrations/speaking-custom.jpg";
}

function sessionToScenario(session: SpeakingSessionDto): RoleplayScenario {
  const preset = SCENARIOS.find((s) => s.id === session.scenarioId);
  if (preset) {
    return {
      ...preset,
      level: session.cefrLevel,
    };
  }
  const meta = session.scenarioMeta;
  return {
    id: session.scenarioId,
    category: "daily",
    titleVi: session.scenarioTitleVi,
    titleEn: session.scenarioTitleEn,
    descVi: meta?.descVi ?? `Tình huống tùy chỉnh: ${session.scenarioTitleVi}`,
    descEn: meta?.descEn ?? `Custom scenario: ${session.scenarioTitleEn}`,
    personaName: session.personaName,
    personaRole: session.personaRole,
    aiRole: session.aiRole,
    level: session.cefrLevel,
    accentBg: meta?.accentBg ?? "rgba(20, 184, 166, 0.14)",
    accentColor: meta?.accentColor ?? "#0F766E",
    emoji: meta?.emoji ?? "✨",
    image: meta?.image ?? pickCustomScenarioImage(session),
    openingEn: session.messages[0]?.content ?? `Hi! Let's practice "${session.scenarioTitleEn}".`,
    openingVi: session.messages[0]?.replyVi ?? `Chào bạn! Cùng luyện tình huống "${session.scenarioTitleVi}" nhé.`,
    goalsVi: session.goalsVi,
    goalsEn: session.goalsEn,
    starterReplies: [],
    usefulVocab: meta?.usefulVocab ?? [],
  };
}

export function SpeakingScreen({
  t,
  defaultLevel = "B1",
  onToast,
  onFocusModeChange,
}: SpeakingScreenProps) {
  const queryClient = useQueryClient();
  const recordCorrect = useGamificationStore((s) => s.recordCorrect);
  const [selectedLevel, setSelectedLevel] = useState<CefrLevel>(defaultLevel);
  const [customTopic, setCustomTopic] = useState("");
  const [mobileAiOpen, setMobileAiOpen] = useState(false);
  const [pandaAiModalOpen, setPandaAiModalOpen] = useState(false);
  const [activeSession, setActiveSession] = useState<SpeakingSessionDto | null>(null);
  const [pendingDeleteSession, setPendingDeleteSession] =
    useState<SpeakingSessionDto | null>(null);
  const [pendingUserBubble, setPendingUserBubble] = useState<SpeakingChatMessageDto | null>(null);
  const [suggestedReplies, setSuggestedReplies] = useState<string[]>([]);
  const [hintsExpanded, setHintsExpanded] = useState(false);
  const [blindMode, setBlindMode] = useState(false);
  const [revealedTextIds, setRevealedTextIds] = useState<Record<string, boolean>>({});
  const [showChatSettings, setShowChatSettings] = useState(false);
  const [playingMsgId, setPlayingMsgId] = useState<string | null>(null);
  const [inputText, setInputText] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [showAllVi, setShowAllVi] = useState(false);
  const [revealedVi, setRevealedVi] = useState<Record<string, boolean>>({});
  const [mobilePopup, setMobilePopup] = useState<"context" | "feedback" | null>(null);
  const [summarySession, setSummarySession] = useState<SpeakingSessionDto | null>(null);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [confirmRestart, setConfirmRestart] = useState(false);
  const [savingVocabTerm, setSavingVocabTerm] = useState<string | null>(null);
  const [savedVocabTerms, setSavedVocabTerms] = useState<Record<string, boolean>>({});
  const [hubFilter, setHubFilter] = useState<HubFilterTab>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [levelFilter, setLevelFilter] = useState<"ALL" | CefrLevel>("ALL");
  const [categoryFilter, setCategoryFilter] = useState<"ALL" | ScenarioCategory>("ALL");
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  const [mobileViewport, setMobileViewport] = useState<{ height: number; offsetTop: number } | null>(
    null,
  );
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(FAVORITES_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as unknown;
        if (Array.isArray(parsed)) {
          setFavoriteIds(parsed.filter((x): x is string => typeof x === "string"));
        }
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const toggleFavorite = (scenarioId: string) => {
    setFavoriteIds((prev) => {
      const next = prev.includes(scenarioId)
        ? prev.filter((id) => id !== scenarioId)
        : [...prev, scenarioId];
      try {
        window.localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  // Pin mobile roleplay studio to the visualViewport so soft keyboard never pushes chat off-screen
  useEffect(() => {
    if (typeof window === "undefined" || !activeSession) {
      setMobileViewport(null);
      return;
    }
    const updateViewport = () => {
      if (window.innerWidth >= 1024) {
        setMobileViewport(null);
        return;
      }
      const vv = window.visualViewport;
      if (vv) {
        setMobileViewport({
          height: Math.round(vv.height),
          offsetTop: Math.max(0, Math.round(vv.offsetTop)),
        });
      } else {
        setMobileViewport({ height: window.innerHeight, offsetTop: 0 });
      }
    };

    updateViewport();
    const vv = window.visualViewport;
    vv?.addEventListener("resize", updateViewport);
    vv?.addEventListener("scroll", updateViewport);
    window.addEventListener("resize", updateViewport);
    return () => {
      vv?.removeEventListener("resize", updateViewport);
      vv?.removeEventListener("scroll", updateViewport);
      window.removeEventListener("resize", updateViewport);
    };
  }, [activeSession]);

  const preferredVoice = useVoiceStore((s) => s.voice);
  const setPreferredVoice = useVoiceStore((s) => s.setVoice);
  const speechRate = useVoiceStore((s) => s.rate);
  const setSpeechRate = useVoiceStore((s) => s.setRate);
  const recordWrong = useGamificationStore((s) => s.recordWrong);
  const useCharacterVoices = useVoiceStore((s) => s.useCharacterVoices);
  const setUseCharacterVoices = useVoiceStore((s) => s.setUseCharacterVoices);
  const isAiSpeaking = useVoiceStore((s) => s.isSpeaking);

  const darkMode = useUiStore((s) => s.darkMode);

  const sessionsQuery = useQuery({
    queryKey: ["speaking-sessions"],
    queryFn: () => apiClient.listSpeakingSessions(),
  });

  const allSessions = sessionsQuery.data ?? [];
  const inProgressByScenario = useMemo(() => {
    const map = new Map<string, SpeakingSessionDto>();
    for (const s of allSessions) {
      if (s.status === "IN_PROGRESS" && !map.has(s.scenarioId)) {
        map.set(s.scenarioId, s);
      }
    }
    return map;
  }, [allSessions]);

  const completedBestByScenario = useMemo(() => {
    const map = new Map<string, SpeakingSessionDto>();
    for (const s of allSessions) {
      if (s.status === "COMPLETED") {
        const prev = map.get(s.scenarioId);
        if (!prev || s.averageScore > prev.averageScore) {
          map.set(s.scenarioId, s);
        }
      }
    }
    return map;
  }, [allSessions]);

  const completedHistory = useMemo(
    () => allSessions.filter((s) => s.status === "COMPLETED"),
    [allSessions],
  );

  const [scenariosList, setScenariosList] = useState<RoleplayScenario[]>(SCENARIOS);
  useEffect(() => {
    let active = true;
    apiClient
      .listSpeakingScenarios()
      .then((rows) => {
        if (active && Array.isArray(rows) && rows.length > 0) {
          setScenariosList(rows as unknown as RoleplayScenario[]);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const customInProgressSessions = useMemo(() => {
    const presetIds = new Set(scenariosList.map((s) => s.id));
    return allSessions.filter(
      (s) => s.status === "IN_PROGRESS" && !presetIds.has(s.scenarioId),
    );
  }, [allSessions, scenariosList]);

  const customCompletedSessions = useMemo(() => {
    const presetIds = new Set(scenariosList.map((s) => s.id));
    return allSessions.filter(
      (s) => s.status === "COMPLETED" && !presetIds.has(s.scenarioId),
    );
  }, [allSessions, scenariosList]);

  const inProgressSessions = useMemo(
    () => allSessions.filter((s) => s.status === "IN_PROGRESS"),
    [allSessions],
  );

  const continueSession = inProgressSessions[0] ?? null;

  const weeklyStats = useMemo(() => {
    const weekAgoMs = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const recentSessions = allSessions.filter((s) => {
      if (s.turnCount <= 0) return false;
      const ts = new Date(s.updatedAt ?? s.completedAt ?? s.createdAt).getTime();
      return Number.isFinite(ts) && ts >= weekAgoMs;
    });
    const recentCompleted = recentSessions.filter((s) => s.status === "COMPLETED");
    const uniqueScenariosThisWeek = new Set(recentSessions.map((s) => s.scenarioId)).size;
    const weeklyGoal = 5;
    const weeklyProgressCount = Math.min(weeklyGoal, Math.max(recentCompleted.length, uniqueScenariosThisWeek));
    const weeklyPct = Math.min(100, Math.round((weeklyProgressCount / weeklyGoal) * 100));

    const totalTurns = allSessions.reduce((acc, s) => acc + s.turnCount, 0);

    const scored = allSessions.filter((s) => s.averageScore > 0);
    const avgAccuracy =
      scored.length > 0
        ? Math.round(scored.reduce((acc, s) => acc + s.averageScore, 0) / scored.length)
        : 0;

    return {
      weeklyProgressCount,
      weeklyGoal,
      weeklyPct,
      totalTurns,
      totalConversations: allSessions.length,
      avgAccuracy,
    };
  }, [allSessions]);

  const activeScenario = useMemo(
    () => (activeSession ? sessionToScenario(activeSession) : null),
    [activeSession],
  );

  const messages = useMemo(() => {
    const base = activeSession?.messages ?? [];
    return pendingUserBubble ? [...base, pendingUserBubble] : base;
  }, [activeSession, pendingUserBubble]);

  const resolvePartnerVoice = (
    session: SpeakingSessionDto | null = activeSession,
  ): { voice: NeuralVoice; pitch?: string; label?: string } => {
    const presetMatched = session?.scenarioId ? SCENARIO_VOICES[session.scenarioId] : undefined;
    if (useCharacterVoices && presetMatched) {
      return {
        voice: presetMatched.voice,
        pitch: presetMatched.pitch,
        label: presetMatched.label,
      };
    }
    const metaVoice = session?.scenarioMeta?.voice as NeuralVoice | undefined;
    if (useCharacterVoices && metaVoice) {
      const opt = VOICE_OPTIONS.find((v) => v.id === metaVoice);
      return {
        voice: metaVoice,
        pitch: session?.scenarioMeta?.pitch,
        label: opt ? `${opt.name} · ${opt.accent}` : metaVoice,
      };
    }
    const prefOpt = VOICE_OPTIONS.find((v) => v.id === preferredVoice);
    return {
      voice: preferredVoice,
      label: prefOpt ? `${prefOpt.name} · ${prefOpt.accent}` : preferredVoice,
    };
  };

  const speakPartnerLine = (
    text: string,
    session: SpeakingSessionDto | null = activeSession,
    msgId?: string,
  ) => {
    setPlayingMsgId(msgId ?? null);
    const { voice, pitch } = resolvePartnerVoice(session);
    speakText(text, speechRate, voice, undefined, pitch ? { pitch } : undefined);
  };

  useEffect(() => {
    onFocusModeChange?.(Boolean(activeSession));
    if (activeSession) {
      const isHigherLevel = ["B1", "B2", "C1", "C2"].includes(activeSession.cefrLevel);
      setBlindMode(isHigherLevel);
      setRevealedTextIds({});
      setHintsExpanded(!isHigherLevel);
    }
    return () => onFocusModeChange?.(false);
  }, [activeSession?.id, onFocusModeChange]);

  useEffect(() => {
    const container = chatEndRef.current?.parentElement;
    if (container) {
      container.scrollTo({
        top: container.scrollHeight,
        behavior: "smooth",
      });
    }
  }, [messages.length, pendingUserBubble]);

  const startSessionMutation = useMutation({
    mutationFn: ({
      scenario,
      forceNew = false,
    }: {
      scenario: RoleplayScenario;
      forceNew?: boolean;
    }) =>
      apiClient.startSpeakingSession({
        scenarioId: scenario.id,
        scenarioTitleEn: scenario.titleEn,
        scenarioTitleVi: scenario.titleVi,
        personaName: scenario.personaName,
        personaRole: scenario.personaRole,
        aiRole: scenario.aiRole,
        cefrLevel: forceNew ? selectedLevel : scenario.level,
        openingEn: scenario.openingEn,
        openingVi: scenario.openingVi,
        goalsEn: scenario.goalsEn,
        goalsVi: scenario.goalsVi,
        scenarioMeta: {
          descVi: scenario.descVi,
          descEn: scenario.descEn,
          image: scenario.image,
          emoji: scenario.emoji,
          accentBg: scenario.accentBg,
          accentColor: scenario.accentColor,
          gender: activeSession?.scenarioId === scenario.id ? activeSession.scenarioMeta?.gender : undefined,
          voice: activeSession?.scenarioId === scenario.id ? activeSession.scenarioMeta?.voice : undefined,
          pitch: activeSession?.scenarioId === scenario.id ? activeSession.scenarioMeta?.pitch : undefined,
          usefulVocab: scenario.usefulVocab,
        },
        forceNew,
      }),
    onSuccess: (session, vars) => {
      stopSpeech();
      recognitionRef.current?.stop();
      setIsListening(false);
      setPendingUserBubble(null);
      setActiveSession(session);
      setSummarySession(null);
      setConfirmRestart(false);
      setRevealedVi({});
      setInputText("");
    setSuggestedReplies([]);
      void queryClient.invalidateQueries({ queryKey: ["speaking-sessions"] });

      if (session.turnCount === 0 || vars.forceNew) {
        const opening = session.messages[0]?.content;
        if (autoSpeak && opening) {
          speakPartnerLine(opening, session, session.messages[0]?.id);
        }
      } else {
        const lastMsg = session.messages[session.messages.length - 1];
        if (autoSpeak && lastMsg?.role === "assistant" && lastMsg.content) {
          speakPartnerLine(lastMsg.content, session, lastMsg.id);
        }
        onToast?.(
          t(
            `Resumed your conversation (${session.turnCount} turns saved)`,
            `Đã tiếp tục cuộc trò chuyện (${session.turnCount} lượt đã lưu)`,
          ),
        );
      }
    },
    onError: (err) => {
      onToast?.(
        err instanceof Error
          ? err.message
          : t("Could not open conversation", "Không mở được phiên giao tiếp lúc này"),
      );
    },
  });

  const sendTurnMutation = useMutation({
    mutationFn: ({ sessionId, userMessage }: { sessionId: string; userMessage: string }) =>
      apiClient.sendSpeakingTurn(sessionId, { userMessage }),
    onSuccess: (res) => {
      setPendingUserBubble(null);
      setActiveSession(res.session);
      setSuggestedReplies(res.suggestedReplies ?? []);
      if (["B1", "B2", "C1", "C2"].includes(res.session.cefrLevel)) {
        setHintsExpanded(false);
      }
      void queryClient.invalidateQueries({ queryKey: ["speaking-sessions"] });

      if (res.turnScore >= 75) {
        recordCorrect({ baseXp: 15 });
      } else if (res.turnScore < 60) {
        recordWrong();
      }
      if (res.newlyCompletedGoals.length > 0) {
        playSuccessSound();
        const firstIdx = res.newlyCompletedGoals[0]!;
        const goalLabel = t(
          res.session.goalsEn[firstIdx] ?? res.session.goalsVi[firstIdx] ?? "",
          res.session.goalsVi[firstIdx] ?? res.session.goalsEn[firstIdx] ?? "",
        );
        if (goalLabel) {
          onToast?.(`🎯 ${t("Goal achieved", "Đạt mục tiêu")}: ${goalLabel}`);
        }
      }
      if (autoSpeak && res.aiMessage.content) {
        speakPartnerLine(res.aiMessage.content, res.session, res.aiMessage.id);
      }
    },
    onError: (err, variables) => {
      setPendingUserBubble(null);
      if (variables?.userMessage) {
        setInputText((prev) => (prev.trim() ? prev : variables.userMessage));
      }
      const rawMsg = err instanceof Error ? err.message : "";
      const isTechnical = rawMsg.includes("{") || rawMsg.includes("HTTP ") || rawMsg.length > 140;
      onToast?.(
        !rawMsg || isTechnical
          ? t("AI is temporarily unavailable. Your message was kept — please try again.", "AI tạm thời bận. Tin nhắn của bạn vẫn được giữ lại — thử gửi lại nhé!")
          : rawMsg,
      );
    },
  });

  const finishSessionMutation = useMutation({
    mutationFn: (sessionId: string) => apiClient.finishSpeakingSession(sessionId),
    onSuccess: (completed) => {
      stopSpeech();
      recognitionRef.current?.stop();
      setIsListening(false);
      // Keep the finished conversation visible behind the summary modal until user chooses to exit
      setActiveSession(completed);
      setMobilePopup(null);
      setSummarySession(completed);
      playSuccessSound("big");
      void queryClient.invalidateQueries({ queryKey: ["speaking-sessions"] });
    },
    onError: (err) => {
      onToast?.(
        err instanceof Error
          ? err.message
          : t("Could not finish session", "Không kết thúc được phiên lúc này"),
      );
    },
  });

  const deleteSessionMutation = useMutation({
    mutationFn: (sessionId: string) => apiClient.deleteSpeakingSession(sessionId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["speaking-sessions"] });
      onToast?.(t("Deleted saved conversation", "Đã xóa phiên trò chuyện"));
    },
  });

  const handleSaveScenarioVocab = async (term: string, contextSentence?: string) => {
    const key = term.toLowerCase();
    if (savedVocabTerms[key] || savingVocabTerm === key) return;
    setSavingVocabTerm(key);
    try {
      const lookup = await apiClient.lookupVocabulary({
        term,
        originalSentence: contextSentence,
      });
      await apiClient.saveVocabulary({ vocabularyItemId: lookup.vocabularyItemId });
      setSavedVocabTerms((prev) => ({ ...prev, [key]: true }));
      void queryClient.invalidateQueries({ queryKey: ["vocabulary"] });
      void queryClient.invalidateQueries({ queryKey: ["review-due"] });
      void queryClient.invalidateQueries({ queryKey: ["progress-summary"] });
      onToast?.(t(`Saved "${term}" to notebook!`, `Đã lưu "${term}" vào Sổ tay từ vựng!`));
    } catch (err) {
      onToast?.(
        err instanceof Error
          ? err.message
          : t("Could not save vocabulary", "Không lưu được từ vựng lúc này"),
      );
    } finally {
      setSavingVocabTerm(null);
    }
  };

  const startScenario = (scenario: RoleplayScenario, forceNew = false) => {
    startSessionMutation.mutate({ scenario, forceNew });
  };

  const resumeExistingSession = (session: SpeakingSessionDto) => {
    stopSpeech();
    recognitionRef.current?.stop();
    setIsListening(false);
    setPendingUserBubble(null);
    setSummarySession(null);
    setShowHistoryModal(false);
    setConfirmRestart(false);
    setRevealedVi({});
    setInputText("");
    setSuggestedReplies([]);
    setActiveSession(session);
    const lastMsg = session.messages[session.messages.length - 1];
    if (autoSpeak && lastMsg?.role === "assistant" && lastMsg.content) {
      speakPartnerLine(lastMsg.content, session, lastMsg.id);
    }
  };

  const createCustomSessionMutation = useMutation({
    mutationFn: (prompt: string) =>
      apiClient.createCustomSpeakingSession({
        prompt,
        cefrLevel: selectedLevel,
        freeTalk: false,
      }),
    onSuccess: (session) => {
      stopSpeech();
      recognitionRef.current?.stop();
      setIsListening(false);
      setPendingUserBubble(null);
      setCustomTopic("");
      setPandaAiModalOpen(false);
      setActiveSession(session);
      setSummarySession(null);
      setConfirmRestart(false);
      setRevealedVi({});
      setInputText("");
    setSuggestedReplies([]);
      void queryClient.invalidateQueries({ queryKey: ["speaking-sessions"] });
      onToast?.(
        t(
          `Scenario ready with ${session.personaName}!`,
          `AI đã dựng xong kịch bản cùng ${session.personaName}!`,
        ),
      );
      const opening = session.messages[0]?.content;
      if (autoSpeak && opening) {
        speakPartnerLine(opening, session, session.messages[0]?.id);
      }
    },
    onError: (err) => {
      onToast?.(
        err instanceof Error
          ? err.message
          : t("Could not generate custom scenario", "Không dựng được kịch bản lúc này, thử lại nhé"),
      );
    },
  });

  const startCustomScenario = () => {
    const desc = customTopic.trim();
    if (!desc || createCustomSessionMutation.isPending) return;
    createCustomSessionMutation.mutate(desc);
  };

  const sendMessage = (text: string) => {
    const cleaned = text.trim();
    if (!cleaned || !activeSession || sendTurnMutation.isPending) return;

    setPendingUserBubble({
      id: `pending-${Date.now()}`,
      role: "user",
      content: cleaned,
      timestamp: nowTimeStr(),
    });
    setInputText("");
    setSuggestedReplies([]);

    sendTurnMutation.mutate({
      sessionId: activeSession.id,
      userMessage: cleaned,
    });
  };

  const toggleMic = () => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SpeechRec = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!SpeechRec) {
      onToast?.(
        t(
          "Your browser does not support voice input. Try typing below!",
          "Trình duyệt này chưa hỗ trợ thu âm giọng nói — bạn có thể gõ tin nhắn bên dưới nhé!",
        ),
      );
      return;
    }

    stopSpeech();
    const rec = new SpeechRec();
    rec.lang = "en-US";
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript?.trim() ?? "";
      if (transcript) {
        setInputText((prev) => (prev.trim() ? `${prev.trim()} ${transcript}` : transcript));
        window.setTimeout(() => inputRef.current?.focus(), 60);
        onToast?.(
          t(
            "Voice captured — check quickly and press Enter to send!",
            "🎤 Đã nhận giọng nói — kiểm tra nhanh rồi nhấn Enter/Gửi nhé!",
          ),
        );
      }
    };
    rec.onerror = (event) => {
      setIsListening(false);
      const code = event?.error;
      if (code === "not-allowed" || code === "service-not-allowed") {
        onToast?.(
          t(
            "Microphone permission denied. Click the lock icon in the address bar to allow mic access, or type below.",
            "Trình duyệt chưa được cấp quyền micro — bấm biểu tượng ổ khóa trên thanh địa chỉ để bật Mic, hoặc gõ tin nhắn bên dưới nhé!",
          ),
        );
      } else if (code === "audio-capture") {
        onToast?.(
          t(
            "No microphone detected on this device. You can type your reply below.",
            "Không tìm thấy micro trên thiết bị — bạn có thể gõ câu trả lời bên dưới nhé!",
          ),
        );
      } else if (code === "no-speech") {
        onToast?.(
          t(
            "No speech detected. Try speaking closer to the mic or type below.",
            "Chưa nghe rõ giọng nói — thử nói gần micro hơn hoặc gõ tin nhắn nhé!",
          ),
        );
      }
    };
    rec.onend = () => setIsListening(false);
    recognitionRef.current = rec;
    setIsListening(true);
    try {
      rec.start();
    } catch {
      setIsListening(false);
      onToast?.(
        t(
          "Could not start microphone. Please check browser mic permissions.",
          "Không khởi động được micro — vui lòng kiểm tra quyền micro trên trình duyệt.",
        ),
      );
    }
  };

  const userTurns = activeSession?.turnCount ?? 0;
  const completedGoalIndices = activeSession?.completedGoalIndices ?? [];
  const totalGoals = activeSession?.goalsEn.length ?? 0;
  const allGoalsDone = totalGoals > 0 && completedGoalIndices.length >= totalGoals;
  const realScore = activeSession?.averageScore ?? 0;

  const latestFeedback = useMemo(() => {
    for (let i = messages.length - 1; i >= 0; i--) {
      const m = messages[i];
      if (m && m.role === "assistant" && (m.feedbackVi || m.naturalAlternative)) {
        return m;
      }
    }
    return null;
  }, [messages]);

  const renderSummaryModal = () => {
    if (!summarySession) return null;
    const summaryScenario = sessionToScenario(summarySession);
    const feedbackItems: Array<{
      userSaid: string;
      naturalAlternative: string | null | undefined;
      feedbackVi: string | undefined;
      turnScore: number | undefined;
    }> = [];
    for (let i = 0; i < summarySession.messages.length; i++) {
      const m = summarySession.messages[i]!;
      if (m.role === "assistant" && (m.naturalAlternative || m.feedbackVi || m.turnScore !== undefined)) {
        const prevUser = summarySession.messages[i - 1];
        if (prevUser?.role === "user") {
          feedbackItems.push({
            userSaid: prevUser.content,
            naturalAlternative: m.naturalAlternative,
            feedbackVi: m.feedbackVi,
            turnScore: m.turnScore,
          });
        }
      }
    }

    return (
      <div
        className="fixed inset-0 z-[60] flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
        onClick={() => setSummarySession(null)}
      >
        <div
          className="luma-card flex max-h-[88vh] w-full max-w-lg flex-col overflow-hidden shadow-2xl"
          style={{ backgroundColor: "var(--bg-surface-strong)" }}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
          <div className="flex items-start justify-between gap-3 border-b pb-3.5" style={{ borderColor: "var(--border-subtle)" }}>
            <div className="space-y-1">
              <span
                className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-extrabold"
                style={{
                  backgroundColor: "var(--status-success-soft)",
                  color: "var(--status-success-text)",
                }}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>{t("Session Summary", "Tổng kết buổi giao tiếp")}</span>
              </span>
              <h3 className="text-[17px] font-extrabold leading-snug">
                {t(summarySession.scenarioTitleEn, summarySession.scenarioTitleVi)}
              </h3>
              <div className="text-[12px]" style={{ color: "var(--text-muted)" }}>
                {summarySession.personaName} · {summarySession.cefrLevel}
                {summarySession.completedAt ? ` · ${formatSessionDate(summarySession.completedAt)}` : ""}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSummarySession(null)}
              aria-label={t("Close", "Đóng")}
              className="rounded-lg p-1.5 hover:bg-black/5 dark:hover:bg-white/10"
              style={{ color: "var(--text-muted)" }}
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Key Stats */}
          <div className={`grid gap-2.5 ${summarySession.goalsEn.length > 0 ? "grid-cols-3" : "grid-cols-2"}`}>
            <div className="rounded-2xl p-3 text-center" style={{ backgroundColor: "var(--bg-elevated)" }}>
              <div className="text-[11px] font-semibold" style={{ color: "var(--text-muted)" }}>
                {t("AI Score", "Điểm AI")}
              </div>
              <div className="mt-0.5 text-xl font-extrabold" style={{ color: "var(--brand-primary-text)" }}>
                {summarySession.averageScore > 0 ? `${summarySession.averageScore}` : "—"}
                <span className="text-[11px] font-semibold opacity-70">/100</span>
              </div>
            </div>
            {summarySession.goalsEn.length > 0 && (
              <div className="rounded-2xl p-3 text-center" style={{ backgroundColor: "var(--bg-elevated)" }}>
                <div className="text-[11px] font-semibold" style={{ color: "var(--text-muted)" }}>
                  {t("Goals", "Mục tiêu")}
                </div>
                <div className="mt-0.5 text-xl font-extrabold" style={{ color: "var(--status-success-text)" }}>
                  {summarySession.completedGoalIndices.length}/{summarySession.goalsEn.length}
                </div>
              </div>
            )}
            <div className="rounded-2xl p-3 text-center" style={{ backgroundColor: "var(--bg-elevated)" }}>
              <div className="text-[11px] font-semibold" style={{ color: "var(--text-muted)" }}>
                {t("Turns", "Lượt nói")}
              </div>
              <div className="mt-0.5 text-xl font-extrabold">{summarySession.turnCount}</div>
            </div>
          </div>

          {/* 3-or-4 Dimension Speaking Breakdown */}
          {(() => {
            const avg = summarySession.averageScore ?? 0;
            const hasGoals = summarySession.goalsEn.length > 0;
            const goalPct = hasGoals
              ? Math.round(
                  (summarySession.completedGoalIndices.length /
                    summarySession.goalsEn.length) *
                    100,
                )
              : avg;
            const dims = [
              { label: t("Grammar", "Ngữ pháp"), value: Math.min(100, avg) },
              { label: t("Vocabulary", "Từ vựng"), value: Math.min(100, Math.round(avg * 0.96 + 4)) },
              { label: t("Naturalness", "Độ tự nhiên"), value: Math.min(100, avg) },
              ...(hasGoals
                ? [{ label: t("Goals", "Hoàn thành mục tiêu"), value: goalPct }]
                : []),
            ];
            return (
              <div
                className="rounded-2xl border p-3.5 space-y-2.5"
                style={{
                  backgroundColor: "var(--bg-canvas)",
                  borderColor: "var(--border-subtle)",
                }}
              >
                <div className="text-[12px] font-extrabold">
                  {hasGoals
                    ? t("Skill Breakdown", "Chi tiết 4 tiêu chí")
                    : t("Skill Breakdown (Free Talk)", "Chi tiết 3 tiêu chí (Tự do)")}
                </div>
                <div className={`grid gap-x-4 gap-y-2 ${hasGoals ? "grid-cols-2" : "grid-cols-1 sm:grid-cols-3"}`}>
                  {dims.map((d) => (
                    <div key={d.label} className="space-y-1">
                      <div className="flex items-center justify-between text-[11px] font-semibold">
                        <span style={{ color: "var(--text-secondary)" }}>{d.label}</span>
                        <span>{d.value}%</span>
                      </div>
                      <div
                        className="h-1.5 w-full rounded-full overflow-hidden"
                        style={{ backgroundColor: "var(--bg-elevated)" }}
                      >
                        <div
                          className="h-full rounded-full transition-all"
                          style={{
                            width: `${d.value}%`,
                            backgroundColor:
                              d.value >= 80
                                ? "var(--status-success-text)"
                                : d.value >= 55
                                  ? "var(--brand-primary)"
                                  : "var(--status-warning-text)",
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })()}

          {/* Goals Breakdown */}
          {summarySession.goalsVi.length > 0 && (
            <div className="space-y-2">
              <div className="text-[12.5px] font-extrabold">{t("Goals Achieved", "Kết quả mục tiêu")}</div>
              <div className="space-y-1.5">
                {(t("en", "vi") === "vi" ? summarySession.goalsVi : summarySession.goalsEn).map((goal, idx) => {
                  const done = summarySession.completedGoalIndices.includes(idx);
                  return (
                    <div key={goal} className="flex items-start gap-2 text-[12.5px]">
                      <span
                        className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded"
                        style={
                          done
                            ? { backgroundColor: "var(--status-success-text)", color: "#ffffff" }
                            : { border: "1px solid var(--border-strong)" }
                        }
                      >
                        {done && <Check className="h-3 w-3" />}
                      </span>
                      <span style={{ color: done ? "var(--text-primary)" : "var(--text-muted)" }}>
                        {goal}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Natural Phrasing Corrections */}
          {feedbackItems.length > 0 && (
            <div className="space-y-2">
              <div className="text-[12.5px] font-extrabold">
                {t("AI Corrections & Natural Expressions", "Các câu AI góp ý & cách nói tự nhiên")}
              </div>
              <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                {feedbackItems.map((item, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border p-3 space-y-1.5 text-[12.5px]"
                    style={{
                      backgroundColor: "var(--bg-canvas)",
                      borderColor: "var(--border-subtle)",
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold" style={{ color: "var(--text-secondary)" }}>
                        “{item.userSaid}”
                      </span>
                      {item.turnScore !== undefined && (
                        <span
                          className="shrink-0 rounded-md px-2 py-0.5 text-[10.5px] font-bold"
                          style={{
                            backgroundColor:
                              item.turnScore >= 75
                                ? "var(--status-success-soft)"
                                : "var(--accent-warm-soft)",
                            color:
                              item.turnScore >= 75
                                ? "var(--status-success-text)"
                                : "var(--accent-warm-text)",
                          }}
                        >
                          {item.turnScore}/100
                        </span>
                      )}
                    </div>
                    {item.naturalAlternative && (
                      <div className="flex items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 font-bold" style={{ backgroundColor: "var(--brand-primary-soft)", color: "var(--brand-primary-text)" }}>
                        <span>💡 {item.naturalAlternative}</span>
                        <button
                          type="button"
                          onClick={() => speakText(item.naturalAlternative!)}
                          className="shrink-0 opacity-80 hover:opacity-100"
                          title={t("Listen", "Nghe mẫu")}
                        >
                          <Volume2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}
                    {item.feedbackVi && (
                      <div className="text-[11.5px]" style={{ color: "var(--text-muted)" }}>
                        {item.feedbackVi}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Useful Vocabulary -> 1-click Save to Notebook DB */}
          {summaryScenario.usefulVocab.length > 0 && (
            <div className="space-y-2">
              <div className="text-[12.5px] font-extrabold">
                {t("Save Useful Phrases to Notebook", "Lưu cụm từ hữu ích vào Sổ tay")}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {summaryScenario.usefulVocab.map((v) => {
                  const key = v.term.toLowerCase();
                  const isSaved = Boolean(savedVocabTerms[key]);
                  const isSaving = savingVocabTerm === key;
                  return (
                    <div
                      key={v.term}
                      className="flex items-center justify-between gap-2 rounded-xl border p-2.5"
                      style={{
                        backgroundColor: "var(--bg-elevated)",
                        borderColor: "var(--border-subtle)",
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => speakText(v.term)}
                        className="min-w-0 flex-1 text-left"
                      >
                        <div className="flex items-center gap-1.5">
                          <span className="truncate text-[12.5px] font-bold">{v.term}</span>
                          <Volume2 className="h-3 w-3 shrink-0" style={{ color: "var(--brand-primary)" }} />
                        </div>
                        <div className="truncate text-[11px]" style={{ color: "var(--text-secondary)" }}>
                          {v.vi}
                        </div>
                      </button>
                      <button
                        type="button"
                        disabled={isSaved || isSaving}
                        onClick={() => void handleSaveScenarioVocab(v.term, summaryScenario.openingEn)}
                        className="shrink-0 rounded-lg px-2 py-1 text-[11px] font-bold inline-flex items-center gap-1 transition disabled:opacity-70"
                        style={
                          isSaved
                            ? {
                                backgroundColor: "var(--status-success-soft)",
                                color: "var(--status-success-text)",
                              }
                            : {
                                backgroundColor: "var(--brand-primary-soft)",
                                color: "var(--brand-primary-text)",
                              }
                        }
                      >
                        {isSaving ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : isSaved ? (
                          <Check className="h-3 w-3" />
                        ) : (
                          <Bookmark className="h-3 w-3" />
                        )}
                        <span>{isSaved ? t("Saved", "Đã lưu") : t("Save", "Lưu")}</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          </div>

          {/* Footer Buttons (fixed at bottom of modal, never overlapped) */}
          <div
            className="shrink-0 px-5 sm:px-6 py-3.5 flex flex-wrap items-center justify-end gap-2 border-t"
            style={{
              backgroundColor: "var(--bg-surface-strong)",
              borderColor: "var(--border-subtle)",
            }}
          >
            <button
              type="button"
              onClick={() => {
                const target = summarySession;
                setSummarySession(null);
                resumeExistingSession(target);
              }}
              className="glass-pill inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-[12.5px] font-bold"
              style={{ color: "var(--brand-primary-text)" }}
            >
              <Eye className="h-3.5 w-3.5" />
              <span>{t("Review Transcript", "Xem lại hội thoại")}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setSummarySession(null);
                startScenario(summaryScenario, true);
              }}
              className="glass-pill inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-[12.5px] font-bold"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{t("Practice Again", "Luyện lại từ đầu")}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setSummarySession(null);
                setActiveSession(null);
              }}
              className="btn-accent inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-[12.5px] font-bold"
            >
              <span>{t("Back to Scenarios", "Về danh sách")}</span>
            </button>
          </div>
        </div>
      </div>
    );
  };

  const renderHistoryModal = () => {
    if (!showHistoryModal) return null;
    return (
      <div
        className="fixed inset-0 z-[60] flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
        onClick={() => setShowHistoryModal(false)}
      >
        <div
          className="luma-card max-h-[82vh] w-full max-w-lg overflow-y-auto p-5 space-y-4 shadow-2xl"
          style={{ backgroundColor: "var(--bg-surface-strong)" }}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between gap-2 border-b pb-3" style={{ borderColor: "var(--border-subtle)" }}>
            <div className="flex items-center gap-2 text-[15px] font-extrabold">
              <History className="h-4 w-4" style={{ color: "var(--brand-primary)" }} />
              <span>{t("Completed Speaking Sessions", "Lịch sử các buổi đã nói")}</span>
            </div>
            <button
              type="button"
              onClick={() => setShowHistoryModal(false)}
              className="rounded-lg p-1.5 hover:bg-black/5 dark:hover:bg-white/10"
              style={{ color: "var(--text-muted)" }}
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {completedHistory.length === 0 ? (
            <div className="py-8 text-center text-[13px]" style={{ color: "var(--text-muted)" }}>
              {t(
                "No completed sessions yet. Finish a roleplay to see your summary here!",
                "Chưa có buổi giao tiếp nào hoàn thành. Bấm 'Kết thúc' sau khi nói để lưu tổng kết vào đây nhé!",
              )}
            </div>
          ) : (
            <div className="space-y-2.5">
              {completedHistory.map((sess) => (
                <div
                  key={sess.id}
                  className="flex items-center justify-between gap-3 rounded-xl border p-3 transition hover:opacity-95"
                  style={{
                    backgroundColor: "var(--bg-canvas)",
                    borderColor: "var(--border-subtle)",
                  }}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setShowHistoryModal(false);
                      setSummarySession(sess);
                    }}
                    className="min-w-0 flex-1 text-left space-y-0.5"
                  >
                    <div className="truncate text-[13.5px] font-extrabold">
                      {t(sess.scenarioTitleEn, sess.scenarioTitleVi)}
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-[11.5px]" style={{ color: "var(--text-muted)" }}>
                      <span>{sess.personaName} · {sess.cefrLevel}</span>
                      <span>· {sess.turnCount} {t(sess.turnCount === 1 ? "turn" : "turns", "lượt")}</span>
                      {sess.goalsEn.length > 0 ? (
                        <span>· {sess.completedGoalIndices.length}/{sess.goalsEn.length} {t("goals", "mục tiêu")}</span>
                      ) : (
                        <span>· {t("Free Talk", "Tự do")}</span>
                      )}
                      {sess.completedAt && <span>· {formatSessionDate(sess.completedAt)}</span>}
                    </div>
                  </button>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span
                      className="rounded-lg px-2 py-1 text-[11.5px] font-extrabold"
                      style={{
                        backgroundColor: "var(--status-success-soft)",
                        color: "var(--status-success-text)",
                      }}
                    >
                      {sess.averageScore}/100
                    </span>
                    <button
                      type="button"
                      onClick={() => resumeExistingSession(sess)}
                      className="glass-pill rounded-lg px-2 py-1 text-[11px] font-bold inline-flex items-center gap-1"
                      style={{ color: "var(--brand-primary-text)" }}
                      title={t("Review full conversation", "Xem lại toàn bộ hội thoại")}
                    >
                      <Eye className="h-3 w-3" />
                      <span className="hidden sm:inline">{t("Review", "Xem lại")}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPendingDeleteSession(sess)}
                      className="rounded-lg p-1.5 opacity-60 hover:opacity-100"
                      style={{ color: "var(--status-error-text)" }}
                      title={t("Delete", "Xóa")}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  };

  const renderDeleteConfirmModal = () => (
    <ConfirmDialog
      open={Boolean(pendingDeleteSession)}
      title={t("Delete this conversation?", "Xóa phiên trò chuyện này?")}
      description={
        pendingDeleteSession
          ? t(
              `Delete "${t(pendingDeleteSession.scenarioTitleEn, pendingDeleteSession.scenarioTitleVi)}" permanently? This action cannot be undone.`,
              `Bạn có chắc muốn xóa vĩnh viễn phiên "${t(pendingDeleteSession.scenarioTitleEn, pendingDeleteSession.scenarioTitleVi)}" không? Hành động này không thể hoàn tác.`,
            )
          : ""
      }
      confirmLabel={t("Delete", "Xóa phiên")}
      cancelLabel={t("Cancel", "Hủy")}
      loading={deleteSessionMutation.isPending}
      onCancel={() => setPendingDeleteSession(null)}
      onConfirm={() => {
        if (!pendingDeleteSession) return;
        const targetId = pendingDeleteSession.id;
        deleteSessionMutation.mutate(targetId, {
          onSuccess: () => {
            if (activeSession?.id === targetId) setActiveSession(null);
            if (summarySession?.id === targetId) setSummarySession(null);
          },
          onSettled: () => setPendingDeleteSession(null),
        });
      }}
    />
  );

  // =========================================================================
  // VIEW 1: SCENARIO PICKER (Theme-Adaptive Studio Hub + DB Persistence)
  // =========================================================================
  if (!activeSession || !activeScenario) {
    const categories: { id: ScenarioCategory; titleVi: string; titleEn: string; subVi: string; subEn: string; clayIcon: ClayIconName }[] = [
      {
        id: "daily",
        titleVi: "Đời sống hằng ngày",
        titleEn: "Everyday Life",
        subVi: "Giao tiếp trong các hoạt động thường ngày.",
        subEn: "Conversations in daily routines.",
        clayIcon: "coffee",
      },
      {
        id: "work",
        titleVi: "Công việc",
        titleEn: "Workplace & Career",
        subVi: "Các tình huống giao tiếp trong môi trường làm việc.",
        subEn: "Professional workplace communication.",
        clayIcon: "briefcase",
      },
      {
        id: "travel",
        titleVi: "Du lịch & Khám phá",
        titleEn: "Travel & Exploration",
        subVi: "Giao tiếp khi đi du lịch, công tác hoặc ở nước ngoài.",
        subEn: "Navigating airports, hotels, and cities.",
        clayIcon: "plane",
      },
    ];

    const levels: CefrLevel[] = ["A1", "A2", "B1", "B2", "C1"];
    const normalizedQuery = searchQuery.trim().toLowerCase();

    const matchesBuiltInScenario = (sc: RoleplayScenario): boolean => {
      if (categoryFilter !== "ALL" && sc.category !== categoryFilter) return false;
      if (levelFilter !== "ALL" && sc.level !== levelFilter) return false;
      if (normalizedQuery) {
        const hay = `${sc.titleVi} ${sc.titleEn} ${sc.descVi} ${sc.descEn} ${sc.level}`.toLowerCase();
        if (!hay.includes(normalizedQuery)) return false;
      }
      const isInProgress = Boolean(inProgressByScenario.get(sc.id));
      const isCompleted = Boolean(completedBestByScenario.get(sc.id));
      const isFav = favoriteIds.includes(sc.id);
      if (hubFilter === "recommended") {
        return sc.level === defaultLevel || (!isCompleted && !isInProgress);
      }
      if (hubFilter === "in_progress") return isInProgress;
      if (hubFilter === "completed") return isCompleted;
      if (hubFilter === "favorites") return isFav;
      return true;
    };

    const allCustomSessions = [...customInProgressSessions, ...customCompletedSessions];
    const filteredCustomSessions = allCustomSessions.filter((sess) => {
      if (categoryFilter !== "ALL") return false;
      if (levelFilter !== "ALL" && sess.cefrLevel !== levelFilter) return false;
      if (normalizedQuery) {
        const hay = `${sess.scenarioTitleVi} ${sess.scenarioTitleEn} ${sess.personaName} ${sess.cefrLevel}`.toLowerCase();
        if (!hay.includes(normalizedQuery)) return false;
      }
      if (hubFilter === "in_progress") return sess.status === "IN_PROGRESS";
      if (hubFilter === "completed") return sess.status === "COMPLETED";
      if (hubFilter === "favorites") return favoriteIds.includes(sess.scenarioId);
      if (hubFilter === "recommended") return sess.status === "IN_PROGRESS";
      return true;
    });

    const filteredByCategory = categories.map((cat) => ({
      cat,
      items: scenariosList.filter((s) => s.category === cat.id && matchesBuiltInScenario(s)),
    }));
    const hasAnyVisibleScenario =
      filteredCustomSessions.length > 0 ||
      filteredByCategory.some((group) => group.items.length > 0);

    const continuePct = continueSession
      ? continueSession.goalsEn.length > 0
        ? Math.min(
            100,
            Math.max(
              continueSession.turnCount > 0 ? 15 : 5,
              Math.round(
                (continueSession.completedGoalIndices.length / continueSession.goalsEn.length) * 100,
              ),
            ),
          )
        : continueSession.turnCount > 0
          ? Math.min(95, Math.max(15, continueSession.turnCount * 20))
          : 0
      : 0;

    const continueImg = continueSession
      ? sessionToScenario(continueSession).image
      : SCENARIOS[0]?.image;

    const fallbackRecommendedScenario =
      SCENARIOS.find((s) => s.level === defaultLevel && !completedBestByScenario.has(s.id)) ??
      SCENARIOS[0]!;

    const filterTabs: Array<{
      id: HubFilterTab;
      labelVi: string;
      labelEn: string;
      icon: typeof LayoutGrid;
      count?: number;
    }> = [
      { id: "all", labelVi: "Tất cả", labelEn: "All", icon: LayoutGrid },
      { id: "recommended", labelVi: "Đề xuất cho bạn", labelEn: "Recommended", icon: Star },
      {
        id: "in_progress",
        labelVi: "Đang học",
        labelEn: "In Progress",
        icon: Clock,
        count: inProgressSessions.length || undefined,
      },
      {
        id: "completed",
        labelVi: "Đã hoàn thành",
        labelEn: "Completed",
        icon: CheckCircle2,
        count: completedHistory.length || undefined,
      },
      {
        id: "favorites",
        labelVi: "Yêu thích",
        labelEn: "Favorites",
        icon: Heart,
        count: favoriteIds.length || undefined,
      },
    ];

    const handleStartFreeTalk = () => {
      startScenario({
        id: `free-talk-${Date.now()}`,
        category: "daily",
        titleEn: "Free Talk (No Goals)",
        titleVi: "Trò chuyện tự do (Không mục tiêu)",
        descEn: "Chat naturally on any topic without fixed goals.",
        descVi: "Nói chuyện tự nhiên về bất kỳ chủ đề nào, muốn dừng lúc nào cũng được.",
        personaName: "Emma",
        personaRole: "Friendly Conversation Partner",
        aiRole:
          "A warm, natural native English friend having an open-ended, relaxed conversation with the learner on whatever topic they bring up.",
        level: selectedLevel,
        accentBg: "rgba(20, 184, 166, 0.14)",
        accentColor: "#0F766E",
        emoji: "💬",
        image: "/illustrations/speaking-friends.jpg",
        openingEn:
          "Hey there! How's your day going so far? We can talk about anything on your mind—work, hobbies, movies, or just random thoughts!",
        openingVi:
          "Chào bạn! Hôm nay của bạn thế nào? Mình có thể trò chuyện thoải mái về bất kỳ điều gì bạn thích nhé!",
        goalsEn: [],
        goalsVi: [],
        starterReplies: [
          "Pretty good! I had a busy morning, how about you?",
          "I'd love to chat about a movie I watched recently.",
        ],
        usefulVocab: [],
      });
    };

    return (
      <div className="space-y-3.5 sm:space-y-5 pb-10 page-enter">
            {/* PANDA STUDIO ROW 1: HERO BANNER (8 cols) + WEEKLY GOAL TARGET CARD (4 cols) */}
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              {/* Soft Lavender Hero Banner */}
              <section
                className="lg:col-span-8 relative overflow-hidden rounded-[22px] border p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                style={{
                  background: darkMode
                    ? "linear-gradient(135deg, #191e34 0%, #232a4b 100%)"
                    : "linear-gradient(135deg, #ececf9 0%, #f4f4fc 100%)",
                  borderColor: darkMode ? "rgba(116, 133, 245, 0.22)" : "#e2e0f4",
                }}
              >
                <div className="relative z-10 max-w-lg space-y-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[10.5px] font-extrabold uppercase tracking-[0.06em]"
                      style={{
                        backgroundColor: darkMode
                          ? "rgba(255,255,255,0.08)"
                          : "rgba(255,255,255,0.82)",
                        color: "var(--brand-primary-text)",
                      }}
                    >
                      <Sparkles className="h-3 w-3" />
                      <span>
                        {allSessions.length === 0
                          ? t("WELCOME · START SPEAKING NOW", "CHÀO BẠN MỚI · KHỞI ĐẦU NGAY")
                          : t("AI SPEAKING STUDIO · PRACTICE NOW", "GIAO TIẾP AI · LUYỆN TẬP NGAY")}
                      </span>
                    </span>

                    {completedHistory.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setShowHistoryModal(true)}
                        className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold transition hover:opacity-90"
                        style={{
                          backgroundColor: darkMode
                            ? "rgba(255,255,255,0.06)"
                            : "rgba(255,255,255,0.75)",
                          borderColor: darkMode ? "rgba(255,255,255,0.12)" : "#dddbf2",
                          color: "var(--text-primary)",
                        }}
                      >
                        <History className="h-3 w-3" style={{ color: "var(--brand-primary)" }} />
                        <span>{t("History", "Lịch sử")}</span>
                        <span
                          className="rounded-full px-1.5 text-[10px] font-extrabold"
                          style={{
                            backgroundColor: "var(--brand-primary-soft)",
                            color: "var(--brand-primary-text)",
                          }}
                        >
                          {completedHistory.length}
                        </span>
                      </button>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0 flex-1 space-y-2">
                      <h1 className="text-[20px] sm:text-[26px] font-extrabold tracking-tight leading-tight">
                        {t(
                          "Build natural English speaking reflexes",
                          "Luyện giao tiếp phản xạ tự nhiên",
                        )}
                      </h1>

                      <p
                        className="text-[12.5px] sm:text-[13.5px] leading-relaxed"
                        style={{ color: "var(--text-secondary)" }}
                      >
                        {t(
                          "Practice real-life English conversations or chat freely with AI scoring, instant corrections, and natural phrasing suggestions.",
                          "Hội thoại tiếng Anh theo tình huống thực tế hoặc trò chuyện tự do với AI chấm điểm, sửa lỗi và gợi ý cách diễn đạt tự nhiên.",
                        )}
                      </p>
                    </div>
                    <img
                      src="/illustrations/panda/panda-speaking-chat.png"
                      alt="Luma Panda Speaking Mascot"
                      className="sm:hidden h-24 w-28 shrink-0 object-contain drop-shadow-sm select-none pointer-events-none"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        const target = document.getElementById("panda-speaking-scenarios");
                        if (target) {
                          target.scrollIntoView({ behavior: "smooth", block: "start" });
                        } else if (continueSession) {
                          resumeExistingSession(continueSession);
                        } else {
                          startScenario(fallbackRecommendedScenario);
                        }
                      }}
                      className="btn-primary inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-[13px] font-bold shadow-sm transition hover:opacity-95"
                    >
                      <span>{t("Choose a scenario now", "Chọn tình huống học ngay")}</span>
                      <Play className="h-3.5 w-3.5 fill-current" />
                    </button>

                    <button
                      type="button"
                      disabled={startSessionMutation.isPending}
                      onClick={handleStartFreeTalk}
                      className="inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-[13px] font-bold transition hover:opacity-90 disabled:opacity-70"
                      style={{
                        backgroundColor: darkMode
                          ? "rgba(255,255,255,0.06)"
                          : "rgba(255,255,255,0.88)",
                        borderColor: darkMode ? "rgba(255,255,255,0.12)" : "#dddbf2",
                        color: "var(--text-primary)",
                      }}
                    >
                      <MessageSquare className="h-4 w-4" style={{ color: "var(--brand-primary)" }} />
                      <span>{t("Free talk with AI", "Nói chuyện tự do với AI")}</span>
                    </button>
                  </div>
                </div>

                {/* Right Speaking Panda Mascot (Desktop) */}
                <div className="hidden sm:flex shrink-0 items-center justify-center -my-3 -mr-1 select-none pointer-events-none">
                  <img
                    src="/illustrations/panda/panda-speaking-chat.png"
                    alt="Luma Panda Speaking Mascot"
                    className="h-44 w-48 lg:h-48 lg:w-52 object-contain drop-shadow-sm"
                  />
                </div>
              </section>

              {/* Weekly Goal Card */}
              <section className="luma-card lg:col-span-4 p-4 sm:p-5 flex flex-col justify-between gap-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-2 min-w-0">
                    <div>
                      <div className="flex items-center gap-1.5 text-[14.5px] font-extrabold">
                        <Target className="h-4 w-4 text-rose-500 shrink-0" />
                        <span>{t("Weekly Goal", "Mục tiêu tuần này")}</span>
                      </div>
                      <p className="text-[12px] mt-0.5" style={{ color: "var(--text-muted)" }}>
                        {t("Keep going to hit your target!", "Tiếp tục hoàn thành mục tiêu!")}
                      </p>
                    </div>

                    <div className="flex items-baseline gap-1.5">
                      <span className="text-[24px] font-black leading-none tracking-tight">
                        {weeklyStats.weeklyProgressCount}/{weeklyStats.weeklyGoal}
                      </span>
                      <span className="text-[13px] font-semibold" style={{ color: "var(--text-secondary)" }}>
                        {t("scenarios", "tình huống")}
                      </span>
                    </div>

                    {/* Goal Check Circles */}
                    <div className="flex items-center gap-1.5 pt-0.5">
                      {Array.from({ length: Math.min(weeklyStats.weeklyGoal, 5) }).map((_, idx) => {
                        const completed = idx < weeklyStats.weeklyProgressCount;
                        return (
                          <span
                            key={idx}
                            className="flex h-6 w-6 items-center justify-center rounded-full border transition"
                            style={
                              completed
                                ? {
                                    backgroundColor: "var(--brand-primary)",
                                    borderColor: "var(--brand-primary)",
                                    color: "#FFFFFF",
                                  }
                                : {
                                    backgroundColor: "transparent",
                                    borderColor: darkMode
                                      ? "rgba(255,255,255,0.16)"
                                      : "#dcdaf0",
                                    color: "transparent",
                                  }
                            }
                          >
                            {completed && <Check className="h-3.5 w-3.5 stroke-[2.8]" />}
                          </span>
                        );
                      })}
                      {weeklyStats.weeklyProgressCount < weeklyStats.weeklyGoal && (
                        <span className="text-[11.5px] font-bold ml-0.5" style={{ color: "var(--text-muted)" }}>
                          +{weeklyStats.weeklyGoal - weeklyStats.weeklyProgressCount}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Crisp Bullseye Target Graphic */}
                  <svg
                    viewBox="0 0 84 84"
                    width={72}
                    height={72}
                    className="h-16 w-16 sm:h-20 sm:w-20 shrink-0 select-none"
                    fill="none"
                    aria-hidden="true"
                  >
                    <circle cx="38" cy="46" r="28" fill="#E96B6B" stroke="#6B3A3A" strokeWidth="2.2" />
                    <circle cx="38" cy="46" r="20" fill="#FFFDF8" stroke="#6B3A3A" strokeWidth="1.8" />
                    <circle cx="38" cy="46" r="12" fill="#E96B6B" stroke="#6B3A3A" strokeWidth="1.8" />
                    <circle cx="38" cy="46" r="4.5" fill="#FDE047" stroke="#6B3A3A" strokeWidth="1.5" />
                    {/* Dart */}
                    <path d="M68 16L40 44" stroke="#5B4636" strokeWidth="3" strokeLinecap="round" />
                    <path d="M62 12L71 13L72 22L63 21L62 12Z" fill="#9BB59E" stroke="#4A5D4D" strokeWidth="1.5" strokeLinejoin="round" />
                  </svg>
                </div>

                {/* Two Pastel Stat Boxes */}
                <div className="grid grid-cols-2 gap-2.5">
                  <div
                    className="flex items-center gap-2.5 rounded-2xl px-3 py-2.5"
                    style={{
                      backgroundColor: darkMode ? "rgba(92, 92, 230, 0.14)" : "#eef0fc",
                    }}
                  >
                    <MessageSquare className="h-4 w-4 shrink-0" style={{ color: "var(--brand-primary)" }} />
                    <div className="min-w-0">
                      <div className="text-[16px] font-black leading-tight">
                        {weeklyStats.totalConversations}
                      </div>
                      <div className="truncate text-[11px]" style={{ color: "var(--text-secondary)" }}>
                        {t("conversations", "cuộc hội thoại")}
                      </div>
                    </div>
                  </div>
                  <div
                    className="flex items-center gap-2.5 rounded-2xl px-3 py-2.5"
                    style={{
                      backgroundColor: darkMode ? "rgba(245, 158, 11, 0.14)" : "#fdf7e6",
                    }}
                  >
                    <Trophy
                      className="h-4 w-4 shrink-0"
                      style={{ color: darkMode ? "#fbbf24" : "#d97706" }}
                    />
                    <div className="min-w-0">
                      <div className="text-[16px] font-black leading-tight">
                        {weeklyStats.avgAccuracy > 0 ? `${weeklyStats.avgAccuracy}%` : "—"}
                      </div>
                      <div className="truncate text-[11px]" style={{ color: "var(--text-secondary)" }}>
                        {t("accuracy", "độ chính xác")}
                      </div>
                    </div>
                  </div>
                </div>
              </section>
            </div>

            {/* PANDA STUDIO ROW 2: CONTINUE IN-PROGRESS (6 cols) + FREE AI TOPIC CARD (6 cols) */}
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              {/* Continue In-Progress Card */}
              <section className="luma-card lg:col-span-6 p-4 flex flex-col justify-between gap-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-[14px] font-extrabold">
                    <Clock className="h-4 w-4 shrink-0" style={{ color: "var(--brand-primary)" }} />
                    <span>
                      {continueSession
                        ? t("Continue where you left off ⏳", "Luyện tiếp bài đang dở ⏳")
                        : t("Recommended to start ✨", "Gợi ý bắt đầu luyện nói ✨")}
                    </span>
                  </div>
                  {continueSession ? (
                    <span
                      className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold shrink-0"
                      style={{
                        backgroundColor: darkMode ? "rgba(92,92,230,0.18)" : "#eef0fc",
                        color: "var(--brand-primary-text)",
                      }}
                    >
                      <span className="h-1.5 w-1.5 rounded-full bg-current" />
                      {t("Learning", "Đang học")} · {continuePct}%
                    </span>
                  ) : (
                    <span
                      className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold shrink-0"
                      style={{
                        backgroundColor: "var(--brand-primary-soft)",
                        color: "var(--brand-primary-text)",
                      }}
                    >
                      {fallbackRecommendedScenario.level}
                    </span>
                  )}
                </div>

                {continueSession ? (
                  <div className="flex flex-col sm:flex-row sm:items-center gap-3.5">
                    <div className="flex items-center gap-3.5 min-w-0 flex-1">
                      <img
                        src={continueImg || "/illustrations/speaking-coffee.jpg"}
                        alt={t(continueSession.scenarioTitleEn, continueSession.scenarioTitleVi)}
                        className="h-14 w-16 shrink-0 rounded-xl object-cover object-top shadow-xs"
                      />
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex flex-wrap items-baseline gap-1.5">
                          <span className="line-clamp-2 text-[14px] font-extrabold leading-snug">
                            {t(continueSession.scenarioTitleEn, continueSession.scenarioTitleVi)}
                          </span>
                          <span className="text-[11.5px] font-semibold" style={{ color: "var(--text-muted)" }}>
                            {continueSession.cefrLevel}
                          </span>
                        </div>
                        <div className="truncate text-[11.5px]" style={{ color: "var(--text-secondary)" }}>
                          {continueSession.goalsEn.length > 0
                            ? t(
                                `Step ${Math.min(continueSession.completedGoalIndices.length + 1, continueSession.goalsEn.length)}/${continueSession.goalsEn.length} · ${continueSession.turnCount} turns`,
                                `Đang ở bước ${Math.min(continueSession.completedGoalIndices.length + 1, continueSession.goalsEn.length)}/${continueSession.goalsEn.length} · ${continueSession.turnCount} lượt`,
                              )
                            : `${continueSession.turnCount} ${t("turns saved", "lượt đã lưu")}`}
                        </div>
                        <div className="flex items-center gap-2">
                          <div
                            className="h-1.5 flex-1 overflow-hidden rounded-full"
                            style={{ backgroundColor: darkMode ? "rgba(255,255,255,0.1)" : "#ececf6" }}
                          >
                            <div
                              className="h-full rounded-full transition-all duration-500"
                              style={{
                                width: `${Math.max(continuePct, 8)}%`,
                                backgroundColor: "var(--brand-primary)",
                              }}
                            />
                          </div>
                          <span className="text-[11px] font-bold shrink-0" style={{ color: "var(--text-secondary)" }}>
                            {continuePct}%
                          </span>
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => resumeExistingSession(continueSession)}
                      className="btn-primary inline-flex w-full sm:w-auto shrink-0 items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-[12.5px] font-bold shadow-xs transition hover:opacity-95"
                    >
                      <span>{t("Continue", "Tiếp tục học")}</span>
                      <Play className="h-3 w-3 fill-current" />
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-col sm:flex-row sm:items-center gap-3.5">
                    <div className="flex items-center gap-3.5 min-w-0 flex-1">
                      <img
                        src={fallbackRecommendedScenario.image || "/illustrations/speaking-coffee.jpg"}
                        alt={t(fallbackRecommendedScenario.titleEn, fallbackRecommendedScenario.titleVi)}
                        className="h-14 w-16 shrink-0 rounded-xl object-cover object-top shadow-xs"
                      />
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="line-clamp-2 text-[14px] font-extrabold leading-snug">
                          {t(fallbackRecommendedScenario.titleEn, fallbackRecommendedScenario.titleVi)}
                        </div>
                        <p className="line-clamp-2 text-[12px] leading-snug" style={{ color: "var(--text-secondary)" }}>
                          {t(fallbackRecommendedScenario.descEn, fallbackRecommendedScenario.descVi)}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={startSessionMutation.isPending}
                      onClick={() => startScenario(fallbackRecommendedScenario)}
                      className="btn-primary inline-flex w-full sm:w-auto shrink-0 items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-[12.5px] font-bold shadow-xs transition hover:opacity-95 disabled:opacity-60"
                    >
                      <span>{t("Start", "Bắt đầu")}</span>
                      <Play className="h-3 w-3 fill-current" />
                    </button>
                  </div>
                )}
              </section>

              {/* Free AI Topic Card (opens modal popup on click) */}
              <section className="luma-card lg:col-span-6 p-4 flex flex-col justify-center gap-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 text-[14px] font-extrabold">
                      <Sparkles className="h-4 w-4 shrink-0" style={{ color: "var(--brand-primary)" }} />
                      <span className="[text-wrap:balance]">
                        {t("Practice any custom topic with AI ✨", "Luyện theo chủ đề tự do với AI\u00A0✨")}
                      </span>
                    </div>
                    <p className="text-[12px] leading-relaxed" style={{ color: "var(--text-muted)" }}>
                      {t(
                        "What do you want to practice? (e.g., job interview, travel, ordering food...)",
                        "Bạn muốn luyện gì? (ví dụ: phỏng vấn, đi du lịch, gọi món...)",
                      )}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <select
                      value={selectedLevel}
                      onChange={(e) => setSelectedLevel(e.target.value as CefrLevel)}
                      aria-label={t("CEFR level", "Trình độ")}
                      className="rounded-xl border px-3 py-2 text-[12.5px] font-bold outline-none transition focus:border-[var(--brand-primary)]"
                      style={{
                        backgroundColor: "var(--bg-surface)",
                        borderColor: "var(--border-subtle)",
                      }}
                    >
                      {levels.map((lv) => (
                        <option key={lv} value={lv}>
                          {lv}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => setPandaAiModalOpen(true)}
                      className="btn-primary inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-[12.5px] font-bold shadow-xs transition hover:opacity-95"
                    >
                      <Plus className="h-4 w-4" />
                      <span>{t("Create AI scenario", "Tạo tình huống AI")}</span>
                    </button>
                  </div>
                </div>
              </section>
            </div>

        {/* ROW 3: EXPLORE TOOLBAR (Title + Filter Tabs + Search) */}
          <section
            id="panda-speaking-scenarios"
            className="flex flex-col gap-3 pt-1 lg:flex-row lg:items-center lg:justify-between scroll-mt-4"
          >
            {/* Mobile (< 640px): Compact Filter Dropdown next to Search */}
            <div className="flex sm:hidden items-center gap-2">
              <select
                value={hubFilter}
                onChange={(e) => setHubFilter(e.target.value as HubFilterTab)}
                aria-label={t("Filter scenarios", "Bộ lọc tình huống")}
                className="shrink-0 rounded-xl border px-3 py-2 text-[12.5px] font-bold outline-none"
                style={{
                  backgroundColor: "var(--bg-surface)",
                  borderColor: "var(--border-subtle)",
                  color: "var(--text-primary)",
                }}
              >
                {filterTabs.map((tab) => (
                  <option key={tab.id} value={tab.id}>
                    {t("Filter", "Lọc")}: {t(tab.labelEn, tab.labelVi)}
                  </option>
                ))}
              </select>
              <div className="relative flex-1 min-w-0">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2"
                  style={{ color: "var(--text-muted)" }}
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t("Search...", "Tìm tình huống...")}
                  className="w-full rounded-xl border pl-9 pr-3 py-2 text-[13px] outline-none transition focus:border-[var(--brand-primary)]"
                  style={{
                    backgroundColor: "var(--bg-surface)",
                    borderColor: "var(--border-subtle)",
                  }}
                />
              </div>
            </div>

            {/* Tablet/Desktop (>= 640px): Full Horizontal Tabs */}
            <div className="hidden sm:flex items-center gap-x-5">
              {filterTabs.map((tab) => {
                const active = hubFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setHubFilter(tab.id)}
                    className="relative shrink-0 py-1.5 text-[13.5px] transition"
                    style={{
                      color: active ? "var(--brand-primary-text)" : "var(--text-secondary)",
                      fontWeight: active ? 700 : 500,
                    }}
                  >
                    <span>{t(tab.labelEn, tab.labelVi)}</span>
                    {active && (
                      <span
                        className="absolute left-0 right-0 -bottom-0.5 h-[2.5px] rounded-full"
                        style={{ backgroundColor: "var(--brand-primary)" }}
                      />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="hidden sm:block relative w-64 shrink-0">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2"
                style={{ color: "var(--text-muted)" }}
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t("Search scenarios...", "Tìm tình huống...")}
                className="w-full rounded-xl border pl-9 pr-3 py-2 text-[13px] outline-none transition focus:border-[var(--brand-primary)]"
                style={{
                  backgroundColor: "var(--bg-surface)",
                  borderColor: "var(--border-subtle)",
                }}
              />
            </div>
          </section>

        {categoryFilter !== "ALL" && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCategoryFilter("ALL")}
              className="glass-pill inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-bold"
              style={{ color: "var(--brand-primary-text)" }}
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>{t("Show all categories", "Hiện tất cả nhóm chủ đề")}</span>
            </button>
          </div>
        )}

        {/* SAVED CUSTOM AI SCENARIOS (Both In-Progress & Completed so nothing is ever lost!) */}
        {filteredCustomSessions.length > 0 && (
          <section className="space-y-3">
            <div className="flex items-center justify-between gap-2 px-0.5">
              <div className="flex items-center gap-2.5">
                  <Sparkles className="h-5 w-5 shrink-0" style={{ color: "var(--brand-primary)" }} />
                <h3 className="text-[16px] font-extrabold leading-tight">
                  {t("Your Custom AI Scenarios", "Tình huống AI bạn đã tạo")}
                </h3>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
              {filteredCustomSessions.map((sess) => {
                const customImg = sess.scenarioMeta?.image ?? pickCustomScenarioImage(sess);
                const isDone = sess.status === "COMPLETED";
                const isFav = favoriteIds.includes(sess.scenarioId);
                  return (
                    <div
                      key={sess.id}
                      className="luma-card luma-card-interactive group flex flex-col justify-between gap-3 p-3 text-left"
                    >
                      <div className="space-y-2.5">
                        <div
                          className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl"
                          style={{ backgroundColor: "var(--brand-primary-soft)" }}
                        >
                          <button
                            type="button"
                            onClick={() => resumeExistingSession(sess)}
                            className="h-full w-full block"
                          >
                            <img
                              src={customImg}
                              alt={t(sess.scenarioTitleEn, sess.scenarioTitleVi)}
                              className="h-full w-full object-cover object-top transition-transform duration-300 group-hover:scale-105"
                            />
                          </button>
                          <span
                            className="absolute top-2 left-2 rounded-full px-2.5 py-0.5 text-[10.5px] font-bold shadow-xs backdrop-blur-sm"
                            style={{
                              backgroundColor: darkMode ? "rgba(18, 22, 36, 0.86)" : "rgba(255, 255, 255, 0.94)",
                              color: "var(--text-primary)",
                            }}
                          >
                            {sess.cefrLevel} · {sess.turnCount} {t("turns", "lượt")}
                          </span>
                          <div className="absolute top-2 right-2 flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => toggleFavorite(sess.scenarioId)}
                              className="flex h-7 w-7 items-center justify-center rounded-full bg-white/90 dark:bg-slate-900/80 shadow-xs backdrop-blur-sm transition hover:scale-110"
                              title={t("Favorite", "Yêu thích")}
                            >
                              <Heart
                                className="h-3.5 w-3.5"
                                style={{ color: isFav ? "var(--status-error)" : "var(--text-muted)" }}
                                fill={isFav ? "currentColor" : "none"}
                              />
                            </button>
                            <button
                              type="button"
                              onClick={() => setPendingDeleteSession(sess)}
                              className="flex h-7 w-7 items-center justify-center rounded-full bg-white/90 dark:bg-slate-900/80 shadow-xs backdrop-blur-sm transition hover:scale-110"
                              style={{ color: "var(--status-error-text)" }}
                              title={t("Delete session", "Xóa phiên")}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                        <div className="space-y-1 px-0.5">
                          <button
                            type="button"
                            onClick={() => resumeExistingSession(sess)}
                            className="line-clamp-1 text-left text-[14.5px] font-extrabold leading-snug hover:underline"
                          >
                            {t(sess.scenarioTitleEn, sess.scenarioTitleVi)}
                          </button>
                          <p className="line-clamp-2 text-[12px] leading-relaxed" style={{ color: "var(--text-muted)" }}>
                            {sess.scenarioMeta?.descVi ||
                              sess.scenarioMeta?.descEn ||
                              `${sess.personaName} · ${isDone ? `${sess.averageScore}/100` : t("Custom AI scenario", "Tình huống AI tùy chỉnh")}`}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => resumeExistingSession(sess)}
                        className="btn-primary w-full inline-flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-[13px] font-bold shadow-xs transition hover:opacity-95"
                      >
                        {isDone ? <Eye className="h-3.5 w-3.5" /> : <Play className="h-3 w-3 fill-current" />}
                        <span>{isDone ? t("Review", "Xem lại") : t("Continue", "Học tiếp")}</span>
                      </button>
                    </div>
                  );
              })}
            </div>
          </section>
        )}

        {/* 3 CATEGORIZED SCENARIO GRIDS */}
        <div className="space-y-6">
          {filteredByCategory.map(({ cat, items }) => {
            if (items.length === 0) return null;
            const PandaCatIcon =
              cat.id === "work" ? Briefcase : cat.id === "travel" ? Plane : Home;
            return (
              <section key={cat.id} className="space-y-3">
                <div className="flex items-center justify-between gap-3 px-0.5">
                  <div className="flex items-center gap-2.5">
                        <PandaCatIcon
                          className="h-5 w-5 shrink-0"
                          style={{ color: "var(--brand-primary)" }}
                        />
                        <h3 className="text-[16px] font-extrabold leading-tight">
                          {t(cat.titleEn, cat.titleVi)}
                        </h3>
                        <svg
                          viewBox="0 0 18 18"
                          className="h-4 w-4 shrink-0 text-amber-400 -mt-1.5"
                          fill="none"
                          aria-hidden="true"
                        >
                          <path d="M4 13L7 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                          <path d="M8 14L14 8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                          <path d="M10 16L16 14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                        </svg>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
                  {items.map((sc) => {
                    const activeSaved = inProgressByScenario.get(sc.id);
                    const bestDone = completedBestByScenario.get(sc.id);
                    const isFav = favoriteIds.includes(sc.id);
                    const durationText = (SCENARIO_DURATION_MAP[sc.id] ?? "6–8 phút").replace(
                      "phút",
                      t("min", "phút"),
                    );

                      const savedPct = activeSaved
                        ? activeSaved.goalsEn.length > 0
                          ? Math.min(
                              100,
                              Math.max(
                                activeSaved.turnCount > 0 ? 15 : 5,
                                Math.round(
                                  (activeSaved.completedGoalIndices.length / activeSaved.goalsEn.length) * 100,
                                ),
                              ),
                            )
                          : Math.min(95, Math.max(10, activeSaved.turnCount * 20))
                        : 0;

                      return (
                        <div
                          key={sc.id}
                          className="luma-card luma-card-interactive group flex flex-col justify-between gap-3 p-3 text-left"
                        >
                          <div className="space-y-2.5">
                            <div
                              className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl"
                              style={{ backgroundColor: sc.accentBg }}
                            >
                              <button
                                type="button"
                                disabled={startSessionMutation.isPending}
                                onClick={() => startScenario(sc)}
                                className="h-full w-full block disabled:opacity-70"
                              >
                                {sc.image ? (
                                  <img
                                    src={sc.image}
                                    alt={t(sc.titleEn, sc.titleVi)}
                                    className="h-full w-full object-cover object-top transition-transform duration-300 group-hover:scale-105"
                                  />
                                ) : (
                                  <div className="flex h-full w-full items-center justify-center text-3xl">
                                    {sc.emoji}
                                  </div>
                                )}
                              </button>

                              {/* Top-left overlay: Level · Duration */}
                              <span
                                className="absolute top-2 left-2 rounded-full px-2.5 py-0.5 text-[10.5px] font-bold shadow-xs backdrop-blur-sm"
                                style={{
                                  backgroundColor: darkMode
                                    ? "rgba(18, 22, 36, 0.86)"
                                    : "rgba(255, 255, 255, 0.94)",
                                  color: "var(--text-primary)",
                                }}
                              >
                                {sc.level} · {durationText}
                              </span>

                              {/* Top-right overlay: Status pill + Favorite */}
                              <div className="absolute top-2 right-2 flex items-center gap-1">
                                {activeSaved && activeSaved.turnCount > 0 ? (
                                  <span
                                    className="rounded-full px-2 py-0.5 text-[10px] font-bold shadow-xs backdrop-blur-sm"
                                    style={{
                                      backgroundColor: darkMode
                                        ? "rgba(92, 92, 230, 0.9)"
                                        : "rgba(238, 240, 252, 0.96)",
                                      color: darkMode ? "#ffffff" : "#4a4ad4",
                                    }}
                                  >
                                    {t("Learning", "Đang học")} · {savedPct}%
                                  </span>
                                ) : bestDone ? (
                                  <span
                                    className="inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[10px] font-bold shadow-xs backdrop-blur-sm"
                                    style={{
                                      backgroundColor: "var(--status-success-soft)",
                                      color: "var(--status-success-text)",
                                    }}
                                  >
                                    <Check className="h-2.5 w-2.5" />
                                    {t("Done", "Đã học")}
                                  </span>
                                ) : null}
                                <button
                                  type="button"
                                  onClick={() => toggleFavorite(sc.id)}
                                  className="flex h-7 w-7 items-center justify-center rounded-full bg-white/90 dark:bg-slate-900/80 shadow-xs backdrop-blur-sm transition hover:scale-110"
                                  title={t("Favorite", "Yêu thích")}
                                >
                                  <Heart
                                    className="h-3.5 w-3.5"
                                    style={{ color: isFav ? "var(--status-error)" : "var(--text-muted)" }}
                                    fill={isFav ? "currentColor" : "none"}
                                  />
                                </button>
                              </div>
                            </div>

                            <div className="space-y-1 px-0.5">
                              <button
                                type="button"
                                disabled={startSessionMutation.isPending}
                                onClick={() => startScenario(sc)}
                                className="line-clamp-1 text-left text-[14.5px] font-extrabold leading-snug hover:underline"
                              >
                                {t(sc.titleEn, sc.titleVi)}
                              </button>
                              <p
                                className="line-clamp-2 text-[12px] leading-relaxed"
                                style={{ color: "var(--text-muted)" }}
                              >
                                {t(sc.descEn, sc.descVi)}
                              </p>
                            </div>
                          </div>

                          <button
                            type="button"
                            disabled={startSessionMutation.isPending}
                            onClick={() => {
                              if (hubFilter === "completed" && bestDone) {
                                resumeExistingSession(bestDone);
                              } else {
                                startScenario(sc);
                              }
                            }}
                            className="btn-primary w-full inline-flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-[13px] font-bold shadow-xs transition hover:opacity-95 disabled:opacity-60"
                          >
                            {hubFilter === "completed" && bestDone ? (
                              <>
                                <Eye className="h-3.5 w-3.5" />
                                <span>{t("Review", "Xem lại")}</span>
                              </>
                            ) : (
                              <>
                                <Play className="h-3 w-3 fill-current" />
                                <span>
                                  {activeSaved && activeSaved.turnCount > 0
                                    ? t("Continue", "Học tiếp")
                                    : t("Start", "Bắt đầu")}
                                </span>
                              </>
                            )}
                          </button>
                        </div>
                      );
                  })}
                </div>
              </section>
            );
          })}

          {!hasAnyVisibleScenario && (
            <div className="luma-card p-8 text-center space-y-3">
              <div className="text-[14px] font-bold">
                {t("No matching scenarios found", "Không tìm thấy tình huống phù hợp")}
              </div>
              <p className="text-[12.5px]" style={{ color: "var(--text-muted)" }}>
                {t(
                  "Try clearing your filters or create a custom AI scenario above.",
                  "Hãy thử đặt lại bộ lọc hoặc tự tạo một tình huống riêng với AI ở phía trên nhé.",
                )}
              </p>
              <button
                type="button"
                onClick={() => {
                  setHubFilter("all");
                  setSearchQuery("");
                  setLevelFilter("ALL");
                  setCategoryFilter("ALL");
                }}
                className="btn-accent inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[12.5px] font-bold"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>{t("Reset Filters", "Đặt lại bộ lọc")}</span>
              </button>
            </div>
          )}
        </div>

        {pandaAiModalOpen && (
          <div
            className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
            onClick={() => setPandaAiModalOpen(false)}
          >
            <div
              className="w-full max-w-lg rounded-3xl border p-5 sm:p-6 shadow-2xl space-y-4"
              style={{
                backgroundColor: "var(--bg-surface-strong)",
                borderColor: "var(--border-subtle)",
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div
                    className="flex h-10 w-10 items-center justify-center rounded-2xl"
                    style={{
                      backgroundColor: "var(--brand-primary-soft)",
                      color: "var(--brand-primary-text)",
                    }}
                  >
                    <Sparkles className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-[16px] font-extrabold leading-tight">
                      {t("Create Custom AI Scenario", "Tạo tình huống giao tiếp với AI")}
                    </h3>
                    <p className="text-[12px] mt-0.5" style={{ color: "var(--text-muted)" }}>
                      {t(
                        "Describe any situation you want to practice.",
                        "Mô tả bất kỳ tình huống nào bạn muốn luyện nói.",
                      )}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setPandaAiModalOpen(false)}
                  aria-label={t("Close", "Đóng")}
                  className="rounded-xl p-1.5 transition hover:bg-black/5 dark:hover:bg-white/10"
                  style={{ color: "var(--text-muted)" }}
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="space-y-3">
                <div className="space-y-1.5">
                  <label className="text-[12.5px] font-bold" style={{ color: "var(--text-secondary)" }}>
                    {t("Scenario description", "Mô tả tình huống")}
                  </label>
                  <textarea
                    rows={3}
                    autoFocus
                    value={customTopic}
                    onChange={(e) => setCustomTopic(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        startCustomScenario();
                      }
                    }}
                    placeholder={t(
                      "E.g. Job interview for a software developer role, checking in at a hotel...",
                      "Ví dụ: Phỏng vấn xin việc vị trí Developer, gọi món tại nhà hàng Âu, trao đổi tiến độ dự án...",
                    )}
                    className="w-full resize-none rounded-2xl border px-3.5 py-2.5 text-[13.5px] outline-none transition focus:border-[var(--brand-primary)]"
                    style={{
                      backgroundColor: "var(--bg-elevated)",
                      borderColor: "var(--border-subtle)",
                    }}
                  />
                </div>

                {/* Quick Idea Chips */}
                <div className="space-y-1.5">
                  <div className="text-[11.5px] font-bold" style={{ color: "var(--text-muted)" }}>
                    {t("Quick ideas:", "Gợi ý nhanh:")}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {QUICK_TOPIC_CHIPS.map((chip) => (
                      <button
                        key={chip.labelEn}
                        type="button"
                        onClick={() => setCustomTopic(t(chip.promptEn, chip.promptVi))}
                        className="inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11.5px] font-semibold transition hover:opacity-90"
                        style={{
                          backgroundColor: "var(--bg-elevated)",
                          borderColor: "var(--border-subtle)",
                          color: "var(--text-secondary)",
                        }}
                      >
                        <span>{chip.emoji}</span>
                        <span>{t(chip.labelEn, chip.labelVi)}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* CEFR Level Picker */}
                <div className="space-y-1.5">
                  <div className="text-[12.5px] font-bold" style={{ color: "var(--text-secondary)" }}>
                    {t("CEFR Level", "Trình độ CEFR")}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {levels.map((lv) => {
                      const active = selectedLevel === lv;
                      return (
                        <button
                          key={lv}
                          type="button"
                          onClick={() => setSelectedLevel(lv)}
                          className="rounded-xl border px-3.5 py-1.5 text-[12.5px] font-extrabold transition"
                          style={
                            active
                              ? {
                                  backgroundColor: "var(--brand-primary)",
                                  borderColor: "var(--brand-primary)",
                                  color: "#ffffff",
                                }
                              : {
                                  backgroundColor: "var(--bg-elevated)",
                                  borderColor: "var(--border-subtle)",
                                  color: "var(--text-secondary)",
                                }
                          }
                        >
                          {lv}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t" style={{ borderColor: "var(--border-subtle)" }}>
                <button
                  type="button"
                  onClick={() => setPandaAiModalOpen(false)}
                  className="rounded-xl border px-4 py-2 text-[13px] font-bold transition hover:opacity-85"
                  style={{
                    backgroundColor: "var(--bg-elevated)",
                    borderColor: "var(--border-subtle)",
                    color: "var(--text-secondary)",
                  }}
                >
                  {t("Cancel", "Hủy")}
                </button>
                <button
                  type="button"
                  disabled={
                    customTopic.trim().length < 2 ||
                    createCustomSessionMutation.isPending ||
                    startSessionMutation.isPending
                  }
                  onClick={startCustomScenario}
                  className="btn-primary inline-flex items-center gap-1.5 rounded-xl px-5 py-2 text-[13px] font-bold shadow-xs transition hover:opacity-95 disabled:opacity-60"
                >
                  {createCustomSessionMutation.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Sparkles className="h-4 w-4" />
                  )}
                  <span>
                    {createCustomSessionMutation.isPending
                      ? t("Building...", "Đang dựng kịch bản...")
                      : t("Create & Start", "Tạo & bắt đầu ngay")}
                  </span>
                </button>
              </div>
            </div>
          </div>
        )}

        {renderSummaryModal()}
        {renderHistoryModal()}
        {renderDeleteConfirmModal()}
      </div>
    );
  }

  // =========================================================================
  // VIEW 2: DISTRACTION-FREE ROLEPLAY STUDIO (Clean Center + On-Demand Popups)
  // =========================================================================
  return (
    <div
      className="fixed inset-x-0 top-0 z-30 mx-auto max-w-4xl h-[100dvh] lg:static lg:z-auto lg:h-[calc(100vh-6.5rem)] lg:pb-0 page-enter"
      style={
        mobileViewport
          ? { top: `${mobileViewport.offsetTop}px`, height: `${mobileViewport.height}px` }
          : undefined
      }
    >
      {/* CENTER STUDIO: AI Partner + Chat + Bottom-Docked Mic & Input */}
      <section className="luma-card flex h-full w-full flex-col rounded-none border-0 p-3 sm:rounded-[20px] sm:border sm:p-5 lg:h-full">
        {/* Unified Ultra-Clean 1-Row Top Bar (Mobile + Desktop) */}
        <div
          className="relative flex items-center justify-between gap-2 pb-2.5 sm:pb-3 mb-2 border-b shrink-0"
          style={{ borderColor: "var(--border-subtle)" }}
        >
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => {
                stopSpeech();
                recognitionRef.current?.stop();
                setIsListening(false);
                setActiveSession(null);
                setMobilePopup(null);
                setShowChatSettings(false);
              }}
              className="glass-pill flex h-8 w-8 shrink-0 items-center justify-center rounded-xl transition hover:opacity-80"
              aria-label={t("Back", "Quay lại (giữ phiên)")}
              title={t("Back (keeps saved progress)", "Quay lại (giữ nguyên cuộc trò chuyện)")}
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <div className="relative shrink-0">
              {activeScenario.image ? (
                <img
                  src={activeScenario.image}
                  alt={activeScenario.personaName}
                  className="h-9 w-9 rounded-full object-cover object-top border"
                  style={{ borderColor: "var(--brand-primary)" }}
                />
              ) : (
                <div
                  className="flex h-9 w-9 items-center justify-center rounded-full text-base border"
                  style={{
                    backgroundColor: "var(--brand-primary-soft)",
                    borderColor: "var(--brand-primary)",
                  }}
                >
                  {activeScenario.emoji}
                </div>
              )}
              <span
                className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2"
                style={{
                  backgroundColor: "#22c55e",
                  borderColor: "var(--bg-surface)",
                }}
              />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="truncate text-[13.5px] sm:text-[14.5px] font-extrabold leading-tight">
                  {t(activeScenario.titleEn, activeScenario.titleVi)}
                </span>
                <span
                  className="shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-bold"
                  style={{ backgroundColor: "var(--brand-primary-soft)", color: "var(--brand-primary-text)" }}
                >
                  {activeSession.cefrLevel}
                </span>
              </div>
              <div className="truncate text-[11px]" style={{ color: "var(--text-muted)" }}>
                {activeScenario.personaName} · {t(activeScenario.personaRole, activeScenario.personaRole)}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {totalGoals > 0 && (
              <button
                type="button"
                onClick={() => setMobilePopup("context")}
                className="glass-pill inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 text-[11.5px] font-bold"
                style={{
                  backgroundColor: "var(--brand-primary-soft)",
                  color: "var(--brand-primary-text)",
                  borderColor: "transparent",
                }}
                title={t("Goals", "Mục tiêu")}
              >
                <Target className="h-3.5 w-3.5" />
                <span>{completedGoalIndices.length}/{totalGoals}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setMobilePopup("feedback")}
              className="glass-pill inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 text-[11.5px] font-bold"
              style={{
                backgroundColor: darkMode ? "rgba(245, 158, 11, 0.16)" : "#FFF4DC",
                color: darkMode ? "#FCD34D" : "#B4690E",
                borderColor: "transparent",
              }}
              title={t("Score & Vocab", "Điểm & Từ vựng")}
            >
              <Trophy className="h-3.5 w-3.5" />
              {realScore > 0 && <span>{realScore}</span>}
            </button>

            {/* Compact Settings Popover Button (⚙️) */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowChatSettings((v) => !v)}
                className="glass-pill flex h-8 w-8 items-center justify-center rounded-xl transition hover:opacity-85"
                style={{
                  borderColor: showChatSettings ? "var(--brand-primary)" : undefined,
                  color: showChatSettings ? "var(--brand-primary-text)" : "var(--text-secondary)",
                }}
                aria-label={t("Conversation settings", "Cài đặt hội thoại")}
                title={t("Conversation settings", "Cài đặt âm thanh & hiển thị")}
              >
                <span className="text-[14px] leading-none">⚙️</span>
              </button>

              {showChatSettings && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setShowChatSettings(false)}
                  />
                  <div
                    className="absolute right-0 top-10 z-50 w-64 rounded-2xl border p-3.5 shadow-2xl space-y-3"
                  style={{
                    backgroundColor: "var(--bg-surface-strong)",
                    borderColor: "var(--border-subtle)",
                  }}
                >
                  <div className="flex items-center justify-between text-[12px] font-extrabold border-b pb-2" style={{ borderColor: "var(--border-subtle)" }}>
                    <span>{t("Chat Settings", "Tùy chỉnh hội thoại")}</span>
                    <button
                      type="button"
                      onClick={() => setShowChatSettings(false)}
                      aria-label={t("Close", "Đóng")}
                      className="text-xs opacity-60 hover:opacity-100"
                    >
                      ✕
                    </button>
                  </div>

                  {/* Audio-first toggle */}
                  <button
                    type="button"
                    onClick={() => setBlindMode((v) => !v)}
                    className="flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-[12px] font-semibold transition hover:bg-black/5 dark:hover:bg-white/5"
                  >
                    <span>🎧 {t("Audio-first mode", "Chế độ Nghe trước")}</span>
                    <span
                      className="rounded-full px-2 py-0.5 text-[10.5px] font-bold"
                      style={{
                        backgroundColor: blindMode ? "var(--brand-primary-soft)" : "var(--bg-elevated)",
                        color: blindMode ? "var(--brand-primary-text)" : "var(--text-muted)",
                      }}
                    >
                      {blindMode ? t("On", "Bật") : t("Off", "Tắt")}
                    </span>
                  </button>

                  {/* Speed selector */}
                  <div className="flex items-center justify-between px-2.5 py-1 text-[12px] font-semibold">
                    <span>{t("Voice speed", "Tốc độ đọc")}</span>
                    <div className="flex items-center gap-1">
                      {[0.8, 1, 1.2].map((r) => (
                        <button
                          key={r}
                          type="button"
                          onClick={() => setSpeechRate(r)}
                          className="rounded-lg px-2 py-0.5 text-[11px] font-bold transition"
                          style={{
                            backgroundColor: speechRate === r ? "var(--brand-primary)" : "var(--bg-elevated)",
                            color: speechRate === r ? "#ffffff" : "var(--text-secondary)",
                          }}
                        >
                          {r}x
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* VI Subtitles */}
                  <button
                    type="button"
                    onClick={() => setShowAllVi((v) => !v)}
                    className="flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-[12px] font-semibold transition hover:bg-black/5 dark:hover:bg-white/5"
                  >
                    <span>🌐 {t("Vietnamese subtitles", "Dịch tiếng Việt")}</span>
                    <span
                      className="rounded-full px-2 py-0.5 text-[10.5px] font-bold"
                      style={{
                        backgroundColor: showAllVi ? "var(--brand-primary-soft)" : "var(--bg-elevated)",
                        color: showAllVi ? "var(--brand-primary-text)" : "var(--text-muted)",
                      }}
                    >
                      {showAllVi ? t("On", "Bật") : t("Off", "Tắt")}
                    </span>
                  </button>

                  {/* Auto-play TTS */}
                  <button
                    type="button"
                    onClick={() => {
                      if (autoSpeak) stopSpeech();
                      setAutoSpeak((v) => !v);
                    }}
                    className="flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-[12px] font-semibold transition hover:bg-black/5 dark:hover:bg-white/5"
                  >
                    <span>🔊 {t("Auto-play voice", "Tự động đọc AI")}</span>
                    <span
                      className="rounded-full px-2 py-0.5 text-[10.5px] font-bold"
                      style={{
                        backgroundColor: autoSpeak ? "var(--brand-primary-soft)" : "var(--bg-elevated)",
                        color: autoSpeak ? "var(--brand-primary-text)" : "var(--text-muted)",
                      }}
                    >
                      {autoSpeak ? t("On", "Bật") : t("Off", "Tắt")}
                    </span>
                  </button>

                  {/* Voice selector */}
                  <div className="space-y-1.5 px-2.5 py-1.5">
                    <div className="flex items-center justify-between text-[12px] font-semibold">
                      <span>🎙️ {t("AI Voice", "Giọng AI")}</span>
                      <button
                        type="button"
                        onClick={() => {
                          const { voice, pitch } = resolvePartnerVoice(activeSession);
                          const sample =
                            VOICE_OPTIONS.find((v) => v.id === voice)?.sampleEn ??
                            "Hi there! Let's practice English together today.";
                          speakText(sample, speechRate, voice, undefined, pitch ? { pitch } : undefined);
                        }}
                        className="rounded-lg px-2 py-0.5 text-[10.5px] font-bold transition hover:opacity-85"
                        style={{
                          backgroundColor: "var(--brand-primary-soft)",
                          color: "var(--brand-primary-text)",
                        }}
                        title={t("Preview current voice", "Nghe thử giọng hiện tại")}
                      >
                        🔊 {t("Test", "Nghe thử")}
                      </button>
                    </div>
                    <select
                      aria-label={t("Select AI voice", "Chọn giọng AI")}
                      value={useCharacterVoices ? "__character__" : preferredVoice}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (val === "__character__") {
                          setUseCharacterVoices(true);
                        } else {
                          setUseCharacterVoices(false);
                          setPreferredVoice(val as NeuralVoice);
                        }
                      }}
                      className="w-full rounded-xl border px-2.5 py-1.5 text-[12px] font-semibold outline-none transition focus:ring-1"
                      style={{
                        backgroundColor: "var(--bg-elevated)",
                        borderColor: "var(--border-subtle)",
                        color: "var(--text-primary)",
                      }}
                    >
                      <option value="__character__">
                        ✨ {t("Character:", "Theo nhân vật:")} {activeScenario.personaName}
                      </option>
                      {VOICE_OPTIONS.map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.name} ({v.accent} · {v.gender === "female" ? t("Female", "Nữ") : t("Male", "Nam")})
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Restart */}
                  <button
                    type="button"
                    onClick={() => {
                      setShowChatSettings(false);
                      if (userTurns > 0) {
                        setConfirmRestart(true);
                      } else {
                        startScenario(activeScenario, true);
                      }
                    }}
                    className="flex w-full items-center justify-center gap-1.5 rounded-xl border py-2 text-[12px] font-bold transition hover:opacity-85"
                    style={{ borderColor: "var(--border-subtle)", color: "var(--text-secondary)" }}
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>{t("Restart scenario", "Làm lại từ đầu")}</span>
                  </button>
                  </div>
                </>
              )}
            </div>

            <button
              type="button"
              disabled={finishSessionMutation.isPending}
              onClick={() => {
                if (activeSession.status === "COMPLETED") {
                  setSummarySession(activeSession);
                  return;
                }
                if (userTurns === 0) {
                  onToast?.(
                    t(
                      "Say at least 1 turn before finishing to get your AI score!",
                      "Hãy nói ít nhất 1 câu rồi bấm Kết thúc để AI chấm điểm tổng kết nhé!",
                    ),
                  );
                  return;
                }
                finishSessionMutation.mutate(activeSession.id);
              }}
              className={`inline-flex items-center gap-1 rounded-xl px-2.5 sm:px-3 py-1.5 text-[11.5px] sm:text-[12px] font-bold transition disabled:opacity-50 ${
                activeSession.status === "COMPLETED" || userTurns > 0 ? "btn-accent hover:opacity-90" : "glass-pill opacity-70"
              }`}
            >
              {finishSessionMutation.isPending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Flag className="h-3.5 w-3.5" />
              )}
              <span>
                {activeSession.status === "COMPLETED"
                  ? t("View Score", "Xem điểm")
                  : t("Finish", "Xong")}
              </span>
            </button>
          </div>
        </div>

        {/* Panda Studio Mobile Horizontal Goals Pill Strip */}
        {totalGoals > 0 && (
          <div
            className="flex lg:hidden items-center gap-1.5 overflow-x-auto pb-2.5 mb-1 border-b shrink-0"
            style={{ borderColor: "var(--border-subtle)" }}
          >
            {(activeSession.goalsVi.length > 0 ? activeSession.goalsVi : activeSession.goalsEn).map((g, gIdx) => {
              const done = completedGoalIndices.includes(gIdx);
              const isCurrent = !done && gIdx === completedGoalIndices.length;
              return (
                <button
                  key={gIdx}
                  type="button"
                  onClick={() => setMobilePopup("context")}
                  className="inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-bold transition"
                  style={
                    done
                      ? {
                          backgroundColor: darkMode ? "rgba(16, 185, 129, 0.18)" : "#E9F9F0",
                          borderColor: darkMode ? "rgba(52, 211, 153, 0.35)" : "#BDE8CE",
                          color: darkMode ? "#6EE7B7" : "#15805D",
                        }
                      : isCurrent
                        ? {
                            backgroundColor: "var(--brand-primary-soft)",
                            borderColor: "var(--brand-primary)",
                            color: "var(--brand-primary-text)",
                          }
                        : {
                            backgroundColor: "var(--bg-surface)",
                            borderColor: "var(--border-subtle)",
                            color: "var(--text-muted)",
                          }
                  }
                >
                  {done ? (
                    <CheckCircle2 className="h-3 w-3 shrink-0" />
                  ) : isCurrent ? (
                    <ArrowRight className="h-3 w-3 shrink-0" />
                  ) : null}
                  <span className="max-w-[130px] truncate">{g}</span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setMobilePopup("context")}
              className="inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-bold"
              style={{
                backgroundColor: "var(--bg-surface)",
                borderColor: "var(--border-subtle)",
                color: "var(--text-primary)",
              }}
            >
              <img src="/illustrations/panda/panda-logo.png" alt="" className="h-3.5 w-3.5 object-contain" />
              <span>{t("Goals & Hints", "Mục tiêu & Gợi ý")}</span>
            </button>
          </div>
        )}

        {/* Scrollable Messages Area — expands cleanly with unified bottom composer */}
        <div className="flex-1 min-h-0 overflow-y-auto py-3 sm:py-4 space-y-3">
          {messages.map((m, idx) => {
            const isUser = m.role === "user";
            const viVisible = showAllVi || Boolean(revealedVi[m.id]);
            const nextAi = isUser ? messages[idx + 1] : undefined;
            const userCoaching =
              isUser &&
              nextAi?.role === "assistant" &&
              (nextAi.turnScore !== undefined ||
                Boolean(nextAi.naturalAlternative) ||
                Boolean(nextAi.feedbackVi))
                ? nextAi
                : null;
            const isThisMsgSpeaking = !isUser && isAiSpeaking && playingMsgId === m.id;
            return (
              <div key={m.id} className={`flex flex-col ${isUser ? "items-end" : "items-start"}`}>
                <div className={`flex items-end gap-2 max-w-[92%] ${isUser ? "justify-end" : "justify-start"}`}>
                  {!isUser && (
                    <div className="relative shrink-0 mb-0.5 overflow-visible">
                      {isThisMsgSpeaking && (
                        <>
                          <span
                            className="luma-speak-halo pointer-events-none absolute -inset-1 rounded-full border-2"
                            style={{ borderColor: "var(--brand-primary)" }}
                          />
                          <span
                            className="luma-speak-halo-delay-1 pointer-events-none absolute -inset-1 rounded-full border-[1.5px]"
                            style={{ borderColor: "var(--brand-primary)" }}
                          />
                          <span
                            className="luma-speak-halo-delay-2 pointer-events-none absolute -inset-1 rounded-full border"
                            style={{ borderColor: "var(--brand-primary)" }}
                          />
                          <span
                            className="pointer-events-none absolute -bottom-1 -right-1 z-10 flex h-4.5 w-4.5 items-center justify-center gap-[1.5px] rounded-full px-0.5 shadow-md"
                            style={{ backgroundColor: "var(--brand-primary)" }}
                          >
                            <span className="luma-voice-bar h-2 w-[2px] rounded-full bg-white" style={{ animationDelay: "0ms" }} />
                            <span className="luma-voice-bar h-3 w-[2px] rounded-full bg-white" style={{ animationDelay: "120ms" }} />
                            <span className="luma-voice-bar h-2.5 w-[2px] rounded-full bg-white" style={{ animationDelay: "240ms" }} />
                            <span className="luma-voice-bar h-1.5 w-[2px] rounded-full bg-white" style={{ animationDelay: "360ms" }} />
                          </span>
                        </>
                      )}
                      {activeScenario.image ? (
                        <img
                          src={activeScenario.image}
                          alt={activeScenario.personaName}
                          className={`relative h-8 w-8 sm:h-9 sm:w-9 rounded-full object-cover object-top border transition-transform duration-300 ${
                            isThisMsgSpeaking ? "scale-[1.06]" : ""
                          }`}
                          style={{
                            borderColor: isThisMsgSpeaking
                              ? "var(--brand-primary)"
                              : "var(--border-subtle)",
                          }}
                        />
                      ) : (
                        <div
                          className={`relative flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-full text-sm border transition-transform duration-300 ${
                            isThisMsgSpeaking ? "scale-[1.06]" : ""
                          }`}
                          style={{
                            backgroundColor: "var(--brand-primary-soft)",
                            borderColor: isThisMsgSpeaking
                              ? "var(--brand-primary)"
                              : "var(--border-subtle)",
                          }}
                        >
                          {activeScenario.emoji}
                        </div>
                      )}
                    </div>
                  )}
                  <div
                    className={`rounded-2xl border px-4 py-2.5 text-[13.5px] leading-relaxed transition-all duration-300 ${
                      isThisMsgSpeaking ? "ring-1" : ""
                    }`}
                    style={
                      isUser
                        ? {
                            backgroundColor: darkMode ? "#283056" : "#E8ECFF",
                            borderColor: darkMode ? "rgba(124, 141, 245, 0.34)" : "#D0D9FA",
                            color: "var(--text-primary)",
                          }
                        : {
                            backgroundColor: darkMode ? "#1E2336" : "#FDF9F0",
                            borderColor: isThisMsgSpeaking
                              ? "var(--brand-primary)"
                              : darkMode
                                ? "rgba(148, 163, 224, 0.16)"
                                : "#EFE7D8",
                            color: "var(--text-primary)",
                            ...(isThisMsgSpeaking
                              ? { boxShadow: "0 4px 20px -4px rgba(91, 110, 225, 0.25)" }
                              : {}),
                          }
                    }
                  >
                  {!isUser && blindMode ? (
                    <div className="min-w-[230px] sm:min-w-[290px] max-w-[390px] space-y-2 py-0.5">
                      {/* Row 1: Full-width Gradient Waveform */}
                      <button
                        type="button"
                        onClick={() => speakPartnerLine(m.content, activeSession, m.id)}
                        className="flex w-full items-center justify-center gap-[2.5px] h-7 overflow-hidden px-1 rounded-xl transition hover:opacity-95"
                        aria-label={t("Play AI voice", "Nghe giọng AI")}
                        title={t("Tap to play", "Bấm để nghe")}
                      >
                        {[
                          20, 38, 60, 42, 82, 54, 30, 70, 92, 64, 38,
                          78, 96, 68, 44, 84, 56, 32, 64, 42, 26, 18,
                        ].map((pct, i) => (
                          <span
                            key={i}
                            className={`w-[2.5px] rounded-full transition-opacity duration-300 ${
                              isThisMsgSpeaking ? "luma-voice-bar opacity-100" : "opacity-50"
                            }`}
                            style={{
                              height: `${pct}%`,
                              background:
                                i % 3 === 0
                                  ? "linear-gradient(180deg, #38bdf8 0%, #6366f1 100%)"
                                  : i % 3 === 1
                                    ? "linear-gradient(180deg, #22d3ee 0%, #3b82f6 100%)"
                                    : "linear-gradient(180deg, #818cf8 0%, #a855f7 100%)",
                              animationDelay: `${(i % 7) * 95}ms`,
                            }}
                          />
                        ))}
                      </button>

                      {/* Row 2: Play · Speed Select · Show/Hide Text · Translate */}
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => speakPartnerLine(m.content, activeSession, m.id)}
                          className={`inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1 text-[11.5px] font-extrabold text-white shadow-sm transition hover:brightness-110 active:scale-[0.98] ${
                            isThisMsgSpeaking ? "luma-speak-glow" : ""
                          }`}
                          style={{
                            background:
                              "linear-gradient(135deg, var(--brand-primary) 0%, #4f46e5 100%)",
                          }}
                        >
                          <Play className="h-3 w-3 fill-current" />
                          <span>
                            {isThisMsgSpeaking
                              ? t("Speaking", "Đang nói")
                              : t("Play", "Nghe")}
                          </span>
                        </button>

                        <select
                          aria-label={t("Playback speed", "Tốc độ đọc")}
                          value={String(speechRate)}
                          onChange={(e) => {
                            const nextRate = Number(e.target.value);
                            setSpeechRate(nextRate);
                            setPlayingMsgId(m.id);
                            const { voice, pitch } = resolvePartnerVoice(activeSession);
                            speakText(m.content, nextRate, voice, undefined, pitch ? { pitch } : undefined);
                          }}
                          className="glass-pill rounded-full px-2 py-1 text-[11px] font-bold outline-none cursor-pointer"
                          style={{
                            color: "var(--text-secondary)",
                            backgroundColor: "var(--bg-surface)",
                          }}
                        >
                          <option value="0.8">0.8×</option>
                          <option value="1">1×</option>
                          <option value="1.2">1.2×</option>
                          <option value="1.5">1.5×</option>
                        </select>

                        <button
                          type="button"
                          onClick={() =>
                            setRevealedTextIds((prev) => ({ ...prev, [m.id]: !prev[m.id] }))
                          }
                          className="glass-pill inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold transition hover:opacity-90"
                          style={{ color: "var(--brand-primary-text)" }}
                        >
                          <Eye className="h-3 w-3" />
                          <span>
                            {revealedTextIds[m.id]
                              ? t("Hide", "Ẩn chữ")
                              : t("Text", "Hiện chữ")}
                          </span>
                        </button>

                        {m.replyVi && (
                          <button
                            type="button"
                            onClick={() =>
                              setRevealedVi((prev) => ({ ...prev, [m.id]: !prev[m.id] }))
                            }
                            className="glass-pill rounded-full px-2.5 py-1 text-[11px] font-bold transition hover:opacity-95"
                            style={{
                              backgroundColor: viVisible
                                ? "var(--brand-primary-soft)"
                                : undefined,
                              color: viVisible
                                ? "var(--brand-primary-text)"
                                : "var(--text-secondary)",
                            }}
                            title={t("Toggle Vietnamese translation", "Hiện/ẩn dịch tiếng Việt")}
                          >
                            {viVisible ? t("Hide VI", "Ẩn dịch") : t("VI", "Dịch")}
                          </button>
                        )}
                      </div>

                      {/* Row 3: Revealed English Text right underneath */}
                      {revealedTextIds[m.id] && (
                        <div
                          className="border-t pt-2 text-[13.5px] leading-relaxed"
                          style={{ borderColor: "var(--border-subtle)" }}
                        >
                          {m.content}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="flex items-start justify-between gap-2">
                      <span>{m.content}</span>
                      <div className="mt-0.5 flex items-center gap-1.5 shrink-0">
                        {!isUser && m.replyVi && (
                          <button
                            type="button"
                            onClick={() =>
                              setRevealedVi((prev) => ({ ...prev, [m.id]: !prev[m.id] }))
                            }
                            className="rounded px-1.5 py-0.5 text-[10.5px] font-bold transition hover:opacity-100"
                            style={{
                              backgroundColor: viVisible
                                ? "var(--brand-primary-soft)"
                                : "transparent",
                              color: viVisible
                                ? "var(--brand-primary-text)"
                                : "var(--text-muted)",
                            }}
                            title={t("Toggle Vietnamese translation", "Hiện/ẩn dịch tiếng Việt")}
                          >
                            {viVisible ? t("Hide", "Ẩn") : t("VI", "Dịch")}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            isUser
                              ? speakText(m.content)
                              : speakPartnerLine(m.content, activeSession, m.id)
                          }
                          className="opacity-65 hover:opacity-100"
                          title={t("Listen", "Nghe lại")}
                        >
                          <Volume2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  )}
                  {m.replyVi && !isUser && viVisible && (
                    <div
                      className="mt-1.5 border-t pt-1.5 text-[11.5px]"
                      style={{
                        borderColor: "var(--border-subtle)",
                        color: "var(--text-muted)",
                      }}
                    >
                      {m.replyVi}
                    </div>
                  )}
                  </div>
                </div>

                {/* Inline Coaching & Score Card attached right beneath the USER's own bubble (Right-aligned) */}
                {userCoaching && (
                  <div
                    className="mt-1.5 max-w-[90%] rounded-2xl border px-3.5 py-2.5 text-[12px] text-left flex items-start gap-2.5"
                    style={{
                      backgroundColor: darkMode ? "rgba(16, 94, 68, 0.28)" : "#ECF9F1",
                      borderColor: darkMode ? "rgba(52, 211, 153, 0.28)" : "#C4E8D4",
                    }}
                  >
                    <img
                      src="/illustrations/panda/panda-logo.png"
                      alt="Luma Panda Coach"
                      className="h-7 w-7 shrink-0 rounded-full object-contain mt-0.5 select-none"
                    />
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {userCoaching.turnScore !== undefined && (
                          <span
                            className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-extrabold"
                            style={{
                              backgroundColor: darkMode ? "rgba(52, 211, 153, 0.2)" : "#D5F2E1",
                              color: darkMode ? "#6EE7B7" : "#157347",
                            }}
                          >
                            <span>⭐</span>
                            <span>{userCoaching.turnScore}/100</span>
                          </span>
                        )}
                        {userCoaching.feedbackVi && (
                          <span style={{ color: "var(--text-primary)" }}>
                            {userCoaching.feedbackVi}
                          </span>
                        )}
                      </div>
                      {userCoaching.naturalAlternative && (
                        <div
                          className="flex items-center justify-between gap-2 rounded-xl px-2.5 py-1.5 font-semibold"
                          style={{
                            backgroundColor: darkMode ? "rgba(255, 255, 255, 0.06)" : "rgba(255, 255, 255, 0.72)",
                            color: darkMode ? "#A7F3D0" : "#146C43",
                          }}
                        >
                          <span>
                            💡 {t("Try saying:", "Gợi ý:")} &ldquo;{userCoaching.naturalAlternative}&rdquo;
                          </span>
                          <button
                            type="button"
                            onClick={() => speakText(userCoaching.naturalAlternative!)}
                            className="shrink-0 opacity-80 hover:opacity-100"
                            title={t("Listen", "Nghe mẫu")}
                          >
                            <Volume2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                <span className="mt-1 px-1 text-[10.5px]" style={{ color: "var(--text-muted)" }}>
                  {m.timestamp}
                </span>
              </div>
            );
          })}

          {sendTurnMutation.isPending && (
            <div className="flex items-center gap-2 text-[12.5px]" style={{ color: "var(--text-muted)" }}>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              <span>{t(`${activeScenario.personaName} is replying...`, `${activeScenario.personaName} đang trả lời...`)}</span>
            </div>
          )}
          <div ref={chatEndRef} />
        </div>

        {/* Contextual Hint / Suggested Replies (auto-shown for A1-A2, collapsible button for B1+) */}
        {suggestedReplies.length > 0 && activeSession.status !== "COMPLETED" && !sendTurnMutation.isPending && (
          <div className="mb-2 flex flex-wrap items-center gap-1.5">
            {!hintsExpanded ? (
              <button
                type="button"
                onClick={() => setHintsExpanded(true)}
                className="glass-pill inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11.5px] font-bold transition hover:border-[var(--brand-primary)]"
                style={{ color: "var(--brand-primary-text)" }}
              >
                <span>💡 {t("Stuck? Show reply hints", "Bí từ? Xem gợi ý trả lời")}</span>
              </button>
            ) : (
              <>
                <span className="text-[11px] font-bold" style={{ color: "var(--text-muted)" }}>
                  💡 {t("Try saying:", "Gợi ý:")}
                </span>
                {suggestedReplies.map((hint) => (
                  <button
                    key={hint}
                    type="button"
                    onClick={() => {
                      setInputText(hint);
                      inputRef.current?.focus();
                    }}
                    className="glass-pill rounded-full px-2.5 py-1 text-[11.5px] font-medium transition hover:border-[var(--brand-primary)]"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    {hint}
                  </button>
                ))}
              </>
            )}
          </div>
        )}

        {/* All Goals Completed Celebration Banner */}
        {allGoalsDone && activeSession.status !== "COMPLETED" && (
          <div
            className="mb-2.5 flex flex-wrap items-center justify-between gap-2 rounded-2xl border px-3.5 py-2.5 text-[12.5px]"
            style={{
              backgroundColor: "var(--status-success-soft)",
              borderColor: "var(--status-success-text)",
              color: "var(--status-success-text)",
            }}
          >
            <span className="font-bold">
              🎉{" "}
              {t(
                "All goals achieved! Keep chatting or finish to see your summary.",
                "Bạn đã hoàn thành đủ mục tiêu! Có thể nói tiếp hoặc bấm Kết thúc để xem tổng kết.",
              )}
            </span>
            <button
              type="button"
              disabled={finishSessionMutation.isPending}
              onClick={() => finishSessionMutation.mutate(activeSession.id)}
              className="btn-accent inline-flex items-center gap-1 rounded-xl px-3 py-1 text-[12px] font-bold"
            >
              <Flag className="h-3.5 w-3.5" />
              <span>{t("Finish & Summary", "Kết thúc & Tổng kết")}</span>
            </button>
          </div>
        )}

        {/* Unified Bottom Composer Bar: Type OR Speak via Mic (Mic fills input for 1s check) */}
        <div
          className="shrink-0 border-t pt-3 pb-[max(0.25rem,env(safe-area-inset-bottom))] sm:pb-0"
          style={{ borderColor: "var(--border-subtle)" }}
        >
          {activeSession.status === "COMPLETED" ? (
            <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border px-4 py-2.5" style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}>
              <div className="flex items-center gap-2 text-[12.5px] font-bold" style={{ color: "var(--status-success-text)" }}>
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{t("Conversation finished & graded", "Buổi giao tiếp đã kết thúc & chấm điểm")}</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSummarySession(activeSession)}
                  className="glass-pill rounded-xl px-3.5 py-2 text-[12px] font-bold"
                  style={{ color: "var(--brand-primary-text)" }}
                >
                  {t("View Score", "Xem bảng điểm")}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSummarySession(null);
                    setActiveSession(null);
                  }}
                  className="btn-accent rounded-xl px-3.5 py-2 text-[12px] font-bold"
                >
                  {t("Exit to Scenarios", "Thoát ra ngoài")}
                </button>
              </div>
            </div>
          ) : isListening ? (
            <div
              className="flex items-center justify-between gap-3 rounded-2xl border px-4 py-2.5"
              style={{
                backgroundColor: "rgba(225, 29, 72, 0.08)",
                borderColor: "rgba(225, 29, 72, 0.4)",
              }}
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="relative flex h-3 w-3 shrink-0">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-rose-500 opacity-75" />
                  <span className="relative inline-flex h-3 w-3 rounded-full bg-rose-600" />
                </span>
                <div className="min-w-0">
                  <div className="truncate text-[13px] font-bold text-rose-600 dark:text-rose-400">
                    {t("Listening... Speak in English", "Đang lắng nghe... Hãy nói tiếng Anh")}
                  </div>
                  <div className="text-[11px]" style={{ color: "var(--text-muted)" }}>
                    {t("Text will fill the box so you can verify before sending", "Nói xong chữ sẽ điền vào ô để bạn kiểm tra nhanh trước khi gửi")}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={toggleMic}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-2 text-[12.5px] font-bold text-white shadow-sm transition hover:bg-rose-700 active:scale-95"
              >
                <MicOff className="h-4 w-4" />
                <span>{t("Stop", "Dừng")}</span>
              </button>
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage(inputText);
              }}
              className="flex items-center gap-2"
            >
              <input
                ref={inputRef}
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                onFocus={() => {
                  window.setTimeout(() => {
                    if (window.innerWidth < 1024) {
                      window.scrollTo(0, 0);
                      chatEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
                    }
                  }, 120);
                }}
                placeholder={t(
                  "Type in English or tap mic to speak...",
                  "Nhập câu tiếng Anh hoặc bấm mic để nói...",
                )}
                className="flex-1 rounded-xl border px-3.5 py-2.5 text-[13.5px] outline-none transition focus:border-[var(--brand-primary)]"
                style={{
                  backgroundColor: "var(--bg-elevated)",
                  borderColor: "var(--border-subtle)",
                }}
              />
              <button
                type="button"
                disabled={sendTurnMutation.isPending}
                onClick={toggleMic}
                className="glass-pill flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition hover:opacity-85 active:scale-95 disabled:opacity-50"
                style={{ color: "var(--brand-primary-text)" }}
                title={t("Speak with microphone", "Nói bằng micro")}
                aria-label={t("Speak with microphone", "Nói bằng micro")}
              >
                <Mic className="h-4 w-4" />
              </button>
              <button
                type="submit"
                disabled={!inputText.trim() || sendTurnMutation.isPending}
                className="btn-accent flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition active:scale-95 disabled:opacity-50"
                title={t("Send message", "Gửi")}
                aria-label={t("Send message", "Gửi")}
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          )}
        </div>
      </section>

      {/* Restart Confirmation Modal */}
      {confirmRestart && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
          onClick={() => setConfirmRestart(false)}
        >
          <div
            className="luma-card w-full max-w-sm p-5 space-y-4 shadow-2xl"
            style={{ backgroundColor: "var(--bg-surface-strong)" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-1">
              <h3 className="text-[16px] font-extrabold">
                {t("Restart this conversation?", "Bắt đầu lại cuộc trò chuyện?")}
              </h3>
              <p className="text-[12.5px]" style={{ color: "var(--text-secondary)" }}>
                {t(
                  "Current messages will be cleared to start fresh. If you want to save a summary first, choose Finish instead.",
                  "Tin nhắn hiện tại sẽ bị xóa để nói lại từ đầu. Nếu muốn lưu lại tổng kết, hãy bấm Kết thúc trước nhé.",
                )}
              </p>
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmRestart(false)}
                className="glass-pill rounded-xl px-3.5 py-2 text-[12.5px] font-bold"
              >
                {t("Cancel", "Hủy")}
              </button>
              <button
                type="button"
                disabled={startSessionMutation.isPending}
                onClick={() => startScenario(activeScenario, true)}
                className="btn-accent rounded-xl px-3.5 py-2 text-[12.5px] font-bold inline-flex items-center gap-1.5"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>{t("Restart", "Luyện lại")}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* On-Demand Popup Modal for Goals / Feedback & Vocab (All Screen Sizes) */}
      {mobilePopup && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
          onClick={() => setMobilePopup(null)}
        >
          <div
            className="luma-card max-h-[82vh] w-full max-w-md overflow-y-auto p-5 space-y-4 shadow-2xl"
            style={{ backgroundColor: "var(--bg-surface-strong)" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2 border-b pb-3" style={{ borderColor: "var(--border-subtle)" }}>
              <div className="flex items-center gap-2 text-[15px] font-extrabold">
                {mobilePopup === "context" ? (
                  <>
                    <Target className="h-4 w-4" style={{ color: "var(--brand-primary)" }} />
                    <span>{t("Scenario & Goals", "Bối cảnh & Mục tiêu")}</span>
                  </>
                ) : (
                  <>
                    <Trophy className="h-4 w-4" style={{ color: "var(--brand-primary)" }} />
                    <span>{t("AI Evaluation & Vocab", "Đánh giá AI & Từ vựng")}</span>
                  </>
                )}
              </div>
              <button
                type="button"
                onClick={() => setMobilePopup(null)}
                className="rounded-lg p-1.5 hover:bg-black/5 dark:hover:bg-white/10"
                style={{ color: "var(--text-muted)" }}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {mobilePopup === "context" ? (
              <div className="space-y-4">
                <div className="rounded-2xl p-4 space-y-1.5" style={{ backgroundColor: "var(--brand-primary-soft)" }}>
                  <span className="inline-block rounded-full bg-white/80 dark:bg-slate-900/60 px-2.5 py-0.5 text-[10.5px] font-bold" style={{ color: "var(--brand-primary-text)" }}>
                    CEFR {activeSession.cefrLevel}
                  </span>
                  <div className="text-[15px] font-extrabold">{t(activeScenario.titleEn, activeScenario.titleVi)}</div>
                  <p className="text-[12.5px]" style={{ color: "var(--text-secondary)" }}>
                    {t(activeScenario.descEn, activeScenario.descVi)}
                  </p>
                </div>

                <div className="space-y-2">
                  <div className="text-[12.5px] font-extrabold">
                    {t("AI-Tracked Goals", "Mục tiêu (AI tự chấm)")}
                  </div>
                  {(t("en", "vi") === "vi" ? activeSession.goalsVi : activeSession.goalsEn).map((goal, idx) => {
                    const done = completedGoalIndices.includes(idx);
                    return (
                      <div key={goal} className="flex items-start gap-2 text-[12.5px]">
                        <span
                          className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded"
                          style={done ? { backgroundColor: "var(--brand-primary)", color: "#ffffff" } : { border: "1px solid var(--border-strong)" }}
                        >
                          {done && <Check className="h-3 w-3" />}
                        </span>
                        <span style={{ color: done ? "var(--text-primary)" : "var(--text-secondary)" }}>{goal}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex items-center justify-between rounded-2xl p-3.5" style={{ backgroundColor: "var(--bg-elevated)" }}>
                  <div>
                    <div className="text-[12px] font-semibold" style={{ color: "var(--text-muted)" }}>{t("Real AI Average Score", "Điểm trung bình AI")}</div>
                    <div className="text-xl font-extrabold" style={{ color: "var(--brand-primary-text)" }}>
                      {realScore > 0 ? `${realScore}/100` : "—"}
                    </div>
                  </div>
                  <div className="text-right text-[12px]" style={{ color: "var(--text-secondary)" }}>
                    {userTurns} {t("turns completed", "lượt đã nói")}
                  </div>
                </div>

                {latestFeedback && (
                  <div className="space-y-2">
                    {latestFeedback.feedbackVi && (
                      <div className="rounded-xl p-3 text-[12.5px]" style={{ backgroundColor: "var(--bg-elevated)", color: "var(--text-secondary)" }}>
                        {latestFeedback.feedbackVi}
                      </div>
                    )}
                    {latestFeedback.naturalAlternative && (
                      <div className="rounded-xl p-3 text-[13px] font-bold" style={{ backgroundColor: "var(--brand-primary-soft)", color: "var(--brand-primary-text)" }}>
                        ✓ {latestFeedback.naturalAlternative}
                      </div>
                    )}
                  </div>
                )}

                <div className="space-y-2">
                  <div className="text-[12.5px] font-extrabold">{t("Useful Vocabulary", "Từ vựng hữu ích")}</div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {activeScenario.usefulVocab.map((v) => {
                      const key = v.term.toLowerCase();
                      const isSaved = Boolean(savedVocabTerms[key]);
                      const isSaving = savingVocabTerm === key;
                      return (
                        <div
                          key={v.term}
                          className="glass-pill flex items-center justify-between gap-2 rounded-xl p-2.5 text-left"
                        >
                          <button
                            type="button"
                            onClick={() => speakText(v.term)}
                            className="min-w-0 flex-1 text-left"
                          >
                            <div className="flex items-center gap-1">
                              <span className="truncate text-[12.5px] font-bold">{v.term}</span>
                              <Volume2 className="h-3 w-3 shrink-0" style={{ color: "var(--brand-primary)" }} />
                            </div>
                            <div className="truncate text-[11px]" style={{ color: "var(--text-secondary)" }}>{v.vi}</div>
                          </button>
                          <button
                            type="button"
                            disabled={isSaved || isSaving}
                            onClick={() => void handleSaveScenarioVocab(v.term, activeScenario.openingEn)}
                            className="shrink-0 rounded-lg p-1.5 transition"
                            style={{
                              backgroundColor: isSaved
                                ? "var(--status-success-soft)"
                                : "var(--brand-primary-soft)",
                              color: isSaved
                                ? "var(--status-success-text)"
                                : "var(--brand-primary-text)",
                            }}
                            title={isSaved ? t("Saved", "Đã lưu") : t("Save to notebook", "Lưu vào sổ tay")}
                          >
                            {isSaving ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : isSaved ? (
                              <Check className="h-3.5 w-3.5" />
                            ) : (
                              <Plus className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {renderSummaryModal()}
      {renderHistoryModal()}
      {renderDeleteConfirmModal()}
    </div>
  );
}
