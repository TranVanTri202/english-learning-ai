"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  Check,
  CheckCircle2,
  Coffee,
  Lightbulb,
  Loader2,
  Mic,
  MicOff,
  Plane,
  RotateCcw,
  Send,
  Sparkles,
  Square,
  Target,
  Trophy,
  Volume2,
  BookOpen,
  X,
} from "lucide-react";
import type { CefrLevel, RoleplayMessageDto } from "@english-learning/contracts";
import { apiClient } from "@/lib/api";
import { speakText, stopSpeech } from "@/lib/speech";
import { LumaRobotMascot } from "@/components/luma-mascot";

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

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((e: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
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

function nowTimeStr(): string {
  const d = new Date();
  return `${d.getHours().toString().padStart(2, "0")}:${d.getMinutes().toString().padStart(2, "0")}`;
}

export function SpeakingScreen({
  t,
  defaultLevel = "B1",
  onToast,
  onFocusModeChange,
}: SpeakingScreenProps) {
  const [selectedLevel, setSelectedLevel] = useState<CefrLevel>(defaultLevel);
  const [customTopic, setCustomTopic] = useState("");
  const [activeScenario, setActiveScenario] = useState<RoleplayScenario | null>(null);
  const [messages, setMessages] = useState<ChatBubble[]>([]);
  const [inputText, setInputText] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [mobilePopup, setMobilePopup] = useState<"context" | "feedback" | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    onFocusModeChange?.(Boolean(activeScenario));
    return () => onFocusModeChange?.(false);
  }, [activeScenario, onFocusModeChange]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const roleplayMutation = useMutation({
    mutationFn: (payload: {
      scenarioTitle: string;
      aiRole: string;
      cefrLevel: CefrLevel;
      history: RoleplayMessageDto[];
      userMessage: string;
    }) => apiClient.roleplayTurn(payload),
    onSuccess: (res) => {
      const aiMsg: ChatBubble = {
        id: `ai-${Date.now()}`,
        role: "assistant",
        content: res.reply,
        replyVi: res.replyVi,
        naturalAlternative: res.naturalAlternative,
        feedbackVi: res.feedbackVi,
        timestamp: nowTimeStr(),
      };
      setMessages((prev) => [...prev, aiMsg]);
      if (autoSpeak) {
        speakText(res.reply);
      }
    },
    onError: (err) => {
      onToast?.(
        err instanceof Error
          ? err.message
          : t("AI could not respond right now", "AI tạm thời không phản hồi, thử lại nhé"),
      );
    },
  });

  const startScenario = (scenario: RoleplayScenario) => {
    stopSpeech();
    setActiveScenario(scenario);
    setMessages([
      {
        id: "opening",
        role: "assistant",
        content: scenario.openingEn,
        replyVi: scenario.openingVi,
        timestamp: nowTimeStr(),
      },
    ]);
    setInputText("");
    if (autoSpeak) {
      speakText(scenario.openingEn);
    }
  };

  const startCustomScenario = () => {
    const desc = customTopic.trim();
    if (!desc) return;
    const custom: RoleplayScenario = {
      id: `custom-${Date.now()}`,
      category: "daily",
      titleVi: desc,
      titleEn: desc,
      descVi: `Tình huống tùy chỉnh: ${desc}`,
      descEn: `Custom scenario: ${desc}`,
      personaName: "Luma AI",
      personaRole: "Conversation Partner",
      aiRole: `Friendly, natural English conversation partner for the scenario: ${desc}`,
      level: selectedLevel,
      accentBg: "rgba(20, 184, 166, 0.14)",
      accentColor: "#0F766E",
      emoji: "✨",
      openingEn: `Hi! Let's practice "${desc}". Whenever you're ready, go ahead and start the conversation!`,
      openingVi: `Chào bạn! Cùng luyện tình huống "${desc}" nhé. Bạn cứ bắt đầu nói trước bất cứ lúc nào!`,
      goalsVi: ["Bắt đầu cuộc trò chuyện tự nhiên", "Đặt câu hỏi hoặc phản hồi linh hoạt", "Hoàn thành tình huống trôi chảy"],
      goalsEn: ["Start naturally", "Respond flexibly", "Wrap up smoothly"],
      starterReplies: ["Hi there! Thanks for helping me today.", "Excuse me, could I ask you something?"],
      usefulVocab: [
        { term: "excuse me", ipa: "/ɪkˈskjuːz miː/", vi: "xin lỗi / làm phiền chút" },
        { term: "could you", ipa: "/kʊd juː/", vi: "bạn có thể..." },
        { term: "sounds great", ipa: "/saʊndz ɡreɪt/", vi: "nghe tuyệt đấy" },
        { term: "appreciate it", ipa: "/əˈpriː.ʃi.eɪt/", vi: "rất cảm kích" },
      ],
    };
    setCustomTopic("");
    startScenario(custom);
  };

  const sendMessage = (text: string) => {
    const cleaned = text.trim();
    if (!cleaned || !activeScenario || roleplayMutation.isPending) return;

    const userMsg: ChatBubble = {
      id: `user-${Date.now()}`,
      role: "user",
      content: cleaned,
      timestamp: nowTimeStr(),
    };
    const history: RoleplayMessageDto[] = messages.map((m) => ({
      role: m.role,
      content: m.content,
    }));

    setMessages((prev) => [...prev, userMsg]);
    setInputText("");

    roleplayMutation.mutate({
      scenarioTitle: activeScenario.titleEn,
      aiRole: activeScenario.aiRole,
      cefrLevel: selectedLevel,
      history,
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
      const transcript = event.results[0]?.[0]?.transcript ?? "";
      if (transcript.trim()) {
        sendMessage(transcript);
      }
    };
    rec.onerror = () => setIsListening(false);
    rec.onend = () => setIsListening(false);
    recognitionRef.current = rec;
    setIsListening(true);
    rec.start();
  };

  const userTurns = useMemo(
    () => messages.filter((m) => m.role === "user").length,
    [messages],
  );

  const latestFeedback = useMemo(() => {
    for (let i = messages.length - 1; i >= 0; i--) {
      const m = messages[i];
      if (m.role === "assistant" && (m.feedbackVi || m.naturalAlternative)) {
        return m;
      }
    }
    return null;
  }, [messages]);

  const estimatedScore = userTurns === 0 ? 0 : Math.min(96, 78 + userTurns * 4);
  const donutR = 26;
  const donutC = 2 * Math.PI * donutR;
  const donutOffset = donutC * (1 - estimatedScore / 100);

  // =========================================================================
  // VIEW 1: SCENARIO PICKER (Matches Reference Screenshot 1)
  // =========================================================================
  if (!activeScenario) {
    const categories: { id: ScenarioCategory; titleVi: string; titleEn: string; subVi: string; subEn: string; icon: typeof Coffee }[] = [
      {
        id: "daily",
        titleVi: "Đời sống hằng ngày",
        titleEn: "Everyday Life",
        subVi: "Giao tiếp trong các hoạt động thường ngày.",
        subEn: "Conversations in daily routines.",
        icon: Coffee,
      },
      {
        id: "work",
        titleVi: "Công việc",
        titleEn: "Workplace & Career",
        subVi: "Các tình huống giao tiếp trong môi trường làm việc.",
        subEn: "Professional workplace communication.",
        icon: Briefcase,
      },
      {
        id: "travel",
        titleVi: "Du lịch & Khám phá",
        titleEn: "Travel & Exploration",
        subVi: "Giao tiếp khi đi du lịch, công tác hoặc ở nước ngoài.",
        subEn: "Navigating airports, hotels, and cities.",
        icon: Plane,
      },
    ];

    const levels: CefrLevel[] = ["A1", "A2", "B1", "B2", "C1"];

    return (
      <div className="space-y-6 pb-10 page-enter">
        {/* Hero + Custom AI Scenario Bar stacked cleanly on Nordic Aurora */}
        <div className="space-y-0">
          {/* Open Hero Header (no bulky card wrapper) */}
          <section className="relative flex flex-col justify-between gap-4 px-1 pt-2 lg:flex-row lg:items-end">
            <div className="max-w-xl space-y-3 pb-5">
              <span
                className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-[12px] font-bold"
                style={{
                  backgroundColor: "rgba(217, 242, 236, 0.85)",
                  color: "#0F766E",
                }}
              >
                <Mic className="h-3.5 w-3.5" />
                {t("AI Speaking Practice", "Luyện nói giao tiếp cùng AI")}
              </span>

              <h1 className="text-[30px] font-extrabold tracking-tight sm:text-[36px] leading-[1.15]">
                {t(
                  "Choose a scenario and start speaking English",
                  "Chọn tình huống giao tiếp",
                )}
                {t("en", "vi") === "vi" && (
                  <>
                    <br />
                    và bắt đầu luyện nói tiếng Anh
                  </>
                )}
              </h1>

              <p className="max-w-lg text-[13.5px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                {t(
                  "Practice real-life conversations with AI to build natural reflexes, clear pronunciation, and confidence.",
                  "Thực hành trong các tình huống thực tế với AI, giúp bạn phản xạ tự nhiên, phát âm chuẩn và tự tin hơn trong giao tiếp.",
                )}
              </p>

              {/* CEFR Selector */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="text-[12.5px] font-semibold mr-1" style={{ color: "var(--text-secondary)" }}>
                  {t("Level (CEFR):", "Chọn trình độ (CEFR)")}
                </span>
                {levels.map((lv) => {
                  const active = selectedLevel === lv;
                  return (
                    <button
                      key={lv}
                      type="button"
                      onClick={() => setSelectedLevel(lv)}
                      className={`rounded-lg px-3.5 py-1 text-[12px] font-bold transition ${
                        active ? "btn-accent shadow-sm" : "glass-pill hover:opacity-90"
                      }`}
                    >
                      {lv}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Cute AI Robot Mascot sitting flush above AI bar */}
            <div className="hidden lg:flex shrink-0 items-end justify-end pr-2 -mb-3 pointer-events-none select-none">
              <LumaRobotMascot variant="speaking" className="h-[210px] w-[350px]" />
            </div>
          </section>

          {/* Custom AI Scenario Bar */}
          <section className="luma-card relative z-10 p-3.5 sm:px-5 sm:py-4">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
              <div className="flex items-center gap-3 shrink-0">
                <Sparkles className="h-6 w-6 shrink-0" style={{ color: "var(--brand-primary)" }} />
                <div>
                  <div className="text-[14px] font-extrabold leading-tight">
                    {t("Create Custom AI Scenario", "Tạo tình huống riêng với AI")}
                  </div>
                  <div className="text-[11.5px] mt-0.5" style={{ color: "var(--text-muted)" }}>
                    {t("Describe any topic you want to practice...", "Mô tả tình huống bạn muốn luyện tập (ví dụ: thuê nhà, phỏng vấn, đặt món...)")}
                  </div>
                </div>
              </div>

              <div className="flex flex-1 gap-2.5">
                <input
                  type="text"
                  value={customTopic}
                  onChange={(e) => setCustomTopic(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") startCustomScenario();
                  }}
                  placeholder={t("Enter scenario description...", "Nhập mô tả tình huống...")}
                  className="flex-1 rounded-xl border bg-white/95 dark:bg-slate-900/60 px-4 py-2.5 text-[13px] outline-none transition focus:border-[var(--brand-primary)]"
                  style={{
                    borderColor: "var(--border-subtle)",
                  }}
                />
                <button
                  type="button"
                  disabled={!customTopic.trim()}
                  onClick={startCustomScenario}
                  className="btn-accent inline-flex shrink-0 items-center gap-1.5 rounded-xl px-5 py-2.5 text-[13px] font-bold transition disabled:opacity-75"
                >
                  <Sparkles className="h-4 w-4" />
                  <span>{t("Create", "Tạo tình huống")}</span>
                </button>
              </div>
            </div>
          </section>
        </div>

        {/* 3 Categorized Scenario Rows (4 cards per row on desktop) */}
        <div className="space-y-6">
          {categories.map((cat) => {
            const Icon = cat.icon;
            const list = SCENARIOS.filter((s) => s.category === cat.id);
            return (
              <section key={cat.id} className="space-y-3">
                <div className="flex items-end justify-between gap-3 px-0.5">
                  <div className="flex items-start gap-2.5">
                    <Icon
                      className="mt-0.5 h-5 w-5 shrink-0"
                      style={{ color: "var(--brand-primary)" }}
                    />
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
                  {list.map((sc) => (
                    <button
                      key={sc.id}
                      type="button"
                      onClick={() => startScenario(sc)}
                      className="luma-card luma-card-interactive group flex items-center gap-3.5 p-2.5 pr-4 text-left"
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
                      <div className="min-w-0 flex-1 space-y-2">
                        <div className="line-clamp-2 text-[13.5px] font-extrabold leading-snug">
                          {t(sc.titleEn, sc.titleVi)}
                        </div>
                        <span
                          className="inline-flex rounded-md px-2 py-0.5 text-[10.5px] font-bold"
                          style={{
                            backgroundColor: "rgba(226, 240, 238, 0.85)",
                            color: "#1F5D57",
                          }}
                        >
                          {sc.level}
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      </div>
    );
  }

  // =========================================================================
  // VIEW 2: FOCUSED ROLEPLAY STUDIO (3-Col on XL Desktop, Clean Popups on Laptop/Mobile)
  // =========================================================================
  return (
    <div className="grid grid-cols-1 gap-5 pb-8 xl:grid-cols-12 page-enter">
      {/* LEFT COLUMN (XL Desktop only — Popup on Laptop/Mobile): Scenario Context, AI Persona & Goals */}
      <aside className="luma-card hidden xl:block p-5 xl:col-span-3 space-y-5 self-start">
        <button
          type="button"
          onClick={() => {
            stopSpeech();
            setActiveScenario(null);
          }}
          className="glass-pill inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-[12.5px] font-bold transition hover:opacity-80"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>{t("Change Scenario", "Đổi tình huống")}</span>
        </button>

        {/* Scenario Cover */}
        <div
          className="rounded-2xl p-4 space-y-2"
          style={{ backgroundColor: activeScenario.accentBg }}
        >
          <span
            className="inline-block rounded-full px-2.5 py-0.5 text-[10.5px] font-bold"
            style={{
              backgroundColor: "var(--bg-surface-strong)",
              color: "var(--brand-primary-text)",
            }}
          >
            CEFR {selectedLevel}
          </span>
          <h2 className="text-[16px] font-extrabold leading-snug">
            {t(activeScenario.titleEn, activeScenario.titleVi)}
          </h2>
          <p className="text-[12px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>
            {t(activeScenario.descEn, activeScenario.descVi)}
          </p>
        </div>

        {/* AI Persona */}
        <div className="space-y-2">
          <div className="text-[11.5px] font-bold uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>
            {t("AI Partner", "Nhân vật AI")}
          </div>
          <div className="flex items-center gap-3">
            <div
              className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full text-xl"
              style={{ backgroundColor: activeScenario.accentBg }}
            >
              {activeScenario.image ? (
                <img
                  src={activeScenario.image}
                  alt={activeScenario.personaName}
                  className="h-full w-full object-cover object-top"
                />
              ) : (
                activeScenario.emoji
              )}
            </div>
            <div className="min-w-0">
              <div className="text-[13.5px] font-bold">{activeScenario.personaName}</div>
              <div className="truncate text-[11.5px]" style={{ color: "var(--text-muted)" }}>
                {activeScenario.personaRole}
              </div>
            </div>
          </div>
        </div>

        {/* Learning Goals */}
        <div className="space-y-2.5 border-t pt-4" style={{ borderColor: "var(--border-subtle)" }}>
          <div className="flex items-center gap-1.5 text-[12.5px] font-extrabold">
            <Target className="h-4 w-4" style={{ color: "var(--brand-primary)" }} />
            <span>{t("Learning Goals", "Mục tiêu học")}</span>
          </div>
          <div className="space-y-2">
            {(t("en", "vi") === "vi" ? activeScenario.goalsVi : activeScenario.goalsEn).map(
              (goal, idx) => {
                const done = userTurns > idx;
                return (
                  <div key={goal} className="flex items-start gap-2 text-[12px]">
                    <span
                      className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded"
                      style={
                        done
                          ? { backgroundColor: "var(--brand-primary)", color: "#ffffff" }
                          : { border: "1px solid var(--border-strong)" }
                      }
                    >
                      {done && <Check className="h-3 w-3" />}
                    </span>
                    <span style={{ color: done ? "var(--text-primary)" : "var(--text-secondary)" }}>
                      {goal}
                    </span>
                  </div>
                );
              },
            )}
          </div>
        </div>

        {/* Turn Progress */}
        <div className="space-y-2 border-t pt-4" style={{ borderColor: "var(--border-subtle)" }}>
          <div className="flex items-center justify-between text-[12px] font-bold">
            <span>{t("Lesson Progress", "Tiến độ bài học")}</span>
            <span style={{ color: "var(--brand-primary)" }}>{Math.min(userTurns, 3)}/3</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full" style={{ backgroundColor: "var(--bg-elevated)" }}>
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${Math.min(100, (userTurns / 3) * 100)}%`,
                backgroundColor: "var(--brand-primary)",
              }}
            />
          </div>
        </div>
      </aside>

      {/* CENTER COLUMN: AI Persona Avatar + Chat + Big Mic (Full Focus on Laptop/Mobile) */}
      <section className="luma-card mx-auto flex w-full max-w-2xl flex-col justify-between p-4 sm:p-5 xl:col-span-5 xl:max-w-none min-h-[560px]">
        {/* Compact Action Bar for Laptop & Mobile (Opens Popups on Demand) */}
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 pb-3 border-b xl:hidden" style={{ borderColor: "var(--border-subtle)" }}>
          <button
            type="button"
            onClick={() => {
              stopSpeech();
              setActiveScenario(null);
              setMobilePopup(null);
            }}
            className="glass-pill inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-[12px] font-bold"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>{t("Back", "Đổi bài")}</span>
          </button>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setMobilePopup("context")}
              className="glass-pill inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-[12px] font-bold"
              style={{ color: "var(--brand-primary-text)" }}
            >
              <Target className="h-3.5 w-3.5" />
              <span>{t("Goals", "Mục tiêu")} ({Math.min(userTurns, 3)}/3)</span>
            </button>
            <button
              type="button"
              onClick={() => setMobilePopup("feedback")}
              className="glass-pill inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-[12px] font-bold"
              style={{ color: "var(--brand-primary-text)" }}
            >
              <Trophy className="h-3.5 w-3.5" />
              <span>{t("Score & Vocab", "Điểm & Từ vựng")}</span>
            </button>
          </div>
        </div>

        {/* Persona Header */}
        <div className="flex flex-col items-center text-center pb-4 border-b" style={{ borderColor: "var(--border-subtle)" }}>
          <div className="relative">
            <img
              src={activeScenario.image ?? "/illustrations/avatar-emma.jpg"}
              alt={activeScenario.personaName}
              className="h-16 w-16 sm:h-20 sm:w-20 rounded-full object-cover object-top shadow-md border-2"
              style={{ borderColor: "var(--brand-primary)" }}
            />
            <button
              type="button"
              onClick={() => setAutoSpeak((v) => !v)}
              className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full text-white shadow"
              style={{ backgroundColor: autoSpeak ? "var(--brand-primary)" : "var(--text-muted)" }}
              title={t("Toggle auto voice", "Bật/tắt giọng đọc AI")}
            >
              <Volume2 className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="mt-2.5 text-[16px] font-extrabold">{activeScenario.personaName}</div>
          <div className="text-[12px]" style={{ color: "var(--text-muted)" }}>
            {activeScenario.personaRole}
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto py-4 space-y-3 max-h-[340px]">
          {messages.map((m) => {
            const isUser = m.role === "user";
            return (
              <div key={m.id} className={`flex flex-col ${isUser ? "items-end" : "items-start"}`}>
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
                    <button
                      type="button"
                      onClick={() => speakText(m.content)}
                      className="mt-0.5 shrink-0 opacity-65 hover:opacity-100"
                      title={t("Listen", "Nghe lại")}
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  {m.replyVi && !isUser && (
                    <div className="mt-1 text-[11.5px]" style={{ color: "var(--text-muted)" }}>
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

          {roleplayMutation.isPending && (
            <div className="flex items-center gap-2 text-[12.5px]" style={{ color: "var(--text-muted)" }}>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              <span>{t(`${activeScenario.personaName} is replying...`, `${activeScenario.personaName} đang trả lời...`)}</span>
            </div>
          )}
          <div ref={chatEndRef} />
        </div>

        {/* Starter Replies (when 0 turns) */}
        {userTurns === 0 && (
          <div className="flex flex-wrap gap-1.5 pb-3">
            {activeScenario.starterReplies.map((reply) => (
              <button
                key={reply}
                type="button"
                onClick={() => sendMessage(reply)}
                className="glass-pill rounded-full px-3 py-1 text-[11.5px] font-semibold transition hover:opacity-80"
              >
                💬 {reply}
              </button>
            ))}
          </div>
        )}

        {/* Big Centered Mic Controls + Optional Text Input */}
        <div className="space-y-4 border-t pt-4" style={{ borderColor: "var(--border-subtle)" }}>
          <div className="flex items-center justify-center gap-4">
            <button
              type="button"
              onClick={() => startScenario(activeScenario)}
              className="glass-pill inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-[12px] font-bold"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{t("Restart", "Luyện lại")}</span>
            </button>

            <button
              type="button"
              onClick={toggleMic}
              className={`flex h-16 w-16 items-center justify-center rounded-full text-white shadow-lg transition-transform active:scale-95 ${
                isListening ? "animate-pulse" : ""
              }`}
              style={{
                backgroundColor: isListening ? "#E11D48" : "var(--brand-primary)",
              }}
              title={t("Speak", "Nhấn để nói")}
            >
              {isListening ? <MicOff className="h-7 w-7" /> : <Mic className="h-7 w-7" />}
            </button>

            <button
              type="button"
              onClick={() => {
                stopSpeech();
                setActiveScenario(null);
              }}
              className="glass-pill inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-[12px] font-bold"
            >
              <Square className="h-3.5 w-3.5" />
              <span>{t("End", "Kết thúc")}</span>
            </button>
          </div>

          <div className="text-center text-[12px] font-semibold" style={{ color: "var(--text-muted)" }}>
            {isListening
              ? t("Listening... Speak in English", "Đang lắng nghe... Hãy nói tiếng Anh")
              : t("Tap mic to speak", "Nhấn để bắt đầu nói")}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage(inputText);
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder={t("Type a message (optional)...", "Nhập tin nhắn (tùy chọn)...")}
              className="flex-1 rounded-xl border px-3.5 py-2 text-[13px] outline-none focus:border-[var(--brand-primary)]"
              style={{
                backgroundColor: "var(--bg-elevated)",
                borderColor: "var(--border-subtle)",
              }}
            />
            <button
              type="submit"
              disabled={!inputText.trim() || roleplayMutation.isPending}
              className="btn-accent flex h-10 w-10 items-center justify-center rounded-xl disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      </section>

      {/* RIGHT COLUMN (4 cols): Overall Score + Grammar & Better Phrasing + Useful Vocab */}
      <aside className="hidden xl:block space-y-4 xl:col-span-4">
        {/* Overall Assessment */}
        <div className="luma-card p-5 space-y-4">
          <div className="flex items-center gap-2 text-[14.5px] font-extrabold">
            <Trophy className="h-4 w-4" style={{ color: "var(--brand-primary)" }} />
            <span>{t("Overall Assessment", "Đánh giá tổng quan")}</span>
          </div>

          <div className="flex items-center gap-4">
            <div className="relative h-16 w-16 shrink-0">
              <svg viewBox="0 0 64 64" className="h-16 w-16 -rotate-90">
                <circle cx="32" cy="32" r={donutR} fill="none" stroke="var(--border-subtle)" strokeWidth="5" />
                <circle
                  cx="32"
                  cy="32"
                  r={donutR}
                  fill="none"
                  stroke="var(--brand-primary)"
                  strokeWidth="5"
                  strokeLinecap="round"
                  strokeDasharray={donutC}
                  strokeDashoffset={donutOffset}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center leading-none">
                <span className="text-[15px] font-extrabold">{estimatedScore || "—"}</span>
                <span className="text-[9px]" style={{ color: "var(--text-muted)" }}>/100</span>
              </div>
            </div>

            <div className="space-y-0.5">
              <div className="text-[14px] font-extrabold">
                {userTurns === 0
                  ? t("Ready to start!", "Sẵn sàng bắt đầu!")
                  : t("Great job!", "Rất tốt!")}
              </div>
              <p className="text-[12px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                {userTurns === 0
                  ? t("Speak your first line to receive live AI feedback.", "Nói câu đầu tiên để AI chấm điểm và gợi ý tự nhiên hơn.")
                  : t("Natural flow and appropriate phrasing for this context.", "Bạn giao tiếp tự nhiên, đúng ngữ cảnh và rõ ý.")}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-4 gap-2 text-center">
            {[
              { label: t("Pron.", "Phát âm"), val: estimatedScore ? estimatedScore + 1 : "—" },
              { label: t("Flow", "Diễn đạt"), val: estimatedScore ? Math.min(98, estimatedScore + 3) : "—" },
              { label: t("Vocab", "Từ vựng"), val: estimatedScore ? Math.max(70, estimatedScore - 2) : "—" },
              { label: t("Gram.", "Ngữ pháp"), val: estimatedScore || "—" },
            ].map((m) => (
              <div key={m.label} className="glass-pill rounded-xl py-2 px-1">
                <div className="text-[10.5px]" style={{ color: "var(--text-muted)" }}>{m.label}</div>
                <div className="text-[12.5px] font-extrabold" style={{ color: "var(--brand-primary)" }}>
                  {m.val}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Live AI Feedback & Better Phrasing */}
        <div className="luma-card p-5 space-y-4">
          <div className="flex items-center gap-2 text-[14px] font-extrabold">
            <Lightbulb className="h-4 w-4" style={{ color: "var(--accent-warm)" }} />
            <span>{t("AI Coach Feedback", "Gợi ý & Sửa lỗi AI")}</span>
          </div>

          {latestFeedback ? (
            <div className="space-y-3">
              {latestFeedback.feedbackVi && (
                <div
                  className="rounded-xl p-3 text-[12.5px] leading-relaxed"
                  style={{ backgroundColor: "var(--bg-elevated)", color: "var(--text-secondary)" }}
                >
                  {latestFeedback.feedbackVi}
                </div>
              )}
              {latestFeedback.naturalAlternative && (
                <div
                  className="rounded-xl border p-3 space-y-1.5"
                  style={{
                    backgroundColor: "var(--brand-primary-soft)",
                    borderColor: "var(--border-subtle)",
                  }}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase" style={{ color: "var(--brand-primary-text)" }}>
                      {t("More natural phrasing", "Cách nói tự nhiên hơn")}
                    </span>
                    <button
                      type="button"
                      onClick={() => speakText(latestFeedback.naturalAlternative ?? "")}
                      className="p-1"
                      style={{ color: "var(--brand-primary-text)" }}
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="flex items-start gap-1.5 text-[13px] font-bold">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" style={{ color: "var(--brand-primary)" }} />
                    <span>{latestFeedback.naturalAlternative}</span>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <p className="text-[12.5px]" style={{ color: "var(--text-muted)" }}>
              {t(
                "After each turn, AI will highlight grammar fixes and suggest more natural expressions here.",
                "Sau mỗi lượt nói, AI sẽ phân tích lỗi ngữ pháp và gợi ý cách diễn đạt tự nhiên hơn ngay tại đây.",
              )}
            </p>
          )}
        </div>

        {/* Useful Vocabulary */}
        <div className="luma-card p-5 space-y-3">
          <div className="flex items-center gap-2 text-[14px] font-extrabold">
            <BookOpen className="h-4 w-4" style={{ color: "var(--brand-primary)" }} />
            <span>{t("Useful Vocabulary", "Từ vựng hữu ích")}</span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {activeScenario.usefulVocab.map((v) => (
              <button
                key={v.term}
                type="button"
                onClick={() => speakText(v.term)}
                className="glass-pill rounded-xl p-2.5 text-left transition hover:opacity-85"
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="truncate text-[12.5px] font-bold">{v.term}</span>
                  <Volume2 className="h-3 w-3 shrink-0" style={{ color: "var(--brand-primary)" }} />
                </div>
                <div className="truncate text-[10.5px]" style={{ color: "var(--text-muted)" }}>
                  {v.ipa}
                </div>
                <div className="truncate text-[11px] font-medium" style={{ color: "var(--text-secondary)" }}>
                  {v.vi}
                </div>
              </button>
            ))}
          </div>
        </div>
      </aside>

      {/* Laptop & Mobile Popup Modal for Goals / Feedback & Vocab */}
      {mobilePopup && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-sm xl:hidden"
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
                    CEFR {selectedLevel}
                  </span>
                  <div className="text-[15px] font-extrabold">{t(activeScenario.titleEn, activeScenario.titleVi)}</div>
                  <p className="text-[12.5px]" style={{ color: "var(--text-secondary)" }}>
                    {t(activeScenario.descEn, activeScenario.descVi)}
                  </p>
                </div>

                <div className="space-y-2">
                  <div className="text-[12.5px] font-extrabold">{t("Learning Goals", "Mục tiêu học")}</div>
                  {(t("en", "vi") === "vi" ? activeScenario.goalsVi : activeScenario.goalsEn).map((goal, idx) => {
                    const done = userTurns > idx;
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
                    <div className="text-[12px] font-semibold" style={{ color: "var(--text-muted)" }}>{t("Overall Score", "Điểm tổng quan")}</div>
                    <div className="text-xl font-extrabold" style={{ color: "var(--brand-primary-text)" }}>
                      {estimatedScore ? `${estimatedScore}/100` : "—"}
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
                  <div className="grid grid-cols-2 gap-2">
                    {activeScenario.usefulVocab.map((v) => (
                      <button
                        key={v.term}
                        type="button"
                        onClick={() => speakText(v.term)}
                        className="glass-pill rounded-xl p-2.5 text-left"
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="truncate text-[12.5px] font-bold">{v.term}</span>
                          <Volume2 className="h-3 w-3 shrink-0" style={{ color: "var(--brand-primary)" }} />
                        </div>
                        <div className="truncate text-[11px]" style={{ color: "var(--text-secondary)" }}>{v.vi}</div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
