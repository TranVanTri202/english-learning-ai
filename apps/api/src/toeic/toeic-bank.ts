import type {
  ToeicPart1ItemDto,
  ToeicPart2ItemDto,
  ToeicPart3ItemDto,
  ToeicPart4ItemDto,
} from "@english-learning/contracts";

export const CURATED_TOEIC_PART1: ToeicPart1ItemDto[] = [
  {
    id: "p1-1",
    part: 1,
    imageUrl: "/toeic/part1-1.jpg",
    voice: "en-US-AndrewNeural",
    statements: [
      "They are packing their laptops into briefcases.",
      "One of the colleagues is pointing at a laptop screen.",
      "The conference room is completely empty.",
      "A man is hanging a chart on the window.",
    ],
    correctIndex: 1,
    explanationVi:
      "Đáp án (B) đúng: một đồng nghiệp đang chỉ tay vào màn hình laptop trong buổi họp nhóm. (A) sai vì họ đang mở máy làm việc chứ không cất đi; (C) phòng không trống; (D) không có ai treo biểu đồ.",
    isGenerated: false,
  },
  {
    id: "p1-2",
    part: 1,
    imageUrl: "/toeic/part1-2.jpg",
    voice: "en-GB-SoniaNeural",
    statements: [
      "A barista is pouring coffee into a cup behind the counter.",
      "The customer is wiping down the glass display case.",
      "Several chairs have been stacked on top of the counter.",
      "The espresso machine is being repaired by a technician.",
    ],
    correctIndex: 0,
    explanationVi:
      "Đáp án (A) đúng: nhân viên pha chế đang rót cà phê vào ly phía sau quầy. (B) khách đang đứng chờ chứ không lau tủ kính; (C) và (D) không có trong ảnh.",
    isGenerated: false,
  },
  {
    id: "p1-3",
    part: 1,
    imageUrl: "/toeic/part1-3.jpg",
    voice: "en-AU-NatashaNeural",
    statements: [
      "Bicycles are being ridden through the crosswalk.",
      "Pedestrians are crossing the street on a marked crosswalk.",
      "A streetlamp has fallen onto the pavement.",
      "Workers are painting white lines on the road.",
    ],
    correctIndex: 1,
    explanationVi:
      "Đáp án (B) đúng: người đi bộ đang băng qua đường trên vạch kẻ trắng. (A) xe đạp đang đỗ chứ không có ai đạp qua vạch; (C) và (D) sai thực tế bức ảnh.",
    isGenerated: false,
  },
  {
    id: "p1-4",
    part: 1,
    imageUrl: "/toeic/part1-4.jpg",
    voice: "en-CA-LiamNeural",
    statements: [
      "A worker is pushing a cart loaded with cardboard boxes.",
      "Boxes are being unloaded from a delivery truck outside.",
      "The storage shelves are completely bare.",
      "Two employees are assembling a metal shelf.",
    ],
    correctIndex: 0,
    explanationVi:
      "Đáp án (A) đúng: công nhân mặc áo phản quang đang đẩy xe chở các thùng các-tông dọc lối đi kho hàng.",
    isGenerated: false,
  },
  {
    id: "p1-5",
    part: 1,
    imageUrl: "/toeic/part1-5.jpg",
    voice: "en-US-AriaNeural",
    statements: [
      "A woman is jogging along the park path.",
      "Several people are having a picnic on the bench.",
      "A woman is seated on a wooden bench reading a book.",
      "Leaves are being swept off the paved walkway.",
    ],
    correctIndex: 2,
    explanationVi:
      "Đáp án (C) đúng: một người phụ nữ đang ngồi một mình trên ghế gỗ công viên đọc sách.",
    isGenerated: false,
  },
  {
    id: "p1-6",
    part: 1,
    imageUrl: "/toeic/part1-6.jpg",
    voice: "en-GB-RyanNeural",
    statements: [
      "A traveler is pulling a wheeled suitcase across the lobby.",
      "Passengers are boarding an airplane on the runway.",
      "A security officer is inspecting a bag at a counter.",
      "All of the waiting seats are occupied.",
    ],
    correctIndex: 0,
    explanationVi:
      "Đáp án (A) đúng: hành khách đang kéo vali có bánh xe đi ngang qua sảnh sân bay.",
    isGenerated: false,
  },
];

export const CURATED_TOEIC_PART2: ToeicPart2ItemDto[] = [
  {
    id: "p2-1",
    part: 2,
    questionVoice: "en-US-AndrewNeural",
    responseVoice: "en-US-AriaNeural",
    questionText: "Where is the quarterly sales meeting being held?",
    responses: [
      "In Conference Room B on the second floor.",
      "Yes, sales increased by twelve percent.",
      "Around three o'clock yesterday.",
    ],
    correctIndex: 0,
    questionType: "Wh- (Where)",
    explanationVi:
      "Câu hỏi 'Where' hỏi địa điểm → chọn (A) 'Ở phòng họp B tầng 2'. (B) bẫy lặp từ 'sales'; (C) trả lời thời gian.",
    isGenerated: false,
  },
  {
    id: "p2-2",
    part: 2,
    questionVoice: "en-GB-SoniaNeural",
    responseVoice: "en-GB-RyanNeural",
    questionText: "When will the new software update be released?",
    responses: [
      "It's much easier to use.",
      "Most likely early next week.",
      "Sure, I can update the spreadsheet.",
    ],
    correctIndex: 1,
    questionType: "Wh- (When)",
    explanationVi:
      "Câu hỏi 'When' hỏi thời gian → chọn (B) 'Nhiều khả năng vào đầu tuần tới'.",
    isGenerated: false,
  },
  {
    id: "p2-3",
    part: 2,
    questionVoice: "en-AU-WilliamNeural",
    responseVoice: "en-US-AriaNeural",
    questionText: "Would you prefer coffee or green tea during the break?",
    responses: [
      "Yes, the break was very refreshing.",
      "At the cafe across the street.",
      "I'll have green tea, please.",
    ],
    correctIndex: 2,
    questionType: "Choice (Or)",
    explanationVi:
      "Câu hỏi lựa chọn 'A or B' không trả lời Yes/No → chọn (C) 'Cho tôi trà xanh nhé'.",
    isGenerated: false,
  },
  {
    id: "p2-4",
    part: 2,
    questionVoice: "en-CA-ClaraNeural",
    responseVoice: "en-CA-LiamNeural",
    questionText: "Who is responsible for ordering office supplies?",
    responses: [
      "Every Friday afternoon.",
      "David in the administration department.",
      "No, we still have plenty of paper.",
    ],
    correctIndex: 1,
    questionType: "Wh- (Who)",
    explanationVi:
      "Câu hỏi 'Who' hỏi người chịu trách nhiệm → chọn (B) 'David ở phòng hành chính'.",
    isGenerated: false,
  },
  {
    id: "p2-5",
    part: 2,
    questionVoice: "en-US-AriaNeural",
    responseVoice: "en-GB-RyanNeural",
    questionText: "Did you already confirm the hotel reservation for our guests?",
    responses: [
      "Yes, I received the confirmation email this morning.",
      "The hotel is near the central station.",
      "Two single rooms on the fifth floor.",
    ],
    correctIndex: 0,
    questionType: "Yes/No",
    explanationVi:
      "Câu hỏi Yes/No hỏi đã xác nhận đặt phòng chưa → (A) 'Rồi, tôi đã nhận email xác nhận sáng nay'.",
    isGenerated: false,
  },
  {
    id: "p2-6",
    part: 2,
    questionVoice: "en-GB-RyanNeural",
    responseVoice: "en-AU-NatashaNeural",
    questionText: "Why was the product launch postponed until Thursday?",
    responses: [
      "Because the marketing slides aren't ready yet.",
      "In the main auditorium.",
      "I launched the application twice.",
    ],
    correctIndex: 0,
    questionType: "Wh- (Why)",
    explanationVi:
      "Câu hỏi 'Why' hỏi lý do → chọn (A) 'Vì slide marketing vẫn chưa xong'.",
    isGenerated: false,
  },
  {
    id: "p2-7",
    part: 2,
    questionVoice: "en-US-AndrewNeural",
    responseVoice: "en-CA-ClaraNeural",
    questionText: "How long does it take to get to the airport by train?",
    responses: [
      "About twenty-five minutes.",
      "Flight 402 departs from Gate 9.",
      "It costs fifteen dollars.",
    ],
    correctIndex: 0,
    questionType: "Wh- (How long)",
    explanationVi:
      "'How long' hỏi khoảng thời gian → chọn (A) 'Khoảng 25 phút'. (C) bẫy hỏi giá tiền.",
    isGenerated: false,
  },
  {
    id: "p2-8",
    part: 2,
    questionVoice: "en-AU-NatashaNeural",
    responseVoice: "en-US-AndrewNeural",
    questionText: "Could you help me carry these brochures to the lobby?",
    responses: [
      "Of course, let me grab half of them.",
      "The lobby was renovated last year.",
      "They were printed in color.",
    ],
    correctIndex: 0,
    questionType: "Request",
    explanationVi:
      "Lời nhờ giúp đỡ 'Could you help me...' → đáp án đồng ý tự nhiên là (A) 'Tất nhiên rồi, để tôi cầm giúp một nửa'.",
    isGenerated: false,
  },
];

export const CURATED_TOEIC_PART3: ToeicPart3ItemDto[] = [
  {
    id: "p3-1",
    part: 3,
    contextLabel: "Office Schedule & Client Presentation",
    lines: [
      {
        speaker: "Woman",
        voice: "en-US-AriaNeural",
        text: "Hi Mark, have you finished reviewing the budget slides for tomorrow's client presentation?",
      },
      {
        speaker: "Man",
        voice: "en-GB-RyanNeural",
        text: "Almost, Sarah. I noticed the Q3 shipping costs looked a bit high, so I'm waiting for finance to double-check the numbers.",
      },
      {
        speaker: "Woman",
        voice: "en-US-AriaNeural",
        text: "Good catch. Just remember the client moved the meeting up from 2:00 PM to 10:30 AM.",
      },
      {
        speaker: "Man",
        voice: "en-GB-RyanNeural",
        text: "Oh, thanks for the reminder! I'll send them an email right now so we have the updated figures before five o'clock.",
      },
    ],
    questions: [
      {
        question: "What are the speakers preparing for?",
        options: [
          "A staff training workshop",
          "A client presentation",
          "An annual company party",
          "A warehouse inspection",
        ],
        correctIndex: 1,
        explanationVi:
          "Người nữ hỏi về 'tomorrow's client presentation' (buổi thuyết trình với khách hàng vào ngày mai).",
      },
      {
        question: "Why hasn't Mark finished reviewing the slides?",
        options: [
          "His laptop battery died",
          "He is waiting for finance to verify shipping costs",
          "The client canceled the project",
          "He lost the printed copies",
        ],
        correctIndex: 1,
        explanationVi:
          "Mark nói: 'I'm waiting for finance to double-check the numbers' (đang chờ phòng tài chính kiểm tra lại chi phí vận chuyển).",
      },
      {
        question: "What time will the meeting take place tomorrow?",
        options: ["At 10:30 AM", "At 2:00 PM", "At 3:00 PM", "At 5:00 PM"],
        correctIndex: 0,
        explanationVi:
          "Người nữ nhắc: 'moved the meeting up from 2:00 PM to 10:30 AM' (dời sớm lên 10:30 sáng).",
      },
    ],
    isGenerated: false,
  },
  {
    id: "p3-2",
    part: 3,
    contextLabel: "Hotel Booking & Airport Shuttle",
    lines: [
      {
        speaker: "Man",
        voice: "en-AU-WilliamNeural",
        text: "Good afternoon, Harbor View Hotel. How may I assist you today?",
      },
      {
        speaker: "Woman",
        voice: "en-CA-ClaraNeural",
        text: "Hi, I booked a double room for this Friday, and I'd like to ask if you offer an airport shuttle service.",
      },
      {
        speaker: "Man",
        voice: "en-AU-WilliamNeural",
        text: "Yes, we do! Our shuttle departs from Terminal 2 every hour on the hour, and it's complimentary for hotel guests.",
      },
      {
        speaker: "Woman",
        voice: "en-CA-ClaraNeural",
        text: "That's wonderful. My flight lands at 4:15 PM, so I'll catch the 5:00 PM shuttle.",
      },
    ],
    questions: [
      {
        question: "Who is the man most likely speaking as?",
        options: [
          "An airline pilot",
          "A hotel receptionist",
          "A taxi driver",
          "A travel blogger",
        ],
        correctIndex: 1,
        explanationVi:
          "Anh ấy chào: 'Good afternoon, Harbor View Hotel. How may I assist you?' → nhân viên lễ tân khách sạn.",
      },
      {
        question: "How much does the airport shuttle cost for hotel guests?",
        options: ["Ten dollars", "Fifteen dollars", "It is free", "Twenty-five dollars"],
        correctIndex: 2,
        explanationVi:
          "Anh ấy nói: 'it's complimentary for hotel guests' ('complimentary' = miễn phí).",
      },
      {
        question: "Which shuttle does the woman plan to take?",
        options: ["The 3:00 PM shuttle", "The 4:00 PM shuttle", "The 5:00 PM shuttle", "The 6:00 PM shuttle"],
        correctIndex: 2,
        explanationVi:
          "Chuyến bay hạ cánh lúc 4:15 PM nên cô ấy nói: 'I'll catch the 5:00 PM shuttle'.",
      },
    ],
    isGenerated: false,
  },
  {
    id: "p3-3",
    part: 3,
    contextLabel: "Restaurant Order & Delivery Issue",
    lines: [
      {
        speaker: "Woman",
        voice: "en-GB-SoniaNeural",
        text: "Excuse me, I ordered a vegetarian pasta and an iced green tea twenty minutes ago, but only the drink arrived.",
      },
      {
        speaker: "Man",
        voice: "en-US-AndrewNeural",
        text: "I'm so sorry about that, ma'am. Let me check with the kitchen right away.",
      },
      {
        speaker: "Man",
        voice: "en-US-AndrewNeural",
        text: "It looks like your ticket got misplaced during the lunch rush. Your pasta is being prepared now and will be out in five minutes. We'll also take the drink off your bill.",
      },
      {
        speaker: "Woman",
        voice: "en-GB-SoniaNeural",
        text: "Thank you, I appreciate you sorting that out so quickly.",
      },
    ],
    questions: [
      {
        question: "What problem does the woman report?",
        options: [
          "Her soup is too cold",
          "Her food has not arrived yet",
          "She was charged twice",
          "The restaurant is closed",
        ],
        correctIndex: 1,
        explanationVi:
          "Cô ấy đặt mì Ý chay và trà xanh nhưng mới nhận được đồ uống, món ăn chưa ra.",
      },
      {
        question: "Why did the delay happen?",
        options: [
          "They ran out of pasta",
          "The order ticket was misplaced",
          "The chef arrived late",
          "The oven broke down",
        ],
        correctIndex: 1,
        explanationVi:
          "Nhân viên giải thích: 'your ticket got misplaced during the lunch rush'.",
      },
      {
        question: "What does the staff offer to make up for the delay?",
        options: [
          "A free dessert",
          "A 50% discount on the meal",
          "Removing the drink charge from the bill",
          "A gift voucher for next week",
        ],
        correctIndex: 2,
        explanationVi:
          "Anh ấy nói: 'We'll also take the drink off your bill' (miễn phí phần đồ uống).",
      },
    ],
    isGenerated: false,
  },
];

export const CURATED_TOEIC_PART4: ToeicPart4ItemDto[] = [
  {
    id: "p4-1",
    part: 4,
    talkType: "Office Announcement",
    voice: "en-US-AndrewNeural",
    transcript:
      "Attention all staff members. Please be reminded that our building's electrical system will undergo routine maintenance this Saturday between 8:00 AM and 1:00 PM. During that window, elevators and Wi-Fi routers on floors three through six will be temporarily unavailable. If you plan to come in over the weekend, please save your files on Friday evening and use the east stairwell. Normal service will resume at 1:00 PM sharp.",
    questions: [
      {
        question: "What is the announcement mainly about?",
        options: [
          "A new company holiday",
          "Scheduled electrical maintenance",
          "Relocating to a new office",
          "Installing faster elevators",
        ],
        correctIndex: 1,
        explanationVi:
          "Thông báo nói về việc bảo trì hệ thống điện định kỳ vào thứ Bảy ('electrical system will undergo routine maintenance').",
      },
      {
        question: "What are employees advised to do on Friday evening?",
        options: [
          "Clean their desks",
          "Turn off the air conditioning",
          "Save their files",
          "Return their ID badges",
        ],
        correctIndex: 2,
        explanationVi:
          "Câu gần cuối: 'please save your files on Friday evening' (lưu lại tài liệu vào tối thứ Sáu).",
      },
      {
        question: "When will normal service resume?",
        options: ["At 8:00 AM", "At 12:00 PM", "At 1:00 PM", "On Monday morning"],
        correctIndex: 2,
        explanationVi:
          "Câu cuối: 'Normal service will resume at 1:00 PM sharp.'",
      },
    ],
    isGenerated: false,
  },
  {
    id: "p4-2",
    part: 4,
    talkType: "Store Advertisement",
    voice: "en-AU-NatashaNeural",
    transcript:
      "Looking to upgrade your home workspace? Visit GreenLeaf Furniture this weekend for our annual spring clearance event! Enjoy up to thirty percent off ergonomic chairs, solid oak desks, and minimalist desk lamps. Plus, shoppers who spend over two hundred dollars receive free next-day delivery anywhere in the city. Visit our showroom on Oak Street or browse online before Sunday at midnight.",
    questions: [
      {
        question: "What is being advertised?",
        options: [
          "A coworking membership",
          "A furniture store sale",
          "An interior design course",
          "A moving company",
        ],
        correctIndex: 1,
        explanationVi:
          "Quảng cáo chương trình giảm giá mùa xuân của cửa hàng nội thất GreenLeaf Furniture.",
      },
      {
        question: "How can customers get free next-day delivery?",
        options: [
          "By ordering before noon",
          "By spending over $200",
          "By signing up for a newsletter",
          "By picking up in store",
        ],
        correctIndex: 1,
        explanationVi:
          "Bài nói nêu rõ: 'shoppers who spend over two hundred dollars receive free next-day delivery'.",
      },
      {
        question: "When does the promotion end?",
        options: ["Friday night", "Saturday afternoon", "Sunday at midnight", "Next Tuesday"],
        correctIndex: 2,
        explanationVi:
          "Câu cuối: 'before Sunday at midnight'.",
      },
    ],
    isGenerated: false,
  },
  {
    id: "p4-3",
    part: 4,
    talkType: "Recorded Voicemail",
    voice: "en-GB-SoniaNeural",
    transcript:
      "Hi Daniel, this is Claire from Apex Recruitment calling about your interview for the junior analyst position. Unfortunately, our hiring manager has been delayed on a flight from Singapore, so we need to move our Thursday 9:00 AM meeting to Friday at 11:00 AM instead. Please give me a quick call back at 555-0194 or reply to my email to let me know if the new time works for you. Thanks so much!",
    questions: [
      {
        question: "Why is Claire calling Daniel?",
        options: [
          "To offer him a promotion",
          "To reschedule a job interview",
          "To ask for his references",
          "To confirm a flight booking",
        ],
        correctIndex: 1,
        explanationVi:
          "Claire gọi để dời lịch phỏng vấn vị trí junior analyst sang thứ Sáu.",
      },
      {
        question: "Why does the meeting time need to change?",
        options: [
          "The office is being painted",
          "Daniel requested a later date",
          "The hiring manager's flight was delayed",
          "The conference room is double-booked",
        ],
        correctIndex: 2,
        explanationVi:
          "Lý do: 'our hiring manager has been delayed on a flight from Singapore'.",
      },
      {
        question: "When is the newly proposed interview time?",
        options: [
          "Thursday at 9:00 AM",
          "Thursday at 11:00 AM",
          "Friday at 9:00 AM",
          "Friday at 11:00 AM",
        ],
        correctIndex: 3,
        explanationVi:
          "Lịch mới là: 'Friday at 11:00 AM instead'.",
      },
    ],
    isGenerated: false,
  },
];
