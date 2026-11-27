import type { ToeicPart7ItemDto } from "@english-learning/contracts";

export const CURATED_TOEIC_PART7: ToeicPart7ItemDto[] = [
  {
    id: "p7-1",
    part: 7,
    passageType: "Single",
    title: "Notice · Building Maintenance & Power Test",
    passages: [
      {
        label: "Building Notice",
        content:
          "TO: All Metro Tower Tenants\nDATE: October 12\nSUBJECT: Backup Generator Testing\n\nPlease be advised that Metro Tower Engineering will conduct mandatory testing of the building's emergency backup generators on Saturday, October 19, between 6:00 A.M. and 9:00 A.M. During this three-hour window, main electrical power will be shut off briefly at 6:00 A.M. and again at 8:45 A.M. for approximately five minutes each time while systems switch over.\n\nAlthough elevators and hallway lighting will remain operational on backup power, we strongly recommend shutting down desktop computers and sensitive lab equipment on Friday evening before leaving. Tenants who need uninterrupted server access should contact the Building Management Office at ext. 4410 by Thursday, October 17.",
      },
    ],
    questions: [
      {
        question: "What is the purpose of the notice?",
        options: [
          "To announce a permanent change in elevator hours",
          "To inform tenants about scheduled generator testing",
          "To report an unexpected power outage",
          "To introduce a new building management team",
        ],
        correctIndex: 1,
        explanationVi:
          "Thông báo báo trước về việc kiểm tra máy phát điện dự phòng bắt buộc vào thứ Bảy 19/10.",
      },
      {
        question: "How long will each brief power shutoff last?",
        options: [
          "About 5 minutes",
          "About 15 minutes",
          "About 45 minutes",
          "Three hours",
        ],
        correctIndex: 0,
        explanationVi:
          "Đoạn văn nêu rõ điện chính sẽ ngắt khoảng 5 phút mỗi lần ('approximately five minutes each time').",
      },
      {
        question: "What should tenants do if they require continuous server access?",
        options: [
          "Move equipment to the lobby",
          "Work from home on Friday",
          "Call extension 4410 by October 17",
          "Install personal backup batteries",
        ],
        correctIndex: 2,
        explanationVi:
          "Người thuê cần liên hệ Văn phòng Quản lý Tòa nhà qua số máy lẻ 4410 trước thứ Năm 17/10.",
      },
    ],
    isGenerated: false,
  },
  {
    id: "p7-2",
    part: 7,
    passageType: "Single",
    title: "Article · Local Bakery Expands Wholesale",
    passages: [
      {
        label: "Business News Article",
        content:
          "OAKWOOD — Sunbeam Artisan Bakery, a neighborhood favorite on Elm Street for the past eight years, has officially opened a 6,000-square-foot commercial kitchen in the North Industrial Park. Owner Sofia Alvarez says the new facility will allow Sunbeam to triple its daily production of sourdough loaves and pastries without reducing quality.\n\nWhile the Elm Street shop will continue serving walk-in cafe customers, the industrial kitchen will focus exclusively on wholesale orders for regional hotels, grocery stores, and corporate cafeterias. Ms. Alvarez noted that the bakery has already signed supply agreements with twelve local cafes and plans to hire eight full-time bakers next month.",
      },
    ],
    questions: [
      {
        question: "What did Sunbeam Artisan Bakery recently open?",
        options: [
          "A second retail cafe downtown",
          "A large commercial kitchen",
          "A culinary training school",
          "An online grocery store",
        ],
        correctIndex: 1,
        explanationVi:
          "Tiệm bánh vừa khai trương một bếp thương mại rộng 6.000 feet vuông ở Khu công nghiệp Bắc.",
      },
      {
        question: "What will the new facility focus on?",
        options: [
          "Hosting weekend baking classes",
          "Serving walk-in breakfast diners",
          "Fulfilling wholesale business orders",
          "Testing gluten-free recipes only",
        ],
        correctIndex: 2,
        explanationVi:
          "Bếp công nghiệp mới sẽ tập trung hoàn toàn vào các đơn hàng bán buôn (wholesale orders) cho khách sạn, cửa hàng tạp hóa và căng tin công ty.",
      },
      {
        question: "What is planned for next month?",
        options: [
          "Closing the Elm Street location",
          "Recruiting eight full-time bakers",
          "Raising retail pastry prices",
          "Purchasing delivery trucks",
        ],
        correctIndex: 1,
        explanationVi:
          "Cô Alvarez dự định tuyển thêm 8 thợ làm bánh toàn thời gian vào tháng tới.",
      },
    ],
    isGenerated: false,
  },
  {
    id: "p7-3",
    part: 7,
    passageType: "Double",
    title: "Double Passage · Conference Registration & Email",
    passages: [
      {
        label: "Passage 1: Conference Schedule",
        content:
          "PACIFIC DESIGN SUMMIT — NOVEMBER 14\nVenue: Harborview Convention Center\n\n9:00 A.M. – 10:15 A.M. | Keynote: Sustainable Packaging (Main Hall)\n10:30 A.M. – 12:00 P.M. | Workshop A: Mobile Accessibility (Room 202)\n10:30 A.M. – 12:00 P.M. | Workshop B: 3D Prototyping Tools (Room 205)\n12:00 P.M. – 1:30 P.M. | Networking Lunch (Atrium)\n\nRegistration Fees:\n- Early Bird (before Oct 20): $180\n- Standard (after Oct 20): $240\n* Group discount (3+ attendees from the same company): 15% off.",
      },
      {
        label: "Passage 2: Email",
        content:
          "From: David Chen <dchen@novadesign.com>\nTo: Summit Registration <reg@pacificdesign.org>\nDate: October 15\nSubject: Group Registration Question\n\nHello,\nFour designers from Nova Design Studio—including myself—would like to attend the Pacific Design Summit on November 14. Two of us plan to attend Workshop A, while the other two will join Workshop B. Could you confirm whether the 15% group discount still applies on top of the Early Bird rate if we pay on one company invoice today? Also, one team member has a nut allergy; can the Atrium lunch accommodate this?",
      },
    ],
    questions: [
      {
        question: "How much is the standard registration fee for one person?",
        options: ["$150", "$180", "$204", "$240"],
        correctIndex: 3,
        explanationVi:
          "Mức phí tiêu chuẩn (Standard, sau 20/10) là $240.",
      },
      {
        question: "Where will half of Nova Design Studio's team go at 10:30 A.M.?",
        options: [
          "Main Hall",
          "Room 202 and Room 205",
          "The Atrium",
          "The Convention Lobby",
        ],
        correctIndex: 1,
        explanationVi:
          "2 người dự Workshop A (Room 202) và 2 người dự Workshop B (Room 205) cùng lúc 10:30 A.M.",
      },
      {
        question: "Why is David Chen eligible for the Early Bird rate?",
        options: [
          "He is a keynote speaker.",
          "He emailed before October 20.",
          "He works at Harborview Center.",
          "He registered for Workshop B.",
        ],
        correctIndex: 1,
        explanationVi:
          "Email gửi ngày 15/10, trước hạn chót Early Bird là ngày 20/10.",
      },
      {
        question: "What dietary concern does Mr. Chen mention?",
        options: [
          "A gluten intolerance",
          "A vegetarian preference",
          "A nut allergy",
          "A dairy sensitivity",
        ],
        correctIndex: 2,
        explanationVi:
          "Một thành viên trong nhóm bị dị ứng các loại hạt ('nut allergy').",
      },
    ],
    isGenerated: false,
  },
  {
    id: "p7-4",
    part: 7,
    passageType: "Double",
    title: "Double Passage · Order Invoice & Support Email",
    passages: [
      {
        label: "Passage 1: Order Confirmation",
        content:
          "APEX OFFICE SUPPLY — ORDER #AX-5509\nOrder Date: March 3 | Customer: Brightline Law\n\nItem 1: Ergonomic Mesh Chair (Qty: 4) — $220 each ($880)\nItem 2: Dual Monitor Arm (Qty: 4) — $85 each ($340)\nShipping: Free Ground Freight (Est. Delivery: March 8)\nTotal Paid: $1,220\nNote: Orders over $1,000 qualify for complimentary assembly upon request.",
      },
      {
        label: "Passage 2: Email",
        content:
          "From: Hannah Park <hpark@brightlinelaw.com>\nTo: Support <care@apexoffice.com>\nDate: March 9\nSubject: Order #AX-5509\n\nHi Apex Team,\nOur order was delivered yesterday morning as promised. All four monitor arms arrived intact, and we appreciate the fast shipping. However, only three ergonomic chairs were unloaded from the truck, and the packing slip lists four. Could you check with your warehouse or carrier so we can get the missing chair delivered this week? Also, we would like to request the complimentary assembly service once the fourth chair arrives.",
      },
    ],
    questions: [
      {
        question: "When did Brightline Law receive the shipment?",
        options: ["On March 3", "On March 7", "On March 8", "On March 9"],
        correctIndex: 2,
        explanationVi:
          "Email viết ngày 9/3 nói hàng đã được giao 'yesterday morning' -> tức ngày 8/3 (đúng như dự kiến).",
      },
      {
        question: "What problem does Hannah Park report?",
        options: [
          "A monitor arm was broken.",
          "One chair was missing from the delivery.",
          "She was charged for shipping.",
          "The invoice total was incorrect.",
        ],
        correctIndex: 1,
        explanationVi:
          "Đơn hàng đặt 4 ghế nhưng chỉ có 3 ghế được dỡ xuống xe, thiếu 1 chiếc.",
      },
      {
        question: "Why does Brightline Law qualify for free assembly?",
        options: [
          "They are a returning law firm.",
          "They ordered monitor arms.",
          "Their total exceeded $1,000.",
          "They paid for express shipping.",
        ],
        correctIndex: 2,
        explanationVi:
          "Ghi chú trên hóa đơn: đơn hàng trên $1,000 được miễn phí lắp ráp theo yêu cầu (tổng đơn là $1,220).",
      },
    ],
    isGenerated: false,
  },
  {
    id: "p7-5",
    part: 7,
    passageType: "Single",
    title: "Chat Thread · Client Presentation Prep",
    passages: [
      {
        label: "Team Chat Messages",
        content:
          "9:12 A.M. | Maya: Morning team! Are the slides for the 11:00 A.M. Greenway Hotel pitch ready?\n9:14 A.M. | Leo: Almost—I just updated the Q3 traffic charts on slides 8 and 9. Waiting on Nina for the pricing table.\n9:16 A.M. | Nina: Just uploaded the final pricing sheet to the shared folder! Note that we lowered the installation estimate by 5% as discussed.\n9:18 A.M. | Maya: Awesome, thanks Nina. Leo, once you paste that table in, please export a PDF backup onto the USB drive in case Conference Room B's Wi-Fi drops again.",
      },
    ],
    questions: [
      {
        question: "When will the client presentation take place?",
        options: [
          "At 9:12 A.M.",
          "At 9:18 A.M.",
          "At 11:00 A.M.",
          "At 3:00 P.M.",
        ],
        correctIndex: 2,
        explanationVi:
          "Maya hỏi về slide cho buổi thuyết trình lúc 11:00 A.M.",
      },
      {
        question: "What did Nina recently upload?",
        options: [
          "Traffic charts",
          "An updated pricing table",
          "Hotel floor plans",
          "A PDF backup",
        ],
        correctIndex: 1,
        explanationVi:
          "Nina vừa tải lên bảng báo giá cuối cùng ('final pricing sheet').",
      },
      {
        question: "Why does Maya ask for a PDF on a USB drive?",
        options: [
          "The client requested a printed copy.",
          "Conference Room B has unreliable Wi-Fi.",
          "Leo's laptop battery is low.",
          "Nina cannot attend the meeting.",
        ],
        correctIndex: 1,
        explanationVi:
          "Phòng họp B trước đó bị rớt mạng Wi-Fi nên cần bản PDF dự phòng trên USB.",
      },
    ],
    isGenerated: false,
  },
  {
    id: "p7-6",
    part: 7,
    passageType: "Triple",
    title: "Triple Passage · Hotel Brochure, Booking & Review",
    passages: [
      {
        label: "Passage 1: Resort Amenities",
        content:
          "SILVERBAY RESORT\n- Oceanfront Rooms & Garden Villas\n- Complimentary Airport Shuttle (runs every hour from 6:00 A.M. to 10:00 P.M.)\n- Harbor Spa: Open 9:00 A.M. – 8:00 P.M. (20% discount for Villa guests)\n- Sunset Restaurant: Dinner 5:30 P.M. – 10:00 P.M. (Reservations recommended)",
      },
      {
        label: "Passage 2: Guest Confirmation",
        content:
          "Booking ID: SB-772\nGuest: Daniel Kim\nRoom Type: Garden Villa (2 Nights: May 10–12)\nFlight Arrival: May 10 at 10:45 P.M.\nSpecial Request: Late check-in & dinner reservation for May 11 at 7:00 P.M.",
      },
      {
        label: "Passage 3: Guest Feedback Email",
        content:
          "To: guestcare@silverbayresort.com\nFrom: Daniel Kim\n\nThank you for a relaxing stay! Since my flight landed after the complimentary shuttle stopped running, the front desk kindly arranged a local taxi for me at a fixed rate. The Garden Villa was spotless, and I especially enjoyed my afternoon massage at Harbor Spa on May 11—the staff automatically applied the villa guest discount without me even asking!",
      },
    ],
    questions: [
      {
        question: "Why couldn't Daniel Kim take the complimentary airport shuttle?",
        options: [
          "The shuttle was fully booked.",
          "His flight arrived after 10:00 P.M.",
          "Villa guests are not eligible.",
          "The shuttle was under repair.",
        ],
        correctIndex: 1,
        explanationVi:
          "Xe trung chuyển chạy đến 10:00 P.M., trong khi chuyến bay của Daniel hạ cánh lúc 10:45 P.M.",
      },
      {
        question: "What perk did Mr. Kim receive at Harbor Spa?",
        options: [
          "A free upgrade to a longer session",
          "A 20 percent price reduction",
          "A complimentary dinner voucher",
          "Early morning access before 9:00 A.M.",
        ],
        correctIndex: 1,
        explanationVi:
          "Khách ở Garden Villa được giảm 20% tại Harbor Spa (Passage 1 & 3).",
      },
      {
        question: "How did Mr. Kim travel from the airport to the resort?",
        options: [
          "By rental car",
          "By express train",
          "By a fixed-rate taxi",
          "By hotel shuttle",
        ],
        correctIndex: 2,
        explanationVi:
          "Lễ tân đã sắp xếp cho anh ấy đi taxi địa phương với mức giá cố định ('fixed rate').",
      },
    ],
    isGenerated: false,
  },
  {
    id: "p7-7",
    part: 7,
    passageType: "Single",
    title: "Product Recall & Exchange Notice",
    passages: [
      {
        label: "Safety Notice",
        content:
          "VOLUNTARY PRODUCT NOTICE — BREWMASTER PRO KETTLE (MODEL BM-200)\n\nBrewMaster Appliances has discovered that a small batch of Model BM-200 electric kettles manufactured between January and March may develop a loose handle screw over time. While no injuries have been reported, customer safety is our top priority.\n\nIf the serial number on the base of your kettle begins with '24A' or '24B', please stop using it immediately. Visit www.brewmaster.com/replace to enter your serial number and receive a prepaid shipping label. Upon return, we will send you a brand-new Model BM-210 kettle free of charge, along with a $15 digital gift card.",
      },
    ],
    questions: [
      {
        question: "What issue prompted this notice?",
        options: [
          "An inaccurate temperature display",
          "A potentially loose handle screw",
          "A frayed power cord",
          "Water leaking from the lid",
        ],
        correctIndex: 1,
        explanationVi:
          "Một lô ấm đun nước Model BM-200 có thể bị lỏng ốc tay cầm ('loose handle screw').",
      },
      {
        question: "Which kettles are affected?",
        options: [
          "All BrewMaster models sold this year",
          "Units with serial numbers starting with 24A or 24B",
          "Kettles purchased at discount outlets only",
          "Model BM-210 units made in March",
        ],
        correctIndex: 1,
        explanationVi:
          "Chỉ các sản phẩm có số seri bắt đầu bằng '24A' hoặc '24B' bị ảnh hưởng.",
      },
      {
        question: "What will affected customers receive?",
        options: [
          "A repair toolkit by mail",
          "A full cash refund only",
          "An upgraded kettle model and a $15 gift card",
          "A 15 percent coupon for future orders",
        ],
        correctIndex: 2,
        explanationVi:
          "Khách hàng sẽ nhận được mẫu ấm mới BM-210 miễn phí kèm thẻ quà tặng điện tử trị giá $15.",
      },
    ],
    isGenerated: false,
  },
  {
    id: "p7-8",
    part: 7,
    passageType: "Double",
    title: "Double Passage · Job Ad & Applicant Email",
    passages: [
      {
        label: "Passage 1: Job Advertisement",
        content:
          "GREENFIELD LOGISTICS — HIRING: WAREHOUSE COORDINATOR\nLocation: Tacoma Distribution Hub\nRequirements:\n- 2+ years of inventory or shipping coordination experience\n- Proficiency in spreadsheet software and barcode scanners\n- Ability to work early shifts (6:00 A.M. – 2:30 P.M.)\nTo apply, send your resume and two professional references to jobs@greenfieldlog.com.",
      },
      {
        label: "Passage 2: Application Email",
        content:
          "To: jobs@greenfieldlog.com\nFrom: Marcus Bell <mbell@email.com>\nSubject: Warehouse Coordinator Application\n\nDear Hiring Manager,\nI am writing to apply for the Warehouse Coordinator opening in Tacoma. For the past four years, I have worked as an assistant inventory lead at Cascade Freight, where I managed daily barcode audits and Excel stock reports. I am very comfortable with early-morning schedules. My resume is attached, and I can provide contact details for my two supervisors as soon as an interview is scheduled.",
      },
    ],
    questions: [
      {
        question: "How many years of experience does Marcus Bell have?",
        options: ["1 year", "2 years", "4 years", "6 years"],
        correctIndex: 2,
        explanationVi:
          "Marcus đã làm trợ lý quản lý tồn kho trong 4 năm qua ('For the past four years').",
      },
      {
        question: "What did Marcus forget to include in his email?",
        options: [
          "His resume",
          "Two professional references",
          "His preferred work location",
          "His computer skills",
        ],
        correctIndex: 1,
        explanationVi:
          "Tin tuyển dụng yêu cầu gửi kèm CV và 2 người tham chiếu ('two professional references'), nhưng Marcus nói sẽ gửi sau khi có lịch phỏng vấn.",
      },
      {
        question: "What shift does the job require?",
        options: [
          "6:00 A.M. to 2:30 P.M.",
          "9:00 A.M. to 5:30 P.M.",
          "2:00 P.M. to 10:30 P.M.",
          "Overnight weekend shifts",
        ],
        correctIndex: 0,
        explanationVi:
          "Ca làm việc buổi sáng sớm từ 6:00 A.M. đến 2:30 P.M.",
      },
    ],
    isGenerated: false,
  },
  {
    id: "p7-9",
    part: 7,
    passageType: "Triple",
    title: "Triple Passage · Workshop Flyer, Budget & Summary",
    passages: [
      {
        label: "Passage 1: Catering Menu",
        content:
          "FRESH BITES CORPORATE CATERING\n- Continental Breakfast Box: $14/person\n- Executive Sandwich Platter: $18/person\n- Hot Pasta Buffet: $24/person\nDelivery Fee: $35 (Waived on orders of 25+ people)",
      },
      {
        label: "Passage 2: Internal Email",
        content:
          "From: Priya Nair <pnair@verveagency.com>\nTo: Samira Patel <spatel@verveagency.com>\n\nHi Samira, we have 30 staff attending Friday's all-day training workshop. Our approved lunch budget is $600 total, including any delivery fees. Can you pick the best option from Fresh Bites that stays under budget?",
      },
      {
        label: "Passage 3: Order Receipt",
        content:
          "FRESH BITES RECEIPT — VERVE AGENCY\nItem: Executive Sandwich Platter (30 guests) — $540\nDelivery Fee: $0 (30+ guests waiver applied)\nTotal Charged: $540",
      },
    ],
    questions: [
      {
        question: "Why couldn't Samira order the Hot Pasta Buffet?",
        options: [
          "It is not available on Fridays.",
          "It would exceed the $600 budget.",
          "Fresh Bites ran out of pasta.",
          "Staff preferred breakfast boxes.",
        ],
        correctIndex: 1,
        explanationVi:
          "30 người × $24 = $720, vượt quá ngân sách $600 được duyệt.",
      },
      {
        question: "Why was the $35 delivery fee waived?",
        options: [
          "Verve Agency is a VIP partner.",
          "They ordered for at least 25 people.",
          "Priya picked up the food herself.",
          "The total exceeded $1,000.",
        ],
        correctIndex: 1,
        explanationVi:
          "Phí giao hàng được miễn cho đơn từ 25 người trở lên (đơn này đặt cho 30 người).",
      },
      {
        question: "How much money remained unused from the lunch budget?",
        options: ["$25", "$35", "$60", "$95"],
        correctIndex: 2,
        explanationVi:
          "Ngân sách $600 trừ đi hóa đơn $540 còn dư $60.",
      },
    ],
    isGenerated: false,
  },
  {
    id: "p7-10",
    part: 7,
    passageType: "Single",
    title: "Website FAQ · Museum Membership",
    passages: [
      {
        label: "Membership FAQ",
        content:
          "CITY ART MUSEUM — MEMBERSHIP BENEFITS\n\nQ: Can I bring guests with my Individual Membership?\nA: Individual Members ($65/year) receive unlimited free entry for themselves plus two half-price guest passes per year. Dual Members ($110/year) may bring one complimentary guest on every visit.\n\nQ: Are special exhibitions included?\nA: Yes! All membership tiers include priority entry to seasonal exhibitions without booking timed tickets online. Members also receive a 10% discount at the Museum Cafe and Gift Shop upon showing their digital membership card.",
      },
    ],
    questions: [
      {
        question: "What is included with an Individual Membership?",
        options: [
          "Unlimited free guest entry",
          "Two half-price guest passes annually",
          "Free parking in the city garage",
          "A 20 percent Gift Shop discount",
        ],
        correctIndex: 1,
        explanationVi:
          "Gói Individual ($65/năm) được tặng 2 vé khách giảm nửa giá mỗi năm.",
      },
      {
        question: "What advantage do all members have for special exhibitions?",
        options: [
          "Private evening tours",
          "Priority entry without timed tickets",
          "Free printed exhibition catalogs",
          "Reserved cafe seating",
        ],
        correctIndex: 1,
        explanationVi:
          "Tất cả hạng hội viên đều được vào ưu tiên các triển lãm đặc biệt mà không cần đặt vé theo khung giờ online.",
      },
      {
        question: "What must members show to get a cafe discount?",
        options: [
          "A paper receipt",
          "A photo driver's license",
          "Their digital membership card",
          "A timed exhibition ticket",
        ],
        correctIndex: 2,
        explanationVi:
          "Hội viên xuất trình thẻ hội viên điện tử ('digital membership card') để được giảm 10% tại quán cà phê và cửa hàng quà tặng.",
      },
    ],
    isGenerated: false,
  },
];
