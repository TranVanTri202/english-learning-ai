"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Check,
  CheckCircle2,
  Clock,
  Flag,
  History,
  Languages,
  Loader2,
  Mic,
  MicOff,
  Play,
  Plus,
  RotateCcw,
  Send,
  Sparkles,
  Target,
  Trash2,
  Trophy,
  Volume2,
  X,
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
import { VOICE_OPTIONS, useVoiceStore } from "@/stores/voice-store";
import { LumaRobotMascot } from "@/components/luma-mascot";
import { ClayIcon, type ClayIconName } from "@/components/luma-clay-icons";
import { ConfirmDialog } from "@/components/confirm-dialog";

interface SpeakingScreenProps {
  t: (en: string, vi: string) => string;
  defaultLevel?: CefrLevel;
  onToast?: (msg: string) => void;
  onFocusModeChange?: (focused: boolean) => void;
}

type ScenarioCategory = "daily" | "work" | "travel";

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
  const [activeSession, setActiveSession] = useState<SpeakingSessionDto | null>(null);
  const [pendingDeleteSession, setPendingDeleteSession] =
    useState<SpeakingSessionDto | null>(null);
  const [pendingUserBubble, setPendingUserBubble] = useState<SpeakingChatMessageDto | null>(null);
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
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const preferredVoice = useVoiceStore((s) => s.voice);
  const speechRate = useVoiceStore((s) => s.rate);
  const useCharacterVoices = useVoiceStore((s) => s.useCharacterVoices);
  const setUseCharacterVoices = useVoiceStore((s) => s.setUseCharacterVoices);
  const isAiSpeaking = useVoiceStore((s) => s.isSpeaking);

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

  const customInProgressSessions = useMemo(() => {
    const presetIds = new Set(SCENARIOS.map((s) => s.id));
    return allSessions.filter(
      (s) => s.status === "IN_PROGRESS" && !presetIds.has(s.scenarioId),
    );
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
  ) => {
    const { voice, pitch } = resolvePartnerVoice(session);
    speakText(text, speechRate, voice, undefined, pitch ? { pitch } : undefined);
  };

  useEffect(() => {
    onFocusModeChange?.(Boolean(activeSession));
    return () => onFocusModeChange?.(false);
  }, [activeSession, onFocusModeChange]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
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
      void queryClient.invalidateQueries({ queryKey: ["speaking-sessions"] });

      if (session.turnCount === 0 || vars.forceNew) {
        const opening = session.messages[0]?.content;
        if (autoSpeak && opening) {
          speakPartnerLine(opening, session);
        }
      } else {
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
      void queryClient.invalidateQueries({ queryKey: ["speaking-sessions"] });

      if (res.turnScore >= 75) {
        recordCorrect({ baseXp: 15 });
      }
      if (res.newlyCompletedGoals.length > 0) {
        playSuccessSound();
        const firstIdx = res.newlyCompletedGoals[0]!;
        const goalLabel = res.session.goalsVi[firstIdx] ?? res.session.goalsEn[firstIdx];
        if (goalLabel) {
          onToast?.(`🎯 ${t("Goal achieved", "Đạt mục tiêu")}: ${goalLabel}`);
        }
      }
      if (autoSpeak && res.aiMessage.content) {
        speakPartnerLine(res.aiMessage.content, res.session);
      }
    },
    onError: (err) => {
      setPendingUserBubble(null);
      onToast?.(
        err instanceof Error
          ? err.message
          : t("AI could not respond right now", "AI tạm thời không phản hồi, thử lại nhé"),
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
    setActiveSession(session);
  };

  const createCustomSessionMutation = useMutation({
    mutationFn: (prompt: string) =>
      apiClient.createCustomSpeakingSession({
        prompt,
        cefrLevel: selectedLevel,
      }),
    onSuccess: (session) => {
      stopSpeech();
      recognitionRef.current?.stop();
      setIsListening(false);
      setPendingUserBubble(null);
      setCustomTopic("");
      setActiveSession(session);
      setSummarySession(null);
      setConfirmRestart(false);
      setRevealedVi({});
      setInputText("");
      void queryClient.invalidateQueries({ queryKey: ["speaking-sessions"] });
      onToast?.(
        t(
          `Scenario ready with ${session.personaName}!`,
          `AI đã dựng xong kịch bản cùng ${session.personaName}!`,
        ),
      );
      const opening = session.messages[0]?.content;
      if (autoSpeak && opening) {
        speakPartnerLine(opening, session);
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
          className="luma-card max-h-[86vh] w-full max-w-lg overflow-y-auto p-5 sm:p-6 space-y-5 shadow-2xl"
          style={{ backgroundColor: "var(--bg-surface-strong)" }}
          onClick={(e) => e.stopPropagation()}
        >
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
              className="rounded-lg p-1.5 hover:bg-black/5 dark:hover:bg-white/10"
              style={{ color: "var(--text-muted)" }}
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Key Stats */}
          <div className="grid grid-cols-3 gap-2.5">
            <div className="rounded-2xl p-3 text-center" style={{ backgroundColor: "var(--bg-elevated)" }}>
              <div className="text-[11px] font-semibold" style={{ color: "var(--text-muted)" }}>
                {t("AI Score", "Điểm AI")}
              </div>
              <div className="mt-0.5 text-xl font-extrabold" style={{ color: "var(--brand-primary-text)" }}>
                {summarySession.averageScore > 0 ? `${summarySession.averageScore}` : "—"}
                <span className="text-[11px] font-semibold opacity-70">/100</span>
              </div>
            </div>
            <div className="rounded-2xl p-3 text-center" style={{ backgroundColor: "var(--bg-elevated)" }}>
              <div className="text-[11px] font-semibold" style={{ color: "var(--text-muted)" }}>
                {t("Goals", "Mục tiêu")}
              </div>
              <div className="mt-0.5 text-xl font-extrabold" style={{ color: "var(--status-success-text)" }}>
                {summarySession.completedGoalIndices.length}/{summarySession.goalsEn.length}
              </div>
            </div>
            <div className="rounded-2xl p-3 text-center" style={{ backgroundColor: "var(--bg-elevated)" }}>
              <div className="text-[11px] font-semibold" style={{ color: "var(--text-muted)" }}>
                {t("Turns", "Lượt nói")}
              </div>
              <div className="mt-0.5 text-xl font-extrabold">{summarySession.turnCount}</div>
            </div>
          </div>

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

          {/* Footer Buttons */}
          <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t" style={{ borderColor: "var(--border-subtle)" }}>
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
                      <span>· {sess.turnCount} {t("turns", "lượt")}</span>
                      <span>· {sess.completedGoalIndices.length}/{sess.goalsEn.length} {t("goals", "mục tiêu")}</span>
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
  // VIEW 1: SCENARIO PICKER (With DB Resume Badges & History)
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

    return (
      <div className="space-y-6 pb-10 page-enter">
        {/* Hero + Custom AI Scenario Bar stacked cleanly on Nordic Aurora */}
        <div className="space-y-0">
          {/* Open Hero Header (no bulky card wrapper) */}
          <section className="relative flex flex-col justify-between gap-4 px-1 pt-1 lg:flex-row lg:items-end">
            <div className="max-w-xl space-y-2.5 pb-4">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider"
                  style={{
                    backgroundColor: "var(--brand-primary-soft)",
                    color: "var(--brand-primary-text)",
                  }}
                >
                  <Mic className="h-3.5 w-3.5" />
                  <span>{t("AI Speaking Studio", "Luyện nói AI")}</span>
                </span>
                {completedHistory.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setShowHistoryModal(true)}
                    className="glass-pill inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11.5px] font-bold transition hover:opacity-85"
                    style={{ color: "var(--brand-primary-text)" }}
                  >
                    <History className="h-3.5 w-3.5" />
                    <span>
                      {t("History", "Lịch sử")} ({completedHistory.length})
                    </span>
                  </button>
                )}
              </div>

              <h1 className="text-[24px] font-extrabold tracking-tight sm:text-[28px] leading-tight">
                {t(
                  "Practice Speaking by Scenario",
                  "Luyện giao tiếp theo tình huống",
                )}
              </h1>

              <p className="max-w-lg text-[13.5px]" style={{ color: "var(--text-secondary)" }}>
                {t(
                  "Build natural speaking reflexes with your AI partner. Conversations auto-save to your account.",
                  "Phản xạ tự nhiên với đối tác AI. Mọi cuộc trò chuyện đều tự lưu vào tài khoản để học tiếp bất cứ lúc nào.",
                )}
              </p>
            </div>

            {/* Cute AI Robot Mascot sitting flush above AI bar */}
            <div className="hidden lg:flex shrink-0 items-end justify-end pr-2 -mb-3 pointer-events-none select-none">
              <LumaRobotMascot variant="speaking" className="h-40 w-68" />
            </div>
          </section>

          {/* Custom AI Scenario Bar */}
          <section className="luma-card relative z-10 p-3.5 sm:px-5 sm:py-4">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
              <div className="flex items-center gap-3 shrink-0">
                <ClayIcon name="sparkles" className="h-9 w-9 shrink-0" />
                <div>
                  <div className="text-[14px] font-extrabold leading-tight">
                    {t("Create Custom AI Scenario", "Tạo tình huống riêng với AI")}
                  </div>
                  <div className="text-[11.5px] mt-0.5" style={{ color: "var(--text-muted)" }}>
                    {t("Describe any topic you want to practice...", "Mô tả tình huống bạn muốn luyện tập (ví dụ: thuê nhà, phỏng vấn, đặt món...)")}
                  </div>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row flex-1 gap-2.5">
                <input
                  type="text"
                  value={customTopic}
                  onChange={(e) => setCustomTopic(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") startCustomScenario();
                  }}
                  placeholder={t("Enter scenario description...", "Nhập mô tả tình huống...")}
                  className="w-full sm:flex-1 rounded-xl border bg-white/95 dark:bg-slate-900/60 px-4 py-2.5 text-[13px] outline-none transition focus:border-[var(--brand-primary)]"
                  style={{
                    borderColor: "var(--border-subtle)",
                  }}
                />
                <div className="flex items-center gap-2 shrink-0">
                  <select
                    value={selectedLevel}
                    onChange={(e) => setSelectedLevel(e.target.value as CefrLevel)}
                    aria-label={t("CEFR level", "Trình độ")}
                    title={t("Select scenario level", "Chọn trình độ tình huống")}
                    className="rounded-xl border px-3 py-2.5 text-[13px] font-bold outline-none transition focus:border-[var(--brand-primary)]"
                    style={{
                      backgroundColor: "var(--bg-canvas)",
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
                    disabled={
                      customTopic.trim().length < 2 ||
                      createCustomSessionMutation.isPending ||
                      startSessionMutation.isPending
                    }
                    onClick={startCustomScenario}
                    className="btn-accent inline-flex flex-1 sm:flex-none shrink-0 items-center justify-center gap-1.5 rounded-xl px-5 py-2.5 text-[13px] font-bold transition disabled:opacity-75"
                  >
                    {createCustomSessionMutation.isPending ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Sparkles className="h-4 w-4" />
                    )}
                    <span>
                      {createCustomSessionMutation.isPending
                        ? t("Building scenario...", "AI đang dựng kịch bản...")
                        : t("Create", "Tạo tình huống")}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* Saved In-Progress Custom Scenarios */}
        {customInProgressSessions.length > 0 && (
          <section className="space-y-2.5">
            <div className="flex items-center gap-2 px-0.5 text-[14px] font-extrabold">
              <Clock className="h-4 w-4" style={{ color: "var(--brand-primary)" }} />
              <span>{t("In-Progress Custom Conversations", "Tình huống tự tạo đang nói dở")}</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {customInProgressSessions.map((sess) => {
                const customImg =
                  sess.scenarioMeta?.image ?? pickCustomScenarioImage(sess);
                return (
                <div
                  key={sess.id}
                  className="luma-card flex items-center justify-between gap-3 p-3"
                >
                  <button
                    type="button"
                    onClick={() => resumeExistingSession(sess)}
                    className="min-w-0 flex-1 flex items-center gap-3 text-left"
                  >
                    <img
                      src={customImg}
                      alt={t(sess.scenarioTitleEn, sess.scenarioTitleVi)}
                      className="h-12 w-12 shrink-0 rounded-xl object-cover shadow-xs"
                    />
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="truncate text-[13.5px] font-extrabold">
                        {t(sess.scenarioTitleEn, sess.scenarioTitleVi)}
                      </div>
                      <div className="flex items-center gap-2 text-[11.5px]" style={{ color: "var(--text-muted)" }}>
                        <span
                          className="rounded-md px-1.5 py-0.5 text-[10.5px] font-bold"
                          style={{
                            backgroundColor: "var(--accent-warm-soft)",
                            color: "var(--accent-warm-text)",
                          }}
                        >
                          ▶ {sess.turnCount} {t("turns", "lượt")}
                        </span>
                        <span>{sess.cefrLevel}</span>
                        <span>· {sess.completedGoalIndices.length}/{sess.goalsEn.length} {t("goals", "mục tiêu")}</span>
                      </div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPendingDeleteSession(sess)}
                    className="rounded-lg p-1.5 opacity-60 hover:opacity-100"
                    style={{ color: "var(--status-error-text)" }}
                    title={t("Delete session", "Xóa phiên")}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                );
              })}
            </div>
          </section>
        )}

        {/* 3 Categorized Scenario Rows (4 cards per row on desktop) */}
        <div className="space-y-6">
          {categories.map((cat) => {
            const list = SCENARIOS.filter((s) => s.category === cat.id);
            return (
              <section key={cat.id} className="space-y-3">
                <div className="flex items-end justify-between gap-3 px-0.5">
                  <div className="flex items-center gap-3">
                    <ClayIcon name={cat.clayIcon} className="h-9 w-9 shrink-0" />
                    <div>
                      <h2 className="text-[16px] font-extrabold leading-tight">
                        {t(cat.titleEn, cat.titleVi)}
                      </h2>
                      <p className="text-[11.5px] mt-0.5" style={{ color: "var(--text-muted)" }}>
                        {t(cat.subEn, cat.subVi)}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={startSessionMutation.isPending}
                    onClick={() => {
                      if (list[0]) startScenario(list[0]);
                    }}
                    className="inline-flex shrink-0 items-center gap-1 text-[12px] font-bold transition hover:opacity-80"
                    style={{ color: "var(--brand-primary-text)" }}
                  >
                    <span>{t("View all", "Xem tất cả")}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
                  {list.map((sc) => {
                    const activeSaved = inProgressByScenario.get(sc.id);
                    const bestDone = completedBestByScenario.get(sc.id);
                    return (
                      <button
                        key={sc.id}
                        type="button"
                        disabled={startSessionMutation.isPending}
                        onClick={() => startScenario(sc)}
                        className="luma-card luma-card-interactive group flex items-center gap-3.5 p-2.5 pr-4 text-left disabled:opacity-70"
                      >
                        <div
                          className="h-[74px] w-[104px] shrink-0 overflow-hidden rounded-xl"
                          style={{ backgroundColor: sc.accentBg }}
                        >
                          {sc.image ? (
                            <img
                              src={sc.image}
                              alt={t(sc.titleEn, sc.titleVi)}
                              className="h-full w-full object-cover object-top transition-transform duration-300 group-hover:scale-105"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-2xl">
                              {sc.emoji}
                            </div>
                          )}
                        </div>
                        <div className="min-w-0 flex-1 space-y-1.5">
                          <div className="line-clamp-2 text-[13.5px] font-extrabold leading-snug">
                            {t(sc.titleEn, sc.titleVi)}
                          </div>
                          <div className="flex flex-wrap items-center gap-1">
                            <span
                              className="inline-flex rounded-md px-2 py-0.5 text-[10.5px] font-bold"
                              style={{
                                backgroundColor: "var(--brand-primary-soft)",
                                color: "var(--brand-primary-text)",
                              }}
                            >
                              {sc.level}
                            </span>
                            {activeSaved && activeSaved.turnCount > 0 ? (
                              <span
                                className="inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-[10px] font-bold"
                                style={{
                                  backgroundColor: "var(--accent-warm-soft)",
                                  color: "var(--accent-warm-text)",
                                }}
                              >
                                <Play className="h-2.5 w-2.5 fill-current" />
                                <span>
                                  {t("Resume", "Đang dở")} · {activeSaved.turnCount}
                                </span>
                              </span>
                            ) : bestDone ? (
                              <span
                                className="inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-[10px] font-bold"
                                style={{
                                  backgroundColor: "var(--status-success-soft)",
                                  color: "var(--status-success-text)",
                                }}
                              >
                                <Check className="h-2.5 w-2.5" />
                                <span>{bestDone.averageScore}đ</span>
                              </span>
                            ) : null}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>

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
    <div className="mx-auto max-w-3xl h-[100dvh] lg:h-auto lg:pb-8 page-enter">
      {/* CENTER STUDIO: AI Partner + Chat + Bottom-Docked Mic & Input */}
      <section className="luma-card flex h-full w-full flex-col rounded-none border-0 p-3 sm:rounded-[20px] sm:border sm:p-6 lg:h-auto lg:min-h-[620px]">
        {/* Mobile Compact 1-Row App Header (< sm) */}
        <div
          className="flex sm:hidden items-center justify-between gap-2 pb-2.5 border-b shrink-0"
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
              }}
              className="glass-pill flex h-8 w-8 shrink-0 items-center justify-center rounded-xl transition hover:opacity-80"
              aria-label={t("Back", "Quay lại (giữ phiên)")}
              title={t("Back (keeps saved progress)", "Quay lại (giữ nguyên cuộc trò chuyện)")}
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <div className="relative shrink-0">
              {isAiSpeaking && (
                <span
                  className="luma-speak-halo pointer-events-none absolute -inset-1 rounded-full border-2"
                  style={{ borderColor: "var(--brand-primary)" }}
                />
              )}
              {activeScenario.image ? (
                <img
                  src={activeScenario.image}
                  alt={activeScenario.personaName}
                  className="relative h-9 w-9 rounded-full object-cover object-top border"
                  style={{ borderColor: "var(--brand-primary)" }}
                />
              ) : (
                <div
                  className="relative flex h-9 w-9 items-center justify-center rounded-full text-base border"
                  style={{
                    backgroundColor: "var(--brand-primary-soft)",
                    borderColor: "var(--brand-primary)",
                  }}
                >
                  {activeScenario.emoji}
                </div>
              )}
              <button
                type="button"
                onClick={() => setAutoSpeak((v) => !v)}
                className="absolute -bottom-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full text-white"
                style={{ backgroundColor: autoSpeak ? "var(--brand-primary)" : "var(--text-muted)" }}
                aria-label={t("Toggle auto voice", "Bật/tắt giọng đọc AI")}
              >
                <Volume2 className="h-2.5 w-2.5" />
              </button>
            </div>
            <div className="min-w-0">
              <div className="truncate text-[13px] font-extrabold leading-tight">
                {t(activeScenario.titleEn, activeScenario.titleVi)}
              </div>
              <div className="truncate text-[11px]" style={{ color: "var(--text-muted)" }}>
                {activeScenario.personaName} · {activeSession.cefrLevel}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setMobilePopup("context")}
              className="glass-pill inline-flex items-center gap-1 rounded-xl px-2 py-1.5 text-[11px] font-bold"
              style={{ color: "var(--brand-primary-text)" }}
              title={t("Goals", "Mục tiêu")}
            >
              <Target className="h-3.5 w-3.5" />
              <span>
                {completedGoalIndices.length}/{totalGoals}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setMobilePopup("feedback")}
              className="glass-pill inline-flex items-center gap-1 rounded-xl px-2 py-1.5 text-[11px] font-bold"
              style={{ color: "var(--brand-primary-text)" }}
              title={t("Score & Vocab", "Điểm & Từ vựng")}
            >
              <Trophy className="h-3.5 w-3.5" />
              {realScore > 0 && <span>{realScore}</span>}
            </button>
            <button
              type="button"
              disabled={finishSessionMutation.isPending}
              onClick={() => {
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
              className={`inline-flex items-center gap-1 rounded-xl px-2 py-1.5 text-[11px] font-bold transition ${
                userTurns > 0 ? "btn-accent" : "glass-pill opacity-65"
              }`}
              title={t("Finish & AI Score", "Kết thúc & Chấm điểm AI")}
            >
              <Flag className="h-3 w-3" />
              <span>{t("Finish", "Xong")}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                if (userTurns > 0) {
                  setConfirmRestart(true);
                } else {
                  startScenario(activeScenario, true);
                }
              }}
              className="glass-pill flex h-8 w-8 items-center justify-center rounded-xl transition hover:opacity-85"
              title={t("Restart scenario", "Luyện lại")}
              aria-label={t("Restart scenario", "Luyện lại")}
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Desktop / Tablet Top Bar (sm+) */}
        <div
          className="hidden sm:flex mb-4 flex-wrap items-center justify-between gap-2 pb-3 border-b shrink-0"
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
              }}
              className="glass-pill inline-flex shrink-0 items-center gap-1 rounded-xl px-3 py-1.5 text-[12px] font-bold transition hover:opacity-80"
              title={t("Leave temporarily (progress is auto-saved)", "Tạm rời phòng — phiên nói vẫn được tự động lưu")}
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>{t("Back", "Quay lại")}</span>
            </button>
            <span className="truncate text-[13.5px] font-extrabold">
              {t(activeScenario.titleEn, activeScenario.titleVi)}
            </span>
            <span
              className="shrink-0 rounded-md px-2 py-0.5 text-[10.5px] font-bold"
              style={{ backgroundColor: "var(--brand-primary-soft)", color: "var(--brand-primary-text)" }}
            >
              {activeSession.cefrLevel}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setShowAllVi((v) => !v)}
              className="glass-pill inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-[11.5px] font-bold transition hover:opacity-85"
              style={{
                color: showAllVi ? "var(--brand-primary-text)" : "var(--text-secondary)",
                borderColor: showAllVi ? "var(--brand-primary)" : undefined,
              }}
              title={t("Toggle Vietnamese subtitles", "Bật/tắt dịch tiếng Việt cho toàn bộ câu AI")}
            >
              <Languages className="h-3.5 w-3.5" />
              <span>{showAllVi ? t("VI: On", "Dịch: Bật") : t("VI: Off", "Dịch: Ẩn")}</span>
            </button>
            <button
              type="button"
              onClick={() => setMobilePopup("context")}
              className="glass-pill inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-[12px] font-bold transition hover:opacity-85"
              style={{
                color: allGoalsDone ? "var(--status-success-text)" : "var(--brand-primary-text)",
              }}
            >
              <Target className="h-3.5 w-3.5" />
              <span>
                {t("Goals", "Mục tiêu")} ({completedGoalIndices.length}/{totalGoals})
              </span>
            </button>
            <button
              type="button"
              onClick={() => setMobilePopup("feedback")}
              className="glass-pill inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-[12px] font-bold transition hover:opacity-85"
              style={{ color: "var(--brand-primary-text)" }}
            >
              <Trophy className="h-3.5 w-3.5" />
              <span>
                {realScore > 0
                  ? `${realScore}/100 · ${t("Vocab", "Từ vựng")}`
                  : t("AI Score & Vocab", "Điểm AI & Từ vựng")}
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                if (userTurns > 0) {
                  setConfirmRestart(true);
                } else {
                  startScenario(activeScenario, true);
                }
              }}
              className="glass-pill inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-[12px] font-bold transition hover:opacity-85"
              title={t("Restart from beginning", "Bắt đầu lại từ đầu")}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{t("Restart", "Luyện lại")}</span>
            </button>
            <button
              type="button"
              disabled={finishSessionMutation.isPending}
              onClick={() => {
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
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-[12px] font-bold transition disabled:opacity-50 ${
                userTurns > 0 ? "btn-accent hover:opacity-90" : "glass-pill opacity-70 hover:opacity-90"
              }`}
              title={
                userTurns > 0
                  ? t("Finish session & view AI summary", "Kết thúc phiên & xem tổng kết chấm điểm AI")
                  : t("Speak at least 1 turn to finish & score", "Nói ít nhất 1 lượt để kết thúc & chấm điểm")
              }
            >
              {finishSessionMutation.isPending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Flag className="h-3.5 w-3.5" />
              )}
              <span>{t("Finish & Score", "Kết thúc & Chấm điểm")}</span>
            </button>
          </div>
        </div>

        {/* Persona Header (Desktop/Tablet only — mobile already displays compact persona in top bar) */}
        <div
          className="hidden sm:flex flex-col items-center text-center pb-4 border-b shrink-0"
          style={{ borderColor: "var(--border-subtle)" }}
        >
          <div className="relative">
            {isAiSpeaking && (
              <>
                <span
                  className="luma-speak-halo pointer-events-none absolute -inset-1.5 rounded-full border-2"
                  style={{ borderColor: "var(--brand-primary)" }}
                />
                <span
                  className="luma-speak-halo pointer-events-none absolute -inset-1.5 rounded-full border-2"
                  style={{
                    borderColor: "var(--brand-primary)",
                    animationDelay: "0.45s",
                  }}
                />
              </>
            )}
            {activeScenario.image ? (
              <img
                src={activeScenario.image}
                alt={activeScenario.personaName}
                className={`relative h-20 w-20 rounded-full object-cover object-top shadow-md border-2 transition-transform duration-300 ${
                  isAiSpeaking ? "scale-[1.03]" : ""
                }`}
                style={{ borderColor: "var(--brand-primary)" }}
              />
            ) : (
              <div
                className={`relative flex h-20 w-20 items-center justify-center rounded-full text-3xl shadow-md border-2 transition-transform duration-300 ${
                  isAiSpeaking ? "scale-[1.03]" : ""
                }`}
                style={{
                  backgroundColor: "var(--brand-primary-soft)",
                  borderColor: "var(--brand-primary)",
                }}
              >
                {activeScenario.emoji}
              </div>
            )}
            <button
              type="button"
              onClick={() => {
                if (autoSpeak) stopSpeech();
                setAutoSpeak((v) => !v);
              }}
              className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full text-white shadow"
              style={{ backgroundColor: autoSpeak ? "var(--brand-primary)" : "var(--text-muted)" }}
              title={t("Toggle auto voice", "Bật/tắt giọng đọc AI")}
            >
              <Volume2 className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="mt-2.5 flex items-center gap-2">
            <span className="text-[16px] font-extrabold">{activeScenario.personaName}</span>
            {isAiSpeaking && (
              <span
                className="inline-flex items-end gap-0.5 rounded-full px-2 py-1 text-[10.5px] font-bold"
                style={{
                  backgroundColor: "var(--brand-primary-soft)",
                  color: "var(--brand-primary-text)",
                }}
              >
                <span className="luma-eq-bar inline-block w-0.5 h-2.5 rounded-full bg-current" style={{ animationDelay: "0ms" }} />
                <span className="luma-eq-bar inline-block w-0.5 h-3 rounded-full bg-current" style={{ animationDelay: "160ms" }} />
                <span className="luma-eq-bar inline-block w-0.5 h-2 rounded-full bg-current" style={{ animationDelay: "320ms" }} />
                <span className="ml-1 leading-none">{t("Speaking", "Đang nói")}</span>
              </span>
            )}
          </div>
          <div className="mt-0.5 flex flex-wrap items-center justify-center gap-2 text-[12px]" style={{ color: "var(--text-muted)" }}>
            <span>{activeScenario.personaRole}</span>
            {(SCENARIO_VOICES[activeScenario.id] || activeSession.scenarioMeta?.voice) && (
              <button
                type="button"
                onClick={() => {
                  const next = !useCharacterVoices;
                  setUseCharacterVoices(next);
                  const charLabel =
                    SCENARIO_VOICES[activeScenario.id]?.label ??
                    VOICE_OPTIONS.find((v) => v.id === activeSession.scenarioMeta?.voice)?.name ??
                    "AI";
                  const prefLabel =
                    VOICE_OPTIONS.find((v) => v.id === preferredVoice)?.name ?? "Default";
                  onToast?.(
                    next
                      ? t(`Character voice: ${charLabel}`, `Đang dùng giọng nhân vật (${charLabel})`)
                      : t(`Using your Settings voice (${prefLabel})`, `Đang dùng giọng Cài đặt (${prefLabel})`),
                  );
                }}
                className="glass-pill inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold transition hover:opacity-85"
                style={{ color: "var(--brand-primary-text)" }}
                title={t(
                  "Click to switch between character voice and your Settings voice",
                  "Bấm để chuyển giữa giọng nhân vật và giọng trong Cài đặt",
                )}
              >
                <Volume2 className="h-3 w-3" />
                <span>
                  {useCharacterVoices
                    ? (SCENARIO_VOICES[activeScenario.id]?.label ??
                      `${VOICE_OPTIONS.find((v) => v.id === activeSession.scenarioMeta?.voice)?.name ?? "AI"} · US`)
                    : `${VOICE_OPTIONS.find((v) => v.id === preferredVoice)?.name ?? "Custom"} (${t("Settings", "Cài đặt")})`}
                </span>
              </button>
            )}
          </div>
        </div>

        {/* Scrollable Messages Area — expands cleanly with unified bottom composer */}
        <div className="flex-1 min-h-0 overflow-y-auto py-3 sm:py-4 space-y-3 lg:max-h-[460px]">
          {messages.map((m) => {
            const isUser = m.role === "user";
            const viVisible = showAllVi || Boolean(revealedVi[m.id]);
            const hasCoaching =
              !isUser &&
              (m.turnScore !== undefined || Boolean(m.naturalAlternative) || Boolean(m.feedbackVi));
            return (
              <div key={m.id} className={`flex flex-col ${isUser ? "items-end" : "items-start"}`}>
                {/* Inline Coaching Card right before/above AI reply for the user's previous turn */}
                {hasCoaching && (
                  <div
                    className="mb-1.5 max-w-[92%] rounded-xl border px-3 py-2 text-[12px] space-y-1"
                    style={{
                      backgroundColor: "var(--bg-canvas)",
                      borderColor: "var(--border-subtle)",
                    }}
                  >
                    <div className="flex flex-wrap items-center gap-1.5">
                      {m.turnScore !== undefined && (
                        <span
                          className="rounded-md px-1.5 py-0.5 text-[10.5px] font-extrabold"
                          style={{
                            backgroundColor:
                              m.turnScore >= 75
                                ? "var(--status-success-soft)"
                                : "var(--accent-warm-soft)",
                            color:
                              m.turnScore >= 75
                                ? "var(--status-success-text)"
                                : "var(--accent-warm-text)",
                          }}
                        >
                          {m.turnScore}/100
                        </span>
                      )}
                      {m.feedbackVi && (
                        <span style={{ color: "var(--text-secondary)" }}>{m.feedbackVi}</span>
                      )}
                    </div>
                    {m.naturalAlternative && (
                      <div
                        className="flex items-center justify-between gap-2 rounded-lg px-2.5 py-1 font-bold"
                        style={{
                          backgroundColor: "var(--brand-primary-soft)",
                          color: "var(--brand-primary-text)",
                        }}
                      >
                        <span>💡 {t("More natural:", "Tự nhiên hơn:")} {m.naturalAlternative}</span>
                        <button
                          type="button"
                          onClick={() => speakText(m.naturalAlternative!)}
                          className="shrink-0 opacity-80 hover:opacity-100"
                          title={t("Listen", "Nghe mẫu")}
                        >
                          <Volume2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                )}

                <div
                  className="max-w-[88%] rounded-2xl px-4 py-2.5 text-[13.5px] leading-relaxed"
                  style={
                    isUser
                      ? {
                          backgroundColor: "var(--brand-primary-soft)",
                          color: "var(--text-primary)",
                        }
                      : {
                          backgroundColor: "var(--bg-elevated)",
                          color: "var(--text-primary)",
                        }
                  }
                >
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
                          isUser ? speakText(m.content) : speakPartnerLine(m.content)
                        }
                        className="opacity-65 hover:opacity-100"
                        title={t("Listen", "Nghe lại")}
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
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

        {/* All Goals Completed Celebration Banner */}
        {allGoalsDone && (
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
