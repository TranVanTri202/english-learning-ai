import type { ToeicPart3ItemDto } from "@english-learning/contracts";

export const CURATED_TOEIC_PART3: ToeicPart3ItemDto[] = [
  {
    id: "p3-1",
    part: 3,
    contextLabel: "Office · Printer Maintenance",
    lines: [
      {
        speaker: "Woman",
        voice: "en-US-AriaNeural",
        text: "Hi Mark, the main printer on the fourth floor is jamming again, and I need to print fifty copies of the client proposal before two o'clock.",
      },
      {
        speaker: "Man",
        voice: "en-GB-RyanNeural",
        text: "Oh, I already called IT support about that this morning. A technician is coming at one-thirty to replace the paper roller.",
      },
      {
        speaker: "Woman",
        voice: "en-US-AriaNeural",
        text: "That might cut it a bit close. Is there another color printer I can use in the meantime?",
      },
      {
        speaker: "Man",
        voice: "en-GB-RyanNeural",
        text: "Yes, use the one inside the marketing department on the second floor. Just let Rachel know before you send the file.",
      },
    ],
    questions: [
      {
        question: "What problem does the woman mention?",
        options: [
          "Her laptop will not connect to Wi-Fi.",
          "A printer on the fourth floor is malfunctioning.",
          "The client proposal has missing pages.",
          "She missed an earlier IT meeting.",
        ],
        correctIndex: 1,
        explanationVi:
          "Người phụ nữ nói máy in chính ở tầng 4 lại bị kẹt giấy ('jamming again').",
        explanationEn: "The woman says the main printer on the 4th floor is 'jamming again'.",
      },
      {
        question: "What is scheduled to happen at 1:30?",
        options: [
          "A client will arrive for a presentation.",
          "The marketing team will relocate.",
          "A technician will fix a printer part.",
          "Rachel will leave for the day.",
        ],
        correctIndex: 2,
        explanationVi:
          "Người đàn ông cho biết kỹ thuật viên sẽ đến lúc 1:30 để thay con lăn giấy.",
        explanationEn: "The man states a technician will arrive at 1:30 PM to replace the paper roller.",
      },
      {
        question: "What does the man suggest the woman do?",
        options: [
          "Postpone the client meeting.",
          "Print the documents on another floor.",
          "Email the proposal instead of printing it.",
          "Ask Rachel to deliver the paper.",
        ],
        correctIndex: 1,
        explanationVi:
          "Anh ấy gợi ý dùng máy in ở phòng Marketing trên tầng 2.",
        explanationEn: "He suggests using the printer in the Marketing room on the 2nd floor.",
      },
    ],
    isGenerated: false,
  },
  {
    id: "p3-2",
    part: 3,
    contextLabel: "Restaurant · Catering Order",
    lines: [
      {
        speaker: "Man",
        voice: "en-AU-WilliamNeural",
        text: "Good afternoon, Harbor Bistro. How can I help you?",
      },
      {
        speaker: "Woman",
        voice: "en-CA-ClaraNeural",
        text: "Hi, I placed a catering order for thirty lunch boxes under the name Elena Rostova for tomorrow at noon. I need to add five vegetarian meals.",
      },
      {
        speaker: "Man",
        voice: "en-AU-WilliamNeural",
        text: "Let me pull up your order... Yes, thirty boxes. Adding five vegetarian options is no problem at all since you called more than twenty-four hours in advance.",
      },
      {
        speaker: "Woman",
        voice: "en-CA-ClaraNeural",
        text: "Wonderful. Could your driver also call me when he arrives at the East Gate loading dock? Security requires a visitor badge.",
      },
    ],
    questions: [
      {
        question: "Why is the woman calling?",
        options: [
          "To cancel a restaurant reservation",
          "To modify a food delivery order",
          "To complain about missing items",
          "To apply for a catering job",
        ],
        correctIndex: 1,
        explanationVi:
          "Cô ấy gọi để thêm 5 suất ăn chay vào đơn đặt cơm trưa đã đặt trước.",
        explanationEn: "She called to add five vegetarian meals to a pre-ordered lunch.",
      },
      {
        question: "Why can the restaurant easily accommodate the change?",
        options: [
          "The order has not been paid yet.",
          "The chef already prepared extra meals.",
          "The request was made early enough.",
          "The vegetarian menu is discounted.",
        ],
        correctIndex: 2,
        explanationVi:
          "Nhân viên nói việc thêm món không thành vấn đề vì cô gọi trước hơn 24 giờ.",
        explanationEn: "The staff said adding the meals was not a problem because she called more than 24 hours in advance.",
      },
      {
        question: "What does the woman ask the driver to do?",
        options: [
          "Park in the underground garage",
          "Bring extra napkins and utensils",
          "Phone her upon arrival",
          "Sign a form at the main lobby",
        ],
        correctIndex: 2,
        explanationVi:
          "Cô ấy nhờ tài xế gọi điện cho mình khi đến cổng East Gate.",
        explanationEn: "She asked the driver to call her upon arrival at the East Gate.",
      },
    ],
    isGenerated: false,
  },
  {
    id: "p3-3",
    part: 3,
    contextLabel: "Travel · Hotel Check-in",
    lines: [
      {
        speaker: "Woman",
        voice: "en-GB-SoniaNeural",
        text: "Welcome to the Grandview Hotel. Are you checking in?",
      },
      {
        speaker: "Man",
        voice: "en-US-AndrewNeural",
        text: "Yes, I have a reservation for three nights under Daniel Brooks. I requested a quiet room away from the elevator if possible.",
      },
      {
        speaker: "Woman",
        voice: "en-GB-SoniaNeural",
        text: "Let's see... We do have a corner room available on the eighth floor overlooking the courtyard. Would you like me to assign you there?",
      },
      {
        speaker: "Man",
        voice: "en-US-AndrewNeural",
        text: "That sounds ideal. Also, does my booking include breakfast?",
      },
      {
        speaker: "Woman",
        voice: "en-GB-SoniaNeural",
        text: "It does. Breakfast is served in the Garden Cafe from six-thirty to ten every morning.",
      },
    ],
    questions: [
      {
        question: "What kind of room did the man request?",
        options: [
          "A room on the ground floor",
          "A suite with a balcony",
          "A quiet room far from the elevator",
          "Two adjoining single rooms",
        ],
        correctIndex: 2,
        explanationVi:
          "Anh ấy yêu cầu một phòng yên tĩnh xa thang máy.",
        explanationEn: "He requested a quiet room away from the elevators.",
      },
      {
        question: "What does the hotel room overlook?",
        options: [
          "The main highway",
          "A courtyard",
          "A swimming pool",
          "The city train station",
        ],
        correctIndex: 1,
        explanationVi:
          "Lễ tân thông báo có phòng góc tầng 8 nhìn ra sân trong ('overlooking the courtyard').",
        explanationEn: "The receptionist informed them that a corner room on the 8th floor is available, 'overlooking the courtyard'.",
      },
      {
        question: "When does breakfast service end?",
        options: ["At 6:30 A.M.", "At 9:00 A.M.", "At 9:30 A.M.", "At 10:00 A.M."],
        correctIndex: 3,
        explanationVi:
          "Bữa sáng phục vụ từ 6:30 đến 10:00 sáng.",
        explanationEn: "Breakfast is served from 6:30 AM to 10:00 AM.",
      },
    ],
    isGenerated: false,
  },
  {
    id: "p3-4",
    part: 3,
    contextLabel: "Retail · Return & Exchange",
    lines: [
      {
        speaker: "Man",
        voice: "en-CA-LiamNeural",
        text: "Hello, I bought this wireless keyboard here last Saturday, but the space bar sticks whenever I type quickly.",
      },
      {
        speaker: "Woman",
        voice: "en-AU-NatashaNeural",
        text: "I'm sorry to hear that. Do you have your receipt and the original packaging?",
      },
      {
        speaker: "Man",
        voice: "en-CA-LiamNeural",
        text: "Yes, everything is right here in the bag. Ideally, I'd just like to swap it for another unit of the same model.",
      },
      {
        speaker: "Woman",
        voice: "en-AU-NatashaNeural",
        text: "We just sold our last one this morning, unfortunately. I can either issue a full refund to your card or order a replacement to be delivered to your home by Wednesday.",
      },
    ],
    questions: [
      {
        question: "What is wrong with the keyboard?",
        options: [
          "The battery does not charge.",
          "One of the keys gets stuck.",
          "It is missing a USB receiver.",
          "The backlight will not turn off.",
        ],
        correctIndex: 1,
        explanationVi:
          "Khách hàng nói phím cách ('space bar') bị kẹt khi gõ nhanh.",
        explanationEn: "The customer said the 'space bar' gets stuck when typing quickly.",
      },
      {
        question: "Why can't the woman exchange the item immediately?",
        options: [
          "The warranty has expired.",
          "The man forgot his receipt.",
          "The store is temporarily out of stock.",
          "The model was discontinued.",
        ],
        correctIndex: 2,
        explanationVi:
          "Cửa hàng vừa bán chiếc cuối cùng sáng nay nên tạm hết hàng.",
        explanationEn: "The store just sold its last one this morning and is temporarily out of stock.",
      },
      {
        question: "What option does the woman offer besides a refund?",
        options: [
          "A store credit voucher",
          "Free repair by a technician",
          "Home delivery of a new unit",
          "An upgrade to a wired keyboard",
        ],
        correctIndex: 2,
        explanationVi:
          "Cô ấy đề nghị đặt hàng giao tận nhà vào thứ Tư.",
        explanationEn: "She proposed scheduling a home delivery for Wednesday.",
      },
    ],
    isGenerated: false,
  },
  {
    id: "p3-5",
    part: 3,
    contextLabel: "HR · Onboarding Schedule",
    lines: [
      {
        speaker: "Woman",
        voice: "en-US-AriaNeural",
        text: "Carlos, have you finalized the welcome packets for the six interns starting next Monday?",
      },
      {
        speaker: "Man",
        voice: "en-US-AndrewNeural",
        text: "Almost. I'm just waiting for Security to activate their building access badges.",
      },
      {
        speaker: "Woman",
        voice: "en-US-AriaNeural",
        text: "Great. Also, remember we moved their morning orientation from Room 204 to the Boardroom because of the larger group size.",
      },
      {
        speaker: "Man",
        voice: "en-US-AndrewNeural",
        text: "Got it. I'll update the schedule sheet before printing it.",
      },
    ],
    questions: [
      {
        question: "Who are the welcome packets for?",
        options: [
          "Visiting clients",
          "New interns",
          "Board members",
          "Security officers",
        ],
        correctIndex: 1,
        explanationVi:
          "Họ đang chuẩn bị bộ tài liệu chào mừng cho 6 thực tập sinh mới.",
        explanationEn: "They are preparing welcome kits for six new interns.",
      },
      {
        question: "What is the man waiting for?",
        options: [
          "Updated laptop passwords",
          "Signed employment contracts",
          "Activated entry badges",
          "Printed training manuals",
        ],
        correctIndex: 2,
        explanationVi:
          "Anh ấy đang chờ bộ phận an ninh kích hoạt thẻ ra vào tòa nhà.",
        explanationEn: "He is waiting for security to activate his building access card.",
      },
      {
        question: "Why was the orientation room changed?",
        options: [
          "Room 204 is being painted.",
          "The projector in Room 204 broke.",
          "More space is needed for the group.",
          "The Boardroom has better acoustics.",
        ],
        correctIndex: 2,
        explanationVi:
          "Phòng được đổi sang Boardroom vì nhóm thực tập sinh đông hơn ('larger group size').",
        explanationEn: "The room was changed to the Boardroom due to the 'larger group size' of interns.",
      },
    ],
    isGenerated: false,
  },
  {
    id: "p3-6",
    part: 3,
    contextLabel: "Logistics · Delayed Shipment",
    lines: [
      {
        speaker: "Man",
        voice: "en-GB-RyanNeural",
        text: "Hannah, did the shipment of ceramic tiles from Valencia arrive on the morning truck?",
      },
      {
        speaker: "Woman",
        voice: "en-GB-SoniaNeural",
        text: "No, the freight company called an hour ago. Heavy fog at the port delayed unloading until midday.",
      },
      {
        speaker: "Man",
        voice: "en-GB-RyanNeural",
        text: "That's frustrating. Our installation crew is supposed to start at the Greenway Hotel tomorrow at eight.",
      },
      {
        speaker: "Woman",
        voice: "en-GB-SoniaNeural",
        text: "Don't worry—the driver promised to deliver directly to our warehouse by five P.M. today, so we'll still load the vans tonight.",
      },
    ],
    questions: [
      {
        question: "What caused the delivery delay?",
        options: [
          "A mechanical issue with the truck",
          "Poor weather conditions at the port",
          "An incorrect shipping address",
          "A shortage of warehouse staff",
        ],
        correctIndex: 1,
        explanationVi:
          "Sương mù dày đặc ở cảng ('Heavy fog at the port') làm chậm việc bốc dỡ.",
        explanationEn: "Heavy fog at the port is slowing down the unloading process.",
      },
      {
        question: "Where will the crew work tomorrow morning?",
        options: [
          "At a residential apartment",
          "At the Valencia port",
          "At the Greenway Hotel",
          "At the main warehouse",
        ],
        correctIndex: 2,
        explanationVi:
          "Đội lắp đặt dự kiến bắt đầu thi công ở Greenway Hotel lúc 8 giờ sáng mai.",
        explanationEn: "The installation team is scheduled to begin work at the Greenway Hotel at 8 AM tomorrow.",
      },
      {
        question: "When is the shipment expected at the warehouse?",
        options: [
          "At noon today",
          "By 5:00 P.M. today",
          "At 8:00 A.M. tomorrow",
          "Next Monday morning",
        ],
        correctIndex: 1,
        explanationVi:
          "Tài xế hứa giao thẳng đến kho trước 5 giờ chiều nay.",
        explanationEn: "The driver promised direct delivery to the warehouse by 5 PM today.",
      },
    ],
    isGenerated: false,
  },
  {
    id: "p3-7",
    part: 3,
    contextLabel: "IT Support · Software Access",
    lines: [
      {
        speaker: "Woman",
        voice: "en-AU-NatashaNeural",
        text: "Hi, I'm calling from Accounting. Ever since the system update last night, I haven't been able to open our payroll software.",
      },
      {
        speaker: "Man",
        voice: "en-US-AndrewNeural",
        text: "Let me check your user profile. What error message appears on your screen?",
      },
      {
        speaker: "Woman",
        voice: "en-AU-NatashaNeural",
        text: "It says 'Access denied—license expired.'",
      },
      {
        speaker: "Man",
        voice: "en-US-AndrewNeural",
        text: "Aha, the update reset a few department permissions. I'm refreshing your license key right now—just restart the app in two minutes.",
      },
    ],
    questions: [
      {
        question: "Which department does the woman work in?",
        options: ["Human Resources", "IT Support", "Accounting", "Sales"],
        correctIndex: 2,
        explanationVi:
          "Cô ấy giới thiệu mình gọi từ phòng Kế toán ('Accounting').",
        explanationEn: "She introduced herself as calling from 'Accounting'.",
      },
      {
        question: "What happened right before the problem started?",
        options: [
          "She changed her password.",
          "A system update took place.",
          "She received a new laptop.",
          "The office power went out.",
        ],
        correctIndex: 1,
        explanationVi:
          "Sự cố xảy ra ngay sau bản cập nhật hệ thống tối qua.",
        explanationEn: "The issue occurred shortly after last night's system update.",
      },
      {
        question: "What does the man tell the woman to do?",
        options: [
          "Reinstall the operating system",
          "Bring her computer to IT",
          "Restart the application shortly",
          "Use a colleague's account",
        ],
        correctIndex: 2,
        explanationVi:
          "Anh ấy bảo cô ấy khởi động lại ứng dụng sau 2 phút.",
        explanationEn: "He told her to restart the application after two minutes.",
      },
    ],
    isGenerated: false,
  },
  {
    id: "p3-8",
    part: 3,
    contextLabel: "Event Planning · Conference Venue",
    lines: [
      {
        speaker: "Man",
        voice: "en-CA-LiamNeural",
        text: "Have we chosen a venue for the annual tech summit in October?",
      },
      {
        speaker: "Woman",
        voice: "en-US-AriaNeural",
        text: "We're deciding between the Riverside Convention Center and the Metro Hall. Metro Hall is cheaper, but Riverside has three breakout rooms and better parking.",
      },
      {
        speaker: "Man",
        voice: "en-CA-LiamNeural",
        text: "Since we're expecting over four hundred attendees and running parallel workshops, those breakout rooms are essential.",
      },
      {
        speaker: "Woman",
        voice: "en-US-AriaNeural",
        text: "Agreed. I'll call Riverside today to lock in the reservation.",
      },
    ],
    questions: [
      {
        question: "What advantage does Metro Hall have?",
        options: [
          "More breakout rooms",
          "Lower cost",
          "Larger parking lot",
          "Closer to the airport",
        ],
        correctIndex: 1,
        explanationVi:
          "Metro Hall có ưu điểm là giá rẻ hơn ('cheaper').",
        explanationEn: "Metro Hall has the advantage of being 'cheaper'.",
      },
      {
        question: "Why do they decide on the Riverside Convention Center?",
        options: [
          "It offers free catering.",
          "It can host parallel workshops.",
          "Metro Hall is already booked.",
          "It is within walking distance.",
        ],
        correctIndex: 1,
        explanationVi:
          "Họ cần các phòng nhỏ ('breakout rooms') cho các hội thảo song song.",
        explanationEn: "They need 'breakout rooms' for parallel workshops.",
      },
      {
        question: "What will the woman do next?",
        options: [
          "Send invitations to speakers",
          "Compare catering menus",
          "Contact the venue to book it",
          "Visit Metro Hall in person",
        ],
        correctIndex: 2,
        explanationVi:
          "Cô ấy sẽ gọi cho Riverside hôm nay để chốt đặt chỗ.",
        explanationEn: "She will call Riverside today to finalize the booking.",
      },
    ],
    isGenerated: false,
  },
  {
    id: "p3-9",
    part: 3,
    contextLabel: "Medical · Clinic Appointment",
    lines: [
      {
        speaker: "Woman",
        voice: "en-CA-ClaraNeural",
        text: "Oakwood Dental Clinic, good morning. How may I assist you?",
      },
      {
        speaker: "Man",
        voice: "en-GB-RyanNeural",
        text: "Hi, I have a cleaning scheduled with Dr. Lin this Thursday at three, but my company just scheduled an urgent client call at that time.",
      },
      {
        speaker: "Woman",
        voice: "en-CA-ClaraNeural",
        text: "No problem. Dr. Lin has an opening on Friday morning at nine-fifteen, or next Tuesday afternoon at four.",
      },
      {
        speaker: "Man",
        voice: "en-GB-RyanNeural",
        text: "Friday at nine-fifteen works great. Thank you!",
      },
    ],
    questions: [
      {
        question: "Why does the man need to reschedule?",
        options: [
          "He is going out of town.",
          "He has a conflicting work call.",
          "He feels unwell today.",
          "Dr. Lin is unavailable.",
        ],
        correctIndex: 1,
        explanationVi:
          "Công ty anh ấy vừa xếp một cuộc gọi khẩn với khách hàng trùng giờ hẹn.",
        explanationEn: "His company just scheduled an urgent client call that conflicts with his appointment.",
      },
      {
        question: "When is the man's new appointment?",
        options: [
          "Thursday at 3:00 P.M.",
          "Friday at 9:15 A.M.",
          "Tuesday at 4:00 P.M.",
          "Monday at 9:15 A.M.",
        ],
        correctIndex: 1,
        explanationVi:
          "Anh ấy chọn lịch trống vào sáng thứ Sáu lúc 9:15.",
        explanationEn: "He chose an available slot on Friday morning at 9:15 AM.",
      },
      {
        question: "What type of clinic did the man call?",
        options: [
          "An eye clinic",
          "A dental clinic",
          "A physical therapy center",
          "A veterinary clinic",
        ],
        correctIndex: 1,
        explanationVi:
          "Người nghe máy xưng là 'Oakwood Dental Clinic' (phòng khám nha khoa).",
        explanationEn: "The person who answered identified themselves as 'Oakwood Dental Clinic'.",
      },
    ],
    isGenerated: false,
  },
  {
    id: "p3-10",
    part: 3,
    contextLabel: "Marketing · Ad Campaign Review",
    lines: [
      {
        speaker: "Man",
        voice: "en-AU-WilliamNeural",
        text: "Priya, the online banner ads for our summer running shoes have been live for two weeks. How are the click-through rates looking?",
      },
      {
        speaker: "Woman",
        voice: "en-US-AriaNeural",
        text: "Pretty strong on mobile—up eighteen percent compared to last year. However, desktop engagement is lower than expected.",
      },
      {
        speaker: "Man",
        voice: "en-AU-WilliamNeural",
        text: "Interesting. Should we shift more of our budget toward mobile video ads?",
      },
      {
        speaker: "Woman",
        voice: "en-US-AriaNeural",
        text: "Yes, let's reallocate thirty percent of the desktop budget starting next Monday.",
      },
    ],
    questions: [
      {
        question: "What product are the speakers promoting?",
        options: [
          "Athletic footwear",
          "Winter jackets",
          "Smartwatches",
          "Sports drinks",
        ],
        correctIndex: 0,
        explanationVi:
          "Họ đang chạy quảng cáo cho dòng giày chạy bộ mùa hè ('summer running shoes').",
        explanationEn: "They are running a promotion for their 'summer running shoes'.",
      },
      {
        question: "What trend does the woman report?",
        options: [
          "Desktop ads are outperforming mobile.",
          "Mobile click-through rates increased.",
          "Overall sales dropped by 18 percent.",
          "Video ads are too expensive.",
        ],
        correctIndex: 1,
        explanationVi:
          "Tỷ lệ nhấp trên thiết bị di động tăng 18% so với năm ngoái.",
        explanationEn: "Click-through rates on mobile devices have increased by 18% compared to last year.",
      },
      {
        question: "What do the speakers decide to do?",
        options: [
          "End the campaign early",
          "Hire a new design agency",
          "Move part of the budget to mobile",
          "Lower the price of the shoes",
        ],
        correctIndex: 2,
        explanationVi:
          "Họ quyết định chuyển 30% ngân sách desktop sang quảng cáo di động.",
        explanationEn: "They decided to shift 30% of their desktop budget to mobile advertising.",
      },
    ],
    isGenerated: false,
  },
  {
    id: "p3-11",
    part: 3,
    contextLabel: "Building Management · Elevator Repair",
    lines: [
      {
        speaker: "Woman",
        voice: "en-GB-SoniaNeural",
        text: "Excuse me, is the freight elevator working yet? We have three pallets of office chairs waiting on the loading dock.",
      },
      {
        speaker: "Man",
        voice: "en-CA-LiamNeural",
        text: "Not yet. The safety inspector found a worn cable, so it's shut down until four o'clock.",
      },
      {
        speaker: "Woman",
        voice: "en-GB-SoniaNeural",
        text: "Oh no, our movers are leaving at three-thirty.",
      },
      {
        speaker: "Man",
        voice: "en-CA-LiamNeural",
        text: "You can store the chairs in the ground-floor storage room overnight, and my crew will move them upstairs tomorrow morning.",
      },
    ],
    questions: [
      {
        question: "Why is the freight elevator out of service?",
        options: [
          "A power outage occurred.",
          "A worn cable needs attention.",
          "It is being repainted.",
          "The doors are jammed.",
        ],
        correctIndex: 1,
        explanationVi:
          "Thanh tra an toàn phát hiện dây cáp bị mòn ('worn cable').",
        explanationEn: "The safety inspector found a worn cable.",
      },
      {
        question: "What is the woman's concern?",
        options: [
          "The chairs might get rained on.",
          "The moving crew leaves before 4:00.",
          "The storage room is locked.",
          "The wrong chairs were delivered.",
        ],
        correctIndex: 1,
        explanationVi:
          "Đội chuyển đồ rời đi lúc 3:30, trước khi thang máy hoạt động lại lúc 4:00.",
        explanationEn: "The moving crew left at 3:30, before the elevators were back in service at 4:00.",
      },
      {
        question: "What solution does the man offer?",
        options: [
          "Using the passenger elevator",
          "Paying the movers overtime",
          "Storing the items downstairs overnight",
          "Returning the chairs to the supplier",
        ],
        correctIndex: 2,
        explanationVi:
          "Anh ấy đề nghị cất ghế ở phòng kho tầng trệt qua đêm và đội của anh sẽ chuyển lên sáng mai.",
        explanationEn: "He suggested storing the chairs in the ground-floor storage room overnight, and his team would move them upstairs tomorrow morning.",
      },
    ],
    isGenerated: false,
  },
  {
    id: "p3-12",
    part: 3,
    contextLabel: "Banking · Business Account",
    lines: [
      {
        speaker: "Man",
        voice: "en-US-AndrewNeural",
        text: "Good morning. I'd like to open a business checking account for my bakery.",
      },
      {
        speaker: "Woman",
        voice: "en-CA-ClaraNeural",
        text: "Certainly! Did you bring your business registration certificate and your photo ID?",
      },
      {
        speaker: "Man",
        voice: "en-US-AndrewNeural",
        text: "I have my driver's license, and I have a digital copy of the registration on my phone—is that acceptable?",
      },
      {
        speaker: "Woman",
        voice: "en-CA-ClaraNeural",
        text: "Yes, you can email the PDF to our branch address, and I'll print it out for the file right here.",
      },
    ],
    questions: [
      {
        question: "What kind of business does the man own?",
        options: ["A bookstore", "A bakery", "A travel agency", "A coffee roastery"],
        correctIndex: 1,
        explanationVi:
          "Anh ấy muốn mở tài khoản doanh nghiệp cho tiệm bánh ('bakery').",
        explanationEn: "He wants to open a business account for the bakery.",
      },
      {
        question: "How does the man have his registration document?",
        options: [
          "As a laminated paper copy",
          "Stored on his mobile phone",
          "Inside a sealed envelope",
          "At his accountant's office",
        ],
        correctIndex: 1,
        explanationVi:
          "Anh ấy có bản kỹ thuật số lưu trên điện thoại.",
        explanationEn: "He has a digital copy saved on his phone.",
      },
      {
        question: "What will the woman do with the emailed PDF?",
        options: [
          "Forward it to headquarters",
          "Print it for the bank's records",
          "Send it to the city hall",
          "Delete it after checking",
        ],
        correctIndex: 1,
        explanationVi:
          "Nhân viên ngân hàng sẽ in bản PDF đó ra để lưu hồ sơ.",
        explanationEn: "The bank teller will print out the PDF for the records.",
      },
    ],
    isGenerated: false,
  },
  {
    id: "p3-13",
    part: 3,
    contextLabel: "Airport · Gate Change & Lounge",
    lines: [
      {
        speaker: "Woman",
        voice: "en-AU-NatashaNeural",
        text: "Excuse me, the board says Flight 408 to Toronto has moved from Gate 12 to Gate 27. Is that far?",
      },
      {
        speaker: "Man",
        voice: "en-GB-RyanNeural",
        text: "It's in the West Wing, about a ten-minute walk from here—or you can take the shuttle train right behind the coffee shop.",
      },
      {
        speaker: "Woman",
        voice: "en-AU-NatashaNeural",
        text: "Thanks, I'll take the shuttle. Do you know if boarding has started yet?",
      },
      {
        speaker: "Man",
        voice: "en-GB-RyanNeural",
        text: "Not for another twenty-five minutes, so you have plenty of time.",
      },
    ],
    questions: [
      {
        question: "Where is Gate 27 located?",
        options: [
          "On the lower level",
          "In the West Wing",
          "Next to Gate 12",
          "Across from baggage claim",
        ],
        correctIndex: 1,
        explanationVi:
          "Nhân viên chỉ dẫn Cổng 27 nằm ở khu West Wing.",
        explanationEn: "The employee directed them to Gate 27 in the West Wing.",
      },
      {
        question: "How does the woman decide to reach the gate?",
        options: [
          "By walking briskly",
          "By taking the shuttle train",
          "By requesting an airport cart",
          "By taking an escalator",
        ],
        correctIndex: 1,
        explanationVi:
          "Cô ấy nói sẽ đi tàu trung chuyển ('take the shuttle').",
        explanationEn: "She said she would take the shuttle.",
      },
      {
        question: "How soon will boarding begin?",
        options: [
          "Immediately",
          "In 10 minutes",
          "In 25 minutes",
          "In an hour",
        ],
        correctIndex: 2,
        explanationVi:
          "Nhân viên nói 25 phút nữa mới bắt đầu lên máy bay.",
        explanationEn: "The agent said boarding wouldn't begin for another 25 minutes.",
      },
    ],
    isGenerated: false,
  },
  {
    id: "p3-14",
    part: 3,
    contextLabel: "Publishing · Magazine Deadline",
    lines: [
      {
        speaker: "Man",
        voice: "en-CA-LiamNeural",
        text: "Claire, did the photographer send over the high-resolution images for the cover story?",
      },
      {
        speaker: "Woman",
        voice: "en-US-AriaNeural",
        text: "He uploaded six shots this morning, and the editorial team already picked the one with the city skyline.",
      },
      {
        speaker: "Man",
        voice: "en-CA-LiamNeural",
        text: "Great! Does the layout still need any text adjustments before we send it to the printer tonight?",
      },
      {
        speaker: "Woman",
        voice: "en-US-AriaNeural",
        text: "Just one small thing: the author asked us to shorten the subtitle so it fits on a single line.",
      },
    ],
    questions: [
      {
        question: "What was chosen for the cover story?",
        options: [
          "A portrait of the author",
          "A photograph of the city skyline",
          "An illustration of a bridge",
          "A black-and-white archive photo",
        ],
        correctIndex: 1,
        explanationVi:
          "Ban biên tập đã chọn bức ảnh chụp đường chân trời thành phố ('city skyline').",
        explanationEn: "The editorial team selected the photograph of the city skyline.",
      },
      {
        question: "When will the magazine be sent to the printer?",
        options: ["This morning", "Tonight", "Tomorrow afternoon", "Next week"],
        correctIndex: 1,
        explanationVi:
          "Người đàn ông nhắc việc gửi file cho nhà in vào tối nay ('tonight').",
        explanationEn: "The man reminded them to send the files to the printer tonight.",
      },
      {
        question: "What final change is needed?",
        options: [
          "Correcting a spelling error",
          "Cropping the cover photo",
          "Shortening a subtitle",
          "Adding a page number",
        ],
        correctIndex: 2,
        explanationVi:
          "Tác giả yêu cầu rút ngắn tiêu đề phụ ('shorten the subtitle') cho vừa một dòng.",
        explanationEn: "The author requested that the subtitle be shortened to fit on one line.",
      },
    ],
    isGenerated: false,
  },
  {
    id: "p3-15",
    part: 3,
    contextLabel: "Gym · Membership Inquiry",
    lines: [
      {
        speaker: "Woman",
        voice: "en-GB-SoniaNeural",
        text: "Hi, I'm interested in signing up for a monthly membership, especially for the evening yoga classes.",
      },
      {
        speaker: "Man",
        voice: "en-US-AndrewNeural",
        text: "Welcome to Peak Fitness! Our standard plan includes the weight room and cardio equipment, while the Plus plan includes unlimited group classes like yoga and cycling.",
      },
      {
        speaker: "Woman",
        voice: "en-GB-SoniaNeural",
        text: "I'd definitely want the Plus plan then. Is there a sign-up fee?",
      },
      {
        speaker: "Man",
        voice: "en-US-AndrewNeural",
        text: "We're actually waiving the registration fee all this month, and you get a free session with a personal trainer.",
      },
    ],
    questions: [
      {
        question: "Why does the woman choose the Plus plan?",
        options: [
          "It includes locker rental.",
          "It covers group fitness classes.",
          "It allows access to multiple branches.",
          "It has no cancellation penalty.",
        ],
        correctIndex: 1,
        explanationVi:
          "Gói Plus bao gồm các lớp tập nhóm không giới hạn như yoga mà cô ấy muốn tham gia.",
        explanationEn: "The Plus package includes unlimited group classes like yoga, which she wants to join.",
      },
      {
        question: "What promotion is currently offered?",
        options: [
          "Half off the first month",
          "No registration fee",
          "Free workout gear",
          "Two guest passes",
        ],
        correctIndex: 1,
        explanationVi:
          "Phòng tập đang miễn phí đăng ký ('waiving the registration fee') trong tháng này.",
        explanationEn: "The gym is waiving the registration fee this month.",
      },
      {
        question: "What bonus comes with the membership?",
        options: [
          "A nutrition guidebook",
          "A complimentary trainer session",
          "Free parking validation",
          "A discounted smoothie card",
        ],
        correctIndex: 1,
        explanationVi:
          "Hội viên mới được tặng một buổi tập miễn phí với huấn luyện viên cá nhân.",
        explanationEn: "New members receive a complimentary session with a personal trainer.",
      },
    ],
    isGenerated: false,
  },
  {
    id: "p3-16",
    part: 3,
    contextLabel: "Real Estate · Office Lease",
    lines: [
      {
        speaker: "Man",
        voice: "en-AU-WilliamNeural",
        text: "Ms. Kim, thank you for touring Suite 500 with me today. What do you think of the space for your architecture firm?",
      },
      {
        speaker: "Woman",
        voice: "en-CA-ClaraNeural",
        text: "The natural lighting is fantastic, and the open floor plan fits our drafting tables well. My only concern is whether the lease includes utilities.",
      },
      {
        speaker: "Man",
        voice: "en-AU-WilliamNeural",
        text: "Water and heating are covered in the monthly rent, though electricity is billed separately based on usage.",
      },
      {
        speaker: "Woman",
        voice: "en-CA-ClaraNeural",
        text: "That's reasonable. Could you email me the draft lease so our legal advisor can review it?",
      },
    ],
    questions: [
      {
        question: "What type of company does the woman represent?",
        options: [
          "A law firm",
          "An architecture firm",
          "An accounting agency",
          "A software startup",
        ],
        correctIndex: 1,
        explanationVi:
          "Người môi giới nhắc đến công ty kiến trúc ('architecture firm') của cô ấy.",
        explanationEn: "The broker mentioned her architecture firm.",
      },
      {
        question: "Which utility is NOT included in the rent?",
        options: ["Water", "Heating", "Electricity", "Trash collection"],
        correctIndex: 2,
        explanationVi:
          "Tiền điện ('electricity') được tính hóa đơn riêng theo mức sử dụng.",
        explanationEn: "Electricity is billed separately based on usage.",
      },
      {
        question: "What does the woman ask for at the end?",
        options: [
          "A second tour tomorrow",
          "A discount on the deposit",
          "A draft contract by email",
          "Measurements of the windows",
        ],
        correctIndex: 2,
        explanationVi:
          "Cô ấy nhờ gửi email bản nháp hợp đồng thuê để cố vấn pháp lý xem xét.",
        explanationEn: "She asked to have the draft lease agreement emailed for her legal counsel to review.",
      },
    ],
    isGenerated: false,
  },
  {
    id: "p3-17",
    part: 3,
    contextLabel: "Factory · Safety Inspection",
    lines: [
      {
        speaker: "Woman",
        voice: "en-US-AriaNeural",
        text: "Tom, the regional safety inspector just arrived at the main gate. Are the assembly line floors clear?",
      },
      {
        speaker: "Man",
        voice: "en-GB-RyanNeural",
        text: "Yes, we finished sweeping and organizing the tool racks an hour ago. Everyone is wearing their protective eyewear too.",
      },
      {
        speaker: "Woman",
        voice: "en-US-AriaNeural",
        text: "Good. Make sure the maintenance logbooks for the packaging machines are on the supervisor's desk—she always checks those first.",
      },
      {
        speaker: "Man",
        voice: "en-GB-RyanNeural",
        text: "Already placed them there this morning.",
      },
    ],
    questions: [
      {
        question: "Who has just arrived at the facility?",
        options: [
          "A new plant manager",
          "A regional safety inspector",
          "A packaging machine vendor",
          "A group of trainees",
        ],
        correctIndex: 1,
        explanationVi:
          "Thanh tra an toàn khu vực ('regional safety inspector') vừa tới cổng chính.",
        explanationEn: "The regional safety inspector has just arrived at the main entrance.",
      },
      {
        question: "What did the workers do an hour ago?",
        options: [
          "Shut down the assembly line",
          "Cleaned floors and arranged tools",
          "Replaced protective eyewear",
          "Updated the payroll system",
        ],
        correctIndex: 1,
        explanationVi:
          "Họ đã quét dọn sàn và sắp xếp giá dụng cụ xong cách đây 1 giờ.",
        explanationEn: "They finished cleaning the floors and organizing the tool racks an hour ago.",
      },
      {
        question: "Where are the maintenance logbooks?",
        options: [
          "Inside the security booth",
          "On the supervisor's desk",
          "Next to the main gate",
          "In the tool storage room",
        ],
        correctIndex: 1,
        explanationVi:
          "Sổ nhật ký bảo trì đã được đặt trên bàn của giám sát viên.",
        explanationEn: "The maintenance logbook has been placed on the supervisor's desk.",
      },
    ],
    isGenerated: false,
  },
  {
    id: "p3-18",
    part: 3,
    contextLabel: "Library · Digital Archive",
    lines: [
      {
        speaker: "Man",
        voice: "en-CA-LiamNeural",
        text: "Excuse me, I'm researching local newspaper articles from the 1970s. Where are those stored?",
      },
      {
        speaker: "Woman",
        voice: "en-AU-NatashaNeural",
        text: "Most of our historical newspapers have been digitized! You can search them directly from the computers in the Reference Section on the second floor.",
      },
      {
        speaker: "Man",
        voice: "en-CA-LiamNeural",
        text: "Oh, that's much faster than scrolling through microfilm. Can I save articles to a flash drive?",
      },
      {
        speaker: "Woman",
        voice: "en-AU-NatashaNeural",
        text: "Yes, or you can email PDFs straight to yourself for free.",
      },
    ],
    questions: [
      {
        question: "What is the man looking for?",
        options: [
          "Recent business magazines",
          "Old local newspaper articles",
          "City zoning maps",
          "Audio recordings of speeches",
        ],
        correctIndex: 1,
        explanationVi:
          "Anh ấy đang tìm các bài báo địa phương từ thập niên 1970.",
        explanationEn: "He is looking for local articles from the 1970s.",
      },
      {
        question: "Where should the man go?",
        options: [
          "To the basement archive",
          "To the first-floor front desk",
          "To the second-floor Reference Section",
          "To the computer repair lab",
        ],
        correctIndex: 2,
        explanationVi:
          "Thủ thư hướng dẫn lên khu Tra cứu (Reference Section) ở tầng 2.",
        explanationEn: "The librarian directed him to the Reference Section on the second floor.",
      },
      {
        question: "How can the man keep copies of the articles?",
        options: [
          "By purchasing photocopies at the desk",
          "By saving them or emailing PDFs",
          "By borrowing the bound volumes",
          "By scanning microfilm",
        ],
        correctIndex: 1,
        explanationVi:
          "Anh ấy có thể lưu vào USB hoặc tự gửi PDF qua email miễn phí.",
        explanationEn: "He can save it to a USB drive or email himself the PDF for free.",
      },
    ],
    isGenerated: false,
  },
  {
    id: "p3-19",
    part: 3,
    contextLabel: "Auto Repair · Car Pickup",
    lines: [
      {
        speaker: "Woman",
        voice: "en-GB-SoniaNeural",
        text: "Hello, this is Anna from Apex Auto Service calling for Mr. Chen. Your sedan is ready for pickup.",
      },
      {
        speaker: "Man",
        voice: "en-US-AndrewNeural",
        text: "Great news! Were the brake pads the only thing that needed replacing?",
      },
      {
        speaker: "Woman",
        voice: "en-GB-SoniaNeural",
        text: "Yes, we replaced the front brake pads and rotated the tires as part of the standard checkup. Your total comes to two hundred forty dollars.",
      },
      {
        speaker: "Man",
        voice: "en-US-AndrewNeural",
        text: "Thanks. I'll be over around five-fifteen after I leave the office.",
      },
    ],
    questions: [
      {
        question: "Why does Anna call Mr. Chen?",
        options: [
          "To get approval for an extra repair",
          "To let him know his car is ready",
          "To reschedule his service appointment",
          "To ask about his insurance policy",
        ],
        correctIndex: 1,
        explanationVi:
          "Cô ấy gọi báo xe của ông Chen đã sửa xong và có thể đến lấy.",
        explanationEn: "She called to report that Mr. Chen's car was ready for pickup.",
      },
      {
        question: "What service was performed in addition to replacing brake pads?",
        options: [
          "An oil change",
          "Windshield replacement",
          "Tire rotation",
          "Battery testing",
        ],
        correctIndex: 2,
        explanationVi:
          "Ngoài thay má phanh trước, gara còn đảo lốp ('rotated the tires').",
        explanationEn: "In addition to replacing the front brake pads, the garage also rotated the tires.",
      },
      {
        question: "When will Mr. Chen pick up his vehicle?",
        options: [
          "At noon",
          "At 2:40 P.M.",
          "Around 5:15 P.M.",
          "Tomorrow morning",
        ],
        correctIndex: 2,
        explanationVi:
          "Anh ấy sẽ qua lấy xe khoảng 5:15 chiều sau khi tan làm.",
        explanationEn: "He will pick up the car around 5:15 PM after work.",
      },
    ],
    isGenerated: false,
  },
  {
    id: "p3-20",
    part: 3,
    contextLabel: "Train Station · Ticket Upgrade",
    lines: [
      {
        speaker: "Man",
        voice: "en-AU-WilliamNeural",
        text: "Hi, I have a standard-class ticket for the ten-thirty express train to Boston. Is it possible to upgrade to business class?",
      },
      {
        speaker: "Woman",
        voice: "en-CA-ClaraNeural",
        text: "Let me check seat availability... Yes, there are two window seats left in Car 3. The upgrade fee is twenty-five dollars.",
      },
      {
        speaker: "Man",
        voice: "en-AU-WilliamNeural",
        text: "Perfect, I have a lot of laptop work to finish on the ride. Here is my credit card.",
      },
      {
        speaker: "Woman",
        voice: "en-CA-ClaraNeural",
        text: "Thank you. Here is your new boarding pass—enjoy the extra legroom and complimentary Wi-Fi!",
      },
    ],
    questions: [
      {
        question: "Where is the man traveling?",
        options: ["To New York", "To Toronto", "To Boston", "To Chicago"],
        correctIndex: 2,
        explanationVi:
          "Anh ấy đi chuyến tàu tốc hành lúc 10:30 tới Boston.",
        explanationEn: "He took the 10:30 express train to Boston.",
      },
      {
        question: "Why does the man want to upgrade?",
        options: [
          "He missed his earlier train.",
          "He needs to work on his laptop.",
          "Standard class is sold out.",
          "He wants a free meal.",
        ],
        correctIndex: 1,
        explanationVi:
          "Anh ấy có nhiều việc phải làm trên laptop suốt chuyến đi.",
        explanationEn: "He has a lot of work to do on his laptop during the trip.",
      },
      {
        question: "Which car will the man sit in?",
        options: ["Car 1", "Car 2", "Car 3", "Car 5"],
        correctIndex: 2,
        explanationVi:
          "Nhân viên bán vé cho biết còn ghế cạnh cửa sổ ở toa số 3 ('Car 3').",
        explanationEn: "The ticket agent said there were still window seats available in Car 3.",
      },
    ],
    isGenerated: false,
  },
  {
    id: "p3-21",
    part: 3,
    contextLabel: "IT Support · Printer Malfunction",
    lines: [
      { speaker: "Woman", voice: "en-US-AriaNeural", text: "Hi Carlos, the color printer on the fourth floor is jamming every time I send a brochure." },
      { speaker: "Man", voice: "en-GB-RyanNeural", text: "Thanks for letting me know, Hannah. Are you using the heavy glossy paper from the supply closet?" },
      { speaker: "Woman", voice: "en-US-AriaNeural", text: "Yes, we need 50 copies for the trade show tomorrow morning." },
      { speaker: "Man", voice: "en-GB-RyanNeural", text: "That model only handles standard paper. Use the heavy-duty printer in Room 210 instead—I'll unlock the queue for you." },
    ],
    questions: [
      {
        question: "Why is Hannah printing brochures?",
        options: ["For a staff training", "For a trade show", "For a client invoice", "For an annual audit"],
        correctIndex: 1,
        explanationVi: "Hannah nói cô ấy cần 50 bản cho hội chợ thương mại ('trade show') sáng mai.",
        explanationEn: "Hannah mentions she needs 50 copies for tomorrow morning's trade show.",
      },
      {
        question: "What caused the printer to jam?",
        options: ["Low toner levels", "A network outage", "Heavy glossy paper", "An outdated driver"],
        correctIndex: 2,
        explanationVi: "Carlos giải thích máy in đó chỉ dùng giấy thường, không hỗ trợ giấy bóng dày.",
        explanationEn: "Carlos explains the printer only handles standard paper, not heavy glossy paper.",
      },
      {
        question: "What does Carlos advise Hannah to do?",
        options: ["Order a new printer", "Use the printer in Room 210", "Print fewer copies", "Wait until tomorrow afternoon"],
        correctIndex: 1,
        explanationVi: "Carlos bảo cô dùng máy in công suất lớn ở phòng 210.",
        explanationEn: "Carlos tells her to use the heavy-duty printer in Room 210.",
      },
    ],
    isGenerated: false,
  },
  {
    id: "p3-22",
    part: 3,
    contextLabel: "Hotel Front Desk · Room Upgrade",
    lines: [
      { speaker: "Man", voice: "en-CA-LiamNeural", text: "Good evening. I have a reservation under David Chen for three nights." },
      { speaker: "Woman", voice: "en-AU-NatashaNeural", text: "Welcome, Mr. Chen. I see you booked a standard queen room, though our street-facing rooms are noisy tonight due to roadwork." },
      { speaker: "Man", voice: "en-CA-LiamNeural", text: "Oh, I have an early presentation tomorrow, so I really need to sleep well." },
      { speaker: "Woman", voice: "en-AU-NatashaNeural", text: "I can move you to a quiet courtyard suite on the ninth floor at no extra charge." },
    ],
    questions: [
      {
        question: "Why might the standard room be noisy?",
        options: ["A wedding reception is downstairs.", "Roadwork is happening outside.", "The elevator is under repair.", "Air conditioning is loud."],
        correctIndex: 1,
        explanationVi: "Nhân viên lễ tân cho biết có thi công đường ('roadwork') ở phía mặt phố tối nay.",
        explanationEn: "The receptionist notes that street-facing rooms are noisy due to roadwork tonight.",
      },
      {
        question: "Why is quietness especially important to Mr. Chen?",
        options: ["He is recovering from a cold.", "He has an early presentation tomorrow.", "He is taking an online exam.", "He works night shifts."],
        correctIndex: 1,
        explanationVi: "Ông Chen có bài thuyết trình sớm vào sáng mai nên cần ngủ ngon.",
        explanationEn: "Mr. Chen has an early presentation tomorrow and needs a good night's sleep.",
      },
      {
        question: "What does the receptionist offer?",
        options: ["A complimentary upgrade to a courtyard suite", "Free breakfast coupons", "A late checkout on Friday", "Earplugs and a refund"],
        correctIndex: 0,
        explanationVi: "Cô ấy nâng cấp miễn phí cho ông lên phòng suite hướng sân trong yên tĩnh.",
        explanationEn: "She offers a free upgrade to a quiet courtyard suite on the ninth floor.",
      },
    ],
    isGenerated: false,
  },
  {
    id: "p3-23",
    part: 3,
    contextLabel: "Warehouse · Delayed Shipment",
    lines: [
      { speaker: "Woman", voice: "en-GB-SoniaNeural", text: "Mark, has the shipment of ceramic mugs from Valencia arrived yet?" },
      { speaker: "Man", voice: "en-US-AndrewNeural", text: "Not yet. The freight carrier called to say customs clearance took an extra day at the port." },
      { speaker: "Woman", voice: "en-GB-SoniaNeural", text: "That's tight—our retail stores are running low before the holiday sale." },
      { speaker: "Man", voice: "en-US-AndrewNeural", text: "They promised delivery by 7:00 A.M. tomorrow, and I've already scheduled two extra loaders to unpack it right away." },
    ],
    questions: [
      {
        question: "What caused the shipment delay?",
        options: ["Bad weather at sea", "Extra time in customs clearance", "A warehouse strike", "Incorrect shipping labels"],
        correctIndex: 1,
        explanationVi: "Thủ tục thông quan tại cảng mất thêm một ngày ('customs clearance took an extra day').",
        explanationEn: "Customs clearance at the port took an extra day.",
      },
      {
        question: "Why is the woman concerned?",
        options: ["The mugs may be broken.", "Retail stores are low on stock before a sale.", "Storage fees will increase.", "The supplier raised prices."],
        correctIndex: 1,
        explanationVi: "Các cửa hàng bán lẻ đang sắp hết hàng trước đợt giảm giá lễ hội.",
        explanationEn: "Retail stores are running low on inventory ahead of the holiday sale.",
      },
      {
        question: "How did Mark prepare for tomorrow's delivery?",
        options: ["He booked express air freight.", "He scheduled two extra loaders.", "He canceled two store orders.", "He called the supplier for a discount."],
        correctIndex: 1,
        explanationVi: "Mark đã bố trí thêm 2 nhân viên bốc dỡ để mở hàng ngay lúc 7 giờ sáng mai.",
        explanationEn: "Mark arranged for two extra loaders to unpack the shipment immediately at 7:00 A.M.",
      },
    ],
    isGenerated: false,
  },
  {
    id: "p3-24",
    part: 3,
    contextLabel: "Marketing · Video Ad Budget",
    lines: [
      { speaker: "Man", voice: "en-US-AndrewNeural", text: "Sofia, I reviewed the quote from BrightFrame Studio for our autumn product video." },
      { speaker: "Woman", voice: "en-US-AriaNeural", text: "Is it within our $8,000 marketing budget?" },
      { speaker: "Man", voice: "en-US-AndrewNeural", text: "The base package is $6,800, but adding drone footage pushes it to $8,900." },
      { speaker: "Woman", voice: "en-US-AriaNeural", text: "Let's skip the drone shots and put that remaining $1,200 toward social media ad placement instead." },
    ],
    questions: [
      {
        question: "What is the team's total budget for the campaign?",
        options: ["$6,800", "$8,000", "$8,900", "$9,200"],
        correctIndex: 1,
        explanationVi: "Sofia hỏi liệu báo giá có nằm trong ngân sách $8,000 hay không.",
        explanationEn: "Sofia states their marketing budget is $8,000.",
      },
      {
        question: "What would push the quote over budget?",
        options: ["Hiring extra actors", "Adding drone footage", "Translating subtitles", "Renting studio lighting"],
        correctIndex: 1,
        explanationVi: "Thêm cảnh quay flycam ('drone footage') đẩy chi phí lên $8,900.",
        explanationEn: "Adding drone footage would raise the cost to $8,900.",
      },
      {
        question: "How will the remaining $1,200 be used?",
        options: ["For social media ad placement", "For a product launch party", "For packaging redesign", "For printing flyers"],
        correctIndex: 0,
        explanationVi: "Sofia đề xuất dùng $1,200 còn lại để chạy quảng cáo trên mạng xã hội.",
        explanationEn: "Sofia decides to put the remaining $1,200 toward social media ad placement.",
      },
    ],
    isGenerated: false,
  },
  {
    id: "p3-25",
    part: 3,
    contextLabel: "HR · New Hire Onboarding",
    lines: [
      { speaker: "Woman", voice: "en-CA-ClaraNeural", text: "Welcome to your first day, Leo. Have you set up your company email yet?" },
      { speaker: "Man", voice: "en-AU-WilliamNeural", text: "Not yet—I didn't receive the temporary password link in my personal inbox." },
      { speaker: "Woman", voice: "en-CA-ClaraNeural", text: "Let me check. Oh, our system had a typo in your last name. Let me fix that and resend it." },
      { speaker: "Man", voice: "en-AU-WilliamNeural", text: "Great, thanks! While we wait, should I head to the security office for my ID badge?" },
    ],
    questions: [
      {
        question: "Why couldn't Leo set up his company email?",
        options: ["His laptop hasn't arrived.", "He didn't receive the password link.", "The email server is down.", "He forgot his employee ID."],
        correctIndex: 1,
        explanationVi: "Leo chưa nhận được đường dẫn mật khẩu tạm trong hộp thư cá nhân.",
        explanationEn: "Leo did not receive the temporary password link in his personal inbox.",
      },
      {
        question: "What caused the issue?",
        options: ["A typo in his last name", "An expired security certificate", "A full inbox", "Wrong department code"],
        correctIndex: 0,
        explanationVi: "Hệ thống bị gõ sai chính tả họ của Leo ('a typo in your last name').",
        explanationEn: "The system had a misspelling (typo) in Leo's last name.",
      },
      {
        question: "Where does Leo plan to go next?",
        options: ["To the cafeteria", "To the security office", "To the IT lab", "To the conference room"],
        correctIndex: 1,
        explanationVi: "Leo hỏi xem anh có nên sang phòng bảo vệ để làm thẻ nhân viên không.",
        explanationEn: "Leo asks if he should go to the security office to get his ID badge.",
      },
    ],
    isGenerated: false,
  },
  {
    id: "p3-26",
    part: 3,
    contextLabel: "Restaurant · Catering Order Change",
    lines: [
      { speaker: "Man", voice: "en-GB-RyanNeural", text: "Hello, this is Paul from Evergreen Legal. We ordered 30 lunch boxes for Friday, but we need to add 10 more." },
      { speaker: "Woman", voice: "en-US-AriaNeural", text: "No problem, Paul. Would you like the same mix of chicken wraps and vegetarian salads?" },
      { speaker: "Man", voice: "en-GB-RyanNeural", text: "Actually, could all 10 extra boxes be vegetarian? Several visiting guests requested plant-based options." },
      { speaker: "Woman", voice: "en-US-AriaNeural", text: "Of course. I'll update the total to 40 boxes and email you the revised invoice." },
    ],
    questions: [
      {
        question: "Why is Paul calling?",
        options: ["To cancel a catering order", "To add 10 more lunch boxes", "To change the delivery address", "To complain about cold food"],
        correctIndex: 1,
        explanationVi: "Paul gọi để đặt thêm 10 suất ăn trưa cho thứ Sáu.",
        explanationEn: "Paul calls to add 10 more lunch boxes to his Friday order.",
      },
      {
        question: "What special request does Paul make for the extra boxes?",
        options: ["Gluten-free bread", "All vegetarian options", "Extra beverages", "Earlier delivery at 10 A.M."],
        correctIndex: 1,
        explanationVi: "Anh yêu cầu cả 10 hộp thêm đều là đồ chay ('vegetarian').",
        explanationEn: "He asks for all 10 additional boxes to be vegetarian.",
      },
      {
        question: "What will the woman send Paul?",
        options: ["A revised invoice by email", "A paper menu by courier", "A refund receipt", "A discount voucher"],
        correctIndex: 0,
        explanationVi: "Cô ấy sẽ cập nhật lên 40 hộp và gửi hóa đơn điều chỉnh qua email.",
        explanationEn: "She will email him a revised invoice reflecting the 40-box total.",
      },
    ],
    isGenerated: false,
  },
  {
    id: "p3-27",
    part: 3,
    contextLabel: "Clinic · Appointment Rescheduling",
    lines: [
      { speaker: "Woman", voice: "en-AU-NatashaNeural", text: "Good morning, Oakwood Dental. How may I help you?" },
      { speaker: "Man", voice: "en-US-AndrewNeural", text: "Hi, I'm scheduled for a cleaning with Dr. Patel at 2:00 P.M. tomorrow, but a client meeting just came up." },
      { speaker: "Woman", voice: "en-AU-NatashaNeural", text: "Let's see... Dr. Patel is booked all week, but Dr. Evans has an opening on Thursday at 4:30 P.M." },
      { speaker: "Man", voice: "en-US-AndrewNeural", text: "Thursday at 4:30 works great. Please book me with Dr. Evans." },
    ],
    questions: [
      {
        question: "Why does the man need to reschedule?",
        options: ["He is feeling unwell.", "A client meeting came up.", "His car broke down.", "He is traveling out of town."],
        correctIndex: 1,
        explanationVi: "Anh ấy có cuộc họp khách hàng đột xuất ('a client meeting just came up').",
        explanationEn: "A client meeting came up at the time of his original appointment.",
      },
      {
        question: "Why can't he see Dr. Patel this week?",
        options: ["Dr. Patel is on vacation.", "Dr. Patel is fully booked.", "Dr. Patel only works mornings.", "Dr. Patel moved to another clinic."],
        correctIndex: 1,
        explanationVi: "Bác sĩ Patel đã kín lịch cả tuần ('booked all week').",
        explanationEn: "Dr. Patel is completely booked for the rest of the week.",
      },
      {
        question: "When is the man's new appointment?",
        options: ["Tomorrow at 2:00 P.M.", "Wednesday at 4:30 P.M.", "Thursday at 4:30 P.M.", "Friday at 2:00 P.M."],
        correctIndex: 2,
        explanationVi: "Lịch hẹn mới là thứ Năm lúc 4:30 chiều với bác sĩ Evans.",
        explanationEn: "His new appointment is on Thursday at 4:30 P.M. with Dr. Evans.",
      },
    ],
    isGenerated: false,
  },
  {
    id: "p3-28",
    part: 3,
    contextLabel: "Factory · Equipment Maintenance",
    lines: [
      { speaker: "Man", voice: "en-CA-LiamNeural", text: "Elena, did the technician finish calibrating the packaging line?" },
      { speaker: "Woman", voice: "en-GB-SoniaNeural", text: "Almost, but he found a worn belt on Conveyor 2 that needs replacing before we restart." },
      { speaker: "Man", voice: "en-CA-LiamNeural", text: "Do we keep spare belts in the maintenance room?" },
      { speaker: "Woman", voice: "en-GB-SoniaNeural", text: "Yes, I already grabbed one for him. Production should resume by 1:30 P.M." },
    ],
    questions: [
      {
        question: "What problem did the technician discover?",
        options: ["A power surge", "A worn belt on Conveyor 2", "A software glitch", "A leaking oil tank"],
        correctIndex: 1,
        explanationVi: "Kỹ thuật viên phát hiện dây đai bị mòn trên băng chuyền số 2.",
        explanationEn: "The technician found a worn belt on Conveyor 2.",
      },
      {
        question: "Where did Elena get the replacement part?",
        options: ["From a local hardware store", "From the maintenance room", "From the supplier's van", "From Conveyor 1"],
        correctIndex: 1,
        explanationVi: "Cô đã lấy dây đai dự phòng ngay trong phòng bảo trì ('maintenance room').",
        explanationEn: "She got a spare belt from the maintenance room.",
      },
      {
        question: "When is production expected to resume?",
        options: ["At 12:30 P.M.", "At 1:30 P.M.", "At 2:00 P.M.", "Tomorrow morning"],
        correctIndex: 1,
        explanationVi: "Dây chuyền sản xuất sẽ chạy lại vào lúc 1:30 chiều.",
        explanationEn: "Production is expected to resume by 1:30 P.M.",
      },
    ],
    isGenerated: false,
  },
  {
    id: "p3-29",
    part: 3,
    contextLabel: "Bank · Corporate Account Inquiry",
    lines: [
      { speaker: "Woman", voice: "en-US-AriaNeural", text: "Good afternoon. I'd like to open a business checking account for my consulting firm." },
      { speaker: "Man", voice: "en-US-AndrewNeural", text: "Certainly! Did you bring your business registration certificate and tax ID number?" },
      { speaker: "Woman", voice: "en-US-AriaNeural", text: "I have the tax ID with me, but I left the original registration certificate at my office." },
      { speaker: "Man", voice: "en-US-AndrewNeural", text: "We can start the application today, and you can upload a scanned PDF of the certificate tonight." },
    ],
    questions: [
      {
        question: "What does the woman want to do?",
        options: ["Apply for a home mortgage", "Open a business checking account", "Dispute a credit card charge", "Order foreign currency"],
        correctIndex: 1,
        explanationVi: "Cô muốn mở tài khoản thanh toán doanh nghiệp cho công ty tư vấn.",
        explanationEn: "She wants to open a business checking account for her consulting firm.",
      },
      {
        question: "What document did she forget to bring?",
        options: ["Her passport", "Her tax ID number", "Her business registration certificate", "Her utility bill"],
        correctIndex: 2,
        explanationVi: "Cô để quên giấy đăng ký kinh doanh bản gốc tại văn phòng.",
        explanationEn: "She left the original business registration certificate at her office.",
      },
      {
        question: "How can she submit the missing document?",
        options: ["By mailing a photocopy next week", "By uploading a scanned PDF tonight", "By bringing it in next month", "By faxing it from the lobby"],
        correctIndex: 1,
        explanationVi: "Nhân viên ngân hàng nói cô có thể tải lên bản scan PDF vào tối nay.",
        explanationEn: "She can upload a scanned PDF of the certificate tonight.",
      },
    ],
    isGenerated: false,
  },
  {
    id: "p3-30",
    part: 3,
    contextLabel: "Office · Conference Travel",
    lines: [
      { speaker: "Man", voice: "en-AU-WilliamNeural", text: "Nadia, have you booked your flight to Chicago for next month's summit?" },
      { speaker: "Woman", voice: "en-CA-ClaraNeural", text: "I was about to, but the direct morning flights are almost sold out." },
      { speaker: "Man", voice: "en-AU-WilliamNeural", text: "Try taking the evening flight on Sunday instead—accounting approved one extra hotel night so we arrive rested." },
      { speaker: "Woman", voice: "en-CA-ClaraNeural", text: "Oh, that's much better! I'll book the Sunday evening flight right now." },
    ],
    questions: [
      {
        question: "Why hasn't Nadia booked her flight yet?",
        options: ["She was waiting for visa approval.", "Direct morning flights are nearly sold out.", "The summit dates changed.", "She prefers taking the train."],
        correctIndex: 1,
        explanationVi: "Các chuyến bay thẳng buổi sáng gần như đã hết vé.",
        explanationEn: "The direct morning flights to Chicago are almost sold out.",
      },
      {
        question: "What did the accounting department approve?",
        options: ["Business class seats", "One extra hotel night", "A rental car upgrade", "Meal stipends for guests"],
        correctIndex: 1,
        explanationVi: "Phòng kế toán đã duyệt thêm 1 đêm khách sạn cho chuyến bay tối Chủ nhật.",
        explanationEn: "Accounting approved one extra hotel night so they can arrive rested.",
      },
      {
        question: "What will Nadia do next?",
        options: ["Book the Sunday evening flight", "Email the accounting team", "Cancel her hotel room", "Drive to Chicago"],
        correctIndex: 0,
        explanationVi: "Nadia sẽ đặt ngay chuyến bay tối Chủ nhật.",
        explanationEn: "Nadia says she will book the Sunday evening flight right away.",
      },
    ],
    isGenerated: false,
  },
];
