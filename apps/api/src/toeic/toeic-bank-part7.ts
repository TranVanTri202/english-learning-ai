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
        explanationEn: "The announcement warns of mandatory backup generator testing on Saturday, October 19th.",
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
        explanationEn: "The text states that the main power will be shut off for 'approximately five minutes each time'.",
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
        explanationEn: "Tenants must contact the Building Management Office at extension 4410 by Thursday, October 17th.",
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
        explanationEn: "The bakery has opened a new 6,000-square-foot commercial kitchen in the North Industrial Park.",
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
        explanationEn: "The new commercial kitchen will focus entirely on wholesale orders for hotels, grocery stores, and corporate cafeterias.",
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
        explanationEn: "Ms. Alvarez plans to hire eight additional full-time bakers next month.",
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
        explanationEn: "The Standard fee (after October 20th) is $240.",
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
        explanationEn: "Two people attend Workshop A (Room 202) and two attend Workshop B (Room 205) simultaneously at 10:30 A.M.",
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
        explanationEn: "The email was sent on October 15th, before the Early Bird deadline of October 20th.",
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
        explanationEn: "A team member has a nut allergy.",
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
        explanationEn: "The email dated March 9th states the order was delivered 'yesterday morning,' which was March 8th (as expected).",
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
        explanationEn: "The order was for four chairs, but only three were unloaded, meaning one is missing.",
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
        explanationEn: "The invoice note indicates free assembly for orders over $1,000 (the total order was $1,220).",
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
        explanationEn: "Maya is asking about the slides for the 11:00 A.M. presentation.",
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
        explanationEn: "Nina has uploaded the final pricing sheet.",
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
        explanationEn: "Meeting Room B previously lost Wi-Fi connection, requiring a backup PDF on a USB drive.",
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
        explanationEn: "The shuttle bus runs until 10:00 P.M., while Daniel's flight lands at 10:45 P.M.",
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
        explanationEn: "Guests at Garden Villa receive a 20% discount at Harbor Spa (Passages 1 & 3).",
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
        explanationEn: "The reception arranged a local taxi for him at a 'fixed rate'.",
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
        explanationEn: "A batch of Model BM-200 kettles may have a 'loose handle screw'.",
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
        explanationEn: "Only products with serial numbers starting with '24A' or '24B' are affected.",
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
        explanationEn: "Customers will receive a free new BM-210 kettle model with a $15 e-gift card.",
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
        explanationEn: "Marcus has been the inventory management assistant for 'the past four years'.",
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
        explanationEn: "The job posting requested a CV and 'two professional references', but Marcus will send them after the interview is scheduled.",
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
        explanationEn: "The early morning shift is from 6:00 A.M. to 2:30 P.M.",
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
        explanationEn: "30 people × $24 = $720, exceeding the approved budget of $600.",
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
        explanationEn: "Delivery fees are waived for orders of 25 or more people (this order was for 30 people).",
      },
      {
        question: "How much money remained unused from the lunch budget?",
        options: ["$25", "$35", "$60", "$95"],
        correctIndex: 2,
        explanationVi:
          "Ngân sách $600 trừ đi hóa đơn $540 còn dư $60.",
        explanationEn: "The $600 budget minus the $540 invoice leaves a $60 surplus.",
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
        explanationEn: "The Individual plan ($65/year) includes two half-price guest tickets annually.",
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
        explanationEn: "All membership tiers receive priority access to special exhibitions without needing to book timed online tickets.",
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
        explanationEn: "Members present their 'digital membership card' for a 10% discount at the cafe and gift shop.",
      },
    ],
    isGenerated: false,
  },
  {
    id: "p7-11",
    part: 7,
    passageType: "Single",
    title: "Internal Memo · Hybrid Work Guidelines",
    passages: [
      {
        label: "HR Policy Memo",
        content:
          "TO: All Northbridge Analytics Employees\nFROM: Human Resources\nEFFECTIVE: January 1\n\nFollowing our Q4 employee survey, Northbridge Analytics will transition to a permanent hybrid schedule. Employees are expected to work on site Tuesdays and Wednesdays for team collaboration, while Mondays, Thursdays, and Fridays may be worked remotely. Core online availability hours remain 10:00 A.M. to 3:00 P.M. across all departments. Staff wishing to request a home-office equipment stipend of up to $300 should submit receipts through the HR portal by February 15.",
      },
    ],
    questions: [
      {
        question: "Which days must employees work in the office?",
        options: [
          "Mondays and Fridays",
          "Tuesdays and Wednesdays",
          "Thursdays and Fridays",
          "Mondays through Wednesdays",
        ],
        correctIndex: 1,
        explanationVi:
          "Nhân viên làm việc trực tiếp tại văn phòng vào thứ Ba và thứ Tư ('Tuesdays and Wednesdays').",
        explanationEn: "Staff work in the office on 'Tuesdays and Wednesdays'.",
      },
      {
        question: "What are the core online availability hours?",
        options: [
          "8:00 A.M. to 12:00 P.M.",
          "9:00 A.M. to 5:00 P.M.",
          "10:00 A.M. to 3:00 P.M.",
          "1:00 P.M. to 6:00 P.M.",
        ],
        correctIndex: 2,
        explanationVi:
          "Khung giờ online cốt lõi là 10:00 A.M. đến 3:00 P.M.",
        explanationEn: "The core online hours are 10:00 A.M. to 3:00 P.M.",
      },
      {
        question: "What is the deadline to claim the home-office stipend?",
        options: ["January 1", "January 15", "February 15", "March 1"],
        correctIndex: 2,
        explanationVi:
          "Hạn nộp hóa đơn nhận trợ cấp thiết bị làm việc tại nhà là ngày 15 tháng 2.",
        explanationEn: "The deadline for submitting invoices for home office equipment subsidies is February 15th.",
      },
    ],
    isGenerated: false,
  },
  {
    id: "p7-12",
    part: 7,
    passageType: "Single",
    title: "Customer Review · CloudSync Storage",
    passages: [
      {
        label: "Software Review",
        content:
          "★★★★☆ — Reliable Backup for Small Teams\nReviewed by: Owen Patel, Studio Manager\n\nOur architecture studio migrated 12 terabytes of project blueprints to CloudSync six months ago. Upload speeds are noticeably faster than our previous provider, and the version-history tool saved us twice when large CAD files were accidentally overwritten. My only complaint is that the mobile app does not yet support offline viewing for 3D models. Still, at $12 per user per month, CloudSync offers outstanding value.",
      },
    ],
    questions: [
      {
        question: "What feature helped Owen Patel's studio twice?",
        options: [
          "Offline mobile viewing",
          "Automated billing",
          "Version history",
          "Live chat support",
        ],
        correctIndex: 2,
        explanationVi:
          "Công cụ lịch sử phiên bản ('version-history tool') đã cứu họ hai lần khi tệp CAD bị ghi đè nhầm.",
        explanationEn: "The 'version-history tool' saved them twice when CAD files were mistakenly overwritten.",
      },
      {
        question: "What limitation does the reviewer mention?",
        options: [
          "Slow upload speeds",
          "High monthly subscription cost",
          "No offline 3D model viewing on mobile",
          "Frequent server downtime",
        ],
        correctIndex: 2,
        explanationVi:
          "Ứng dụng di động chưa hỗ trợ xem ngoại tuyến các mô hình 3D.",
        explanationEn: "The mobile app does not yet support offline viewing of 3D models.",
      },
      {
        question: "How long has the studio used CloudSync?",
        options: ["One month", "Six months", "One year", "Two years"],
        correctIndex: 1,
        explanationVi:
          "Họ đã chuyển dữ liệu sang CloudSync cách đây 6 tháng.",
        explanationEn: "They migrated their data to CloudSync six months ago.",
      },
    ],
    isGenerated: false,
  },
  {
    id: "p7-13",
    part: 7,
    passageType: "Double",
    title: "Double Passage · Gym Class Schedule & Email",
    passages: [
      {
        label: "Passage 1: Autumn Fitness Schedule",
        content:
          "HARBOR WELLNESS STUDIO — AUTUMN SCHEDULE\n- Sunrise Yoga | Mon & Wed | 6:30 A.M. | Studio A (Instructor: Mei Lin)\n- Core Pilates | Tue & Thu | 12:15 P.M. | Studio B (Instructor: Sarah Ortiz)\n- Spin Express | Mon, Wed, Fri | 5:45 P.M. | Cycle Room (Instructor: Derek Shaw)\n* All classes require online booking at least 2 hours before start time.",
      },
      {
        label: "Passage 2: Member Notice Email",
        content:
          "Subject: Schedule Update for This Wednesday\n\nDear Harbor Wellness Members,\nPlease note that Mei Lin is attending a wellness conference this Wednesday, so Sunrise Yoga will be led by guest instructor Clara Brooks. Additionally, Studio B is having its mirrors replaced on Thursday afternoon, meaning Thursday's Core Pilates class will move to Studio A at the usual time. Spin Express classes are unaffected.",
      },
    ],
    questions: [
      {
        question: "Who will teach Sunrise Yoga this Wednesday?",
        options: ["Mei Lin", "Sarah Ortiz", "Derek Shaw", "Clara Brooks"],
        correctIndex: 3,
        explanationVi:
          "Mei Lin đi dự hội nghị nên giảng viên khách mời Clara Brooks sẽ dạy thay Sunrise Yoga thứ Tư này.",
        explanationEn: "Mei Lin is attending a conference, so guest instructor Clara Brooks will teach Wednesday's Sunrise Yoga class.",
      },
      {
        question: "Where will Thursday's Core Pilates class take place?",
        options: ["Studio A", "Studio B", "Cycle Room", "Main Lobby"],
        correctIndex: 0,
        explanationVi:
          "Studio B thay gương nên lớp Core Pilates thứ Năm chuyển sang Studio A.",
        explanationEn: "Studio B is having its mirrors replaced, so Thursday's Core Pilates class will be moved to Studio A.",
      },
      {
        question: "What time does Thursday's Core Pilates class start?",
        options: ["6:30 A.M.", "12:15 P.M.", "2:00 P.M.", "5:45 P.M."],
        correctIndex: 1,
        explanationVi:
          "Lớp vẫn giữ giờ cũ ('at the usual time') là 12:15 P.M. theo lịch ở Passage 1.",
        explanationEn: "The class will remain 'at the usual time' of 12:15 P.M. as scheduled in Passage 1.",
      },
    ],
    isGenerated: false,
  },
  {
    id: "p7-14",
    part: 7,
    passageType: "Double",
    title: "Double Passage · Trade Show Booth Map & Email",
    passages: [
      {
        label: "Passage 1: Exhibitor Information",
        content:
          "MIDWEST PACKAGING EXPO — EXHIBITOR GUIDE\nSetup Hours: May 2, 1:00 P.M. – 7:00 P.M.\nStandard Booth (10x10 ft): Includes 1 table, 2 chairs, and standard Wi-Fi.\nElectrical Hookup: $90 (must be requested by April 22).\nFreight Dock Access: East Entrance (Gate C) for vehicles under 20 feet.",
      },
      {
        label: "Passage 2: Email",
        content:
          "To: operations@midwestexpo.org\nFrom: Lucas Meyer <lmeyer@ecobox.io>\nDate: April 20\nSubject: Booth #412 Setup Requirements\n\nHello,\nEcoBox Packaging has reserved Standard Booth #412. Because we will run a live demo of our automated box sealer, we would like to add the electrical hookup to our invoice. We will arrive in a 16-foot cargo van at 2:00 P.M. on May 2 to unload our display stands.",
      },
    ],
    questions: [
      {
        question: "Why does Lucas Meyer request an electrical hookup?",
        options: [
          "To power overhead spotlights",
          "To demonstrate an automated box sealer",
          "To charge staff laptops",
          "To run a coffee machine",
        ],
        correctIndex: 1,
        explanationVi:
          "Họ cần điện để chạy thử trực tiếp máy dán thùng tự động ('automated box sealer').",
        explanationEn: "They need electricity to test-run the 'automated box sealer'.",
      },
      {
        question: "Which entrance should EcoBox's van use on May 2?",
        options: [
          "North Main Lobby",
          "West Passenger Drop-off",
          "East Entrance (Gate C)",
          "South Underground Garage",
        ],
        correctIndex: 2,
        explanationVi:
          "Xe tải dài 16 feet (dưới 20 feet) nên dùng lối East Entrance (Gate C).",
        explanationEn: "The truck is 16 feet long (under 20 feet), so it should use the East Entrance (Gate C).",
      },
      {
        question: "Did Lucas request the electrical hookup on time?",
        options: [
          "Yes, he emailed two days before the deadline.",
          "No, the deadline passed on April 15.",
          "No, electrical hookups are sold out.",
          "Yes, setup day is April 22.",
        ],
        correctIndex: 0,
        explanationVi:
          "Hạn chót là 22/4 và Lucas gửi email ngày 20/4 (sớm 2 ngày).",
        explanationEn: "The deadline was April 22nd, and Lucas sent the email on April 20th (two days early).",
      },
    ],
    isGenerated: false,
  },
  {
    id: "p7-15",
    part: 7,
    passageType: "Single",
    title: "Text Message Chain · Delivery Reroute",
    passages: [
      {
        label: "SMS Thread",
        content:
          "10:05 A.M. | Driver (Ben): Hi Ms. Cho, I'm 15 minutes away from your Oak Street office with the floral arrangements for the lobby.\n10:07 A.M. | Ms. Cho: Oh, thanks for the heads-up! Oak Street is blocked by a parade right now. Please turn onto Pine Avenue and pull into the rear loading zone.\n10:08 A.M. | Driver (Ben): Got it—Pine Avenue rear loading zone. Should I ask for you at security?\n10:09 A.M. | Ms. Cho: Ask for Kevin at the service desk; I'm stepping into a board meeting until 11:00.",
      },
    ],
    questions: [
      {
        question: "What is Ben delivering?",
        options: [
          "Catering trays",
          "Office chairs",
          "Floral arrangements",
          "Printed brochures",
        ],
        correctIndex: 2,
        explanationVi:
          "Ben đang giao hoa trang trí ('floral arrangements') cho sảnh.",
        explanationEn: "Ben is delivering 'floral arrangements' to the lobby.",
      },
      {
        question: "Why must Ben change his route?",
        options: [
          "The loading dock is closed.",
          "A parade is blocking Oak Street.",
          "Heavy rain flooded Pine Avenue.",
          "The address on the invoice was wrong.",
        ],
        correctIndex: 1,
        explanationVi:
          "Đường Oak Street đang bị chặn bởi một cuộc diễu hành ('blocked by a parade').",
        explanationEn: "Oak Street is 'blocked by a parade'.",
      },
      {
        question: "Who will receive the delivery?",
        options: ["Ms. Cho", "Ben", "Kevin", "The board chair"],
        correctIndex: 2,
        explanationVi:
          "Cô Cho đang vào họp nên bảo Ben gặp Kevin ở quầy dịch vụ.",
        explanationEn: "Ms. Cho is in a meeting, so she asked Ben to meet Kevin at the service desk.",
      },
    ],
    isGenerated: false,
  },
  {
    id: "p7-16",
    part: 7,
    passageType: "Triple",
    title: "Triple Passage · Airline Promo, Ticket & Receipt",
    passages: [
      {
        label: "Passage 1: Airline Baggage Policy",
        content:
          "SKYWAY AIRLINES — CHECKED BAGGAGE FEES\n- Economy Basic: $35 first bag, $45 second bag\n- Economy Flex: 1st bag FREE, $45 second bag\n- SkyClub Silver Members: 1st & 2nd bags FREE on all fares\n* Oversize/overweight bags (over 23 kg): +$75 surcharge.",
      },
      {
        label: "Passage 2: Flight Itinerary",
        content:
          "Passenger: Nadia Hassan (SkyClub Silver #SC-9041)\nFlight: SW-302 | Chicago to Denver | June 18\nFare Class: Economy Basic\nChecked Bags: 2 suitcases (19 kg and 25 kg)",
      },
      {
        label: "Passage 3: Airport Counter Receipt",
        content:
          "SKYWAY AIRLINES — BAGGAGE RECEIPT\nPassenger: Nadia Hassan\nBag 1 (19 kg): $0 (Silver Member Waiver)\nBag 2 (25 kg): $0 base fee + $75 overweight fee\nTotal Paid: $75",
      },
    ],
    questions: [
      {
        question: "Why did Nadia pay $0 for her first suitcase despite booking Economy Basic?",
        options: [
          "She used a promotional coupon.",
          "She is a SkyClub Silver Member.",
          "Economy Basic includes one free bag.",
          "Her flight was delayed.",
        ],
        correctIndex: 1,
        explanationVi:
          "Hội viên SkyClub Silver được miễn phí 2 kiện hành lý ký gửi trên mọi hạng vé.",
        explanationEn: "SkyClub Silver members receive two free checked bags on all fare types.",
      },
      {
        question: "Why was Nadia charged $75 at the airport?",
        options: [
          "For checking a second suitcase",
          "For upgrading to Economy Flex",
          "Because her second bag weighed over 23 kg",
          "For selecting a window seat",
        ],
        correctIndex: 2,
        explanationVi:
          "Vali thứ hai nặng 25 kg, vượt mức 23 kg nên chịu phụ phí quá cân $75.",
        explanationEn: "The second suitcase weighs 25 kg, exceeding the 23 kg limit, thus incurring a $75 overweight fee.",
      },
      {
        question: "Where is Flight SW-302 flying to?",
        options: ["Chicago", "Denver", "Seattle", "Boston"],
        correctIndex: 1,
        explanationVi:
          "Chuyến bay SW-302 bay từ Chicago đến Denver.",
        explanationEn: "Flight SW-302 travels from Chicago to Denver.",
      },
    ],
    isGenerated: false,
  },
  {
    id: "p7-17",
    part: 7,
    passageType: "Single",
    title: "Press Release · Electric Shuttle Fleet",
    passages: [
      {
        label: "City Transit Press Release",
        content:
          "PORTLAND — Metro Transit announced today that twelve zero-emission electric shuttles will begin operating along the Downtown Loop on September 1. Funded jointly by a federal green-transit grant and city parking revenue, the new vehicles feature low-floor boarding ramps, free passenger Wi-Fi, and real-time GPS tracking via the MetroGo app. Officials estimate the fleet will cut annual fuel costs by $140,000 while providing quieter service every eight minutes during weekday rush hours.",
      },
    ],
    questions: [
      {
        question: "When will the electric shuttles enter service?",
        options: ["Immediately", "August 1", "September 1", "October 1"],
        correctIndex: 2,
        explanationVi:
          "12 xe buýt điện sẽ bắt đầu vận hành vào ngày 1 tháng 9.",
        explanationEn: "Twelve electric buses will begin operating on September 1st.",
      },
      {
        question: "How much is the city expected to save on fuel each year?",
        options: ["$12,000", "$40,000", "$140,000", "$400,000"],
        correctIndex: 2,
        explanationVi:
          "Ước tính đội xe mới giúp tiết kiệm $140,000 tiền nhiên liệu mỗi năm.",
        explanationEn: "The new fleet is estimated to save $140,000 in fuel costs annually.",
      },
      {
        question: "How often will the shuttles run during weekday rush hours?",
        options: [
          "Every 5 minutes",
          "Every 8 minutes",
          "Every 12 minutes",
          "Every 15 minutes",
        ],
        correctIndex: 1,
        explanationVi:
          "Tần suất phục vụ là mỗi 8 phút một chuyến vào giờ cao điểm ngày thường.",
        explanationEn: "Service frequency is every 8 minutes during weekday peak hours.",
      },
    ],
    isGenerated: false,
  },
  {
    id: "p7-18",
    part: 7,
    passageType: "Double",
    title: "Double Passage · Repair Estimate & Approval Email",
    passages: [
      {
        label: "Passage 1: Plumbing Estimate",
        content:
          "CLEARFLOW PLUMBING — ESTIMATE #CF-209\nClient: Maple Leaf Cafe\nWork Scope:\n1. Replace leaking commercial dish-sink valve — $280\n2. Clear main floor drain line — $190\n3. Optional: Install water pressure regulator — $210\nNote: Work takes ~3 hours; water supply must be shut off during repair.",
      },
      {
        label: "Passage 2: Email",
        content:
          "To: dispatch@clearflow.com\nFrom: Ethan Ross <ethan@mapleleafcafe.com>\nSubject: Approval for Estimate #CF-209\n\nHi ClearFlow Team,\nWe approve items 1 and 2 from Estimate #CF-209, as well as the optional water pressure regulator so we can prevent future leaks. Because the cafe is closed to customers on Mondays, please schedule the technician for next Monday at 8:00 A.M. I will be on site to unlock the back kitchen door.",
      },
    ],
    questions: [
      {
        question: "What is the total cost of the work Ethan Ross approved?",
        options: ["$280", "$470", "$490", "$680"],
        correctIndex: 3,
        explanationVi:
          "Ethan duyệt cả 3 hạng mục: $280 + $190 + $210 = $680.",
        explanationEn: "Ethan approved all three items: $280 + $190 + $210 = $680.",
      },
      {
        question: "Why does Ethan schedule the repair for Monday morning?",
        options: [
          "ClearFlow offers a Monday discount.",
          "The cafe is closed to customers on Mondays.",
          "The technician is only free on Mondays.",
          "Water pressure is lowest on Mondays.",
        ],
        correctIndex: 1,
        explanationVi:
          "Quán cà phê đóng cửa không đón khách vào thứ Hai nên tiện ngắt nước sửa chữa.",
        explanationEn: "The coffee shop is closed on Mondays for maintenance, so water service will be temporarily shut off.",
      },
      {
        question: "How long is the plumbing repair expected to take?",
        options: ["1 hour", "2 hours", "About 3 hours", "All day"],
        correctIndex: 2,
        explanationVi:
          "Ghi chú trên báo giá: công việc mất khoảng 3 giờ ('~3 hours').",
        explanationEn: "Note on the quote: the work will take approximately 3 hours ('~3 hours').",
      },
    ],
    isGenerated: false,
  },
  {
    id: "p7-19",
    part: 7,
    passageType: "Double",
    title: "Double Passage · Conference Room Booking & Catering Email",
    passages: [
      {
        label: "Passage 1: Facility Booking Policy",
        content:
          "HARBORVIEW CONFERENCE CENTER — ROOM RESERVATION TERMS\n• Grand Oak Hall (up to 80 guests): $450/half-day, $800/full day\n• Skyline Suite (up to 25 guests): $220/half-day, $390/full day\n• Standard AV Setup (projector, 2 wireless mics): Included free\n• Outside catering is permitted with a $75 cleanup fee unless orders are placed through Harborview Kitchen.",
      },
      {
        label: "Passage 2: Email",
        content:
          "To: events@harborviewcc.com\nFrom: Rachel Kim <r.kim@northstarlabs.com>\nSubject: Reservation Inquiry for May 14\n\nHello,\nWe are hosting a full-day product training workshop for 22 team members on May 14 and would like to reserve the Skyline Suite. We will bring our own boxed lunches from a local deli, so please include the applicable fee on our invoice. Could you also confirm whether a third wireless microphone can be arranged for an extra charge?",
      },
    ],
    questions: [
      {
        question: "How much will NorthStar Labs pay in total for the room and catering fee?",
        options: ["$295", "$390", "$465", "$875"],
        correctIndex: 2,
        explanationVi:
          "Skyline Suite cả ngày giá $390 + phí dọn dẹp đồ ăn ngoài $75 = $465.",
        explanationEn:
          "A full day in the Skyline Suite costs $390 plus the $75 outside-catering cleanup fee, totaling $465.",
      },
      {
        question: "What is included with the room reservation at no extra cost?",
        options: [
          "Boxed lunches from Harborview Kitchen",
          "A projector and two wireless microphones",
          "Three wireless microphones",
          "Outside catering cleanup",
        ],
        correctIndex: 1,
        explanationVi:
          "Chính sách ghi Standard AV Setup (máy chiếu và 2 micro không dây) được miễn phí đi kèm.",
        explanationEn:
          "The reservation terms state that a projector and two wireless microphones are included free.",
      },
      {
        question: "Why does Rachel Kim mention 22 team members?",
        options: [
          "To request a group discount on lunch",
          "To show that the Skyline Suite fits her group size",
          "To cancel part of an earlier booking",
          "To ask for 22 microphones",
        ],
        correctIndex: 1,
        explanationVi:
          "Skyline Suite chứa tối đa 25 khách nên phù hợp với nhóm 22 người của cô ấy.",
        explanationEn:
          "The Skyline Suite accommodates up to 25 guests, making it the right fit for her 22-person workshop.",
      },
    ],
    isGenerated: false,
  },
  {
    id: "p7-20",
    part: 7,
    passageType: "Triple",
    title: "Triple Passage · Software Update Notice, Chat & Support Ticket",
    passages: [
      {
        label: "Passage 1: IT Maintenance Notice",
        content:
          "INTERNAL IT BULLETIN — VERSION 4.2 ROLLOUT\nOn Tuesday, June 3 at 7:00 P.M., IT will upgrade the company's TimeTrack payroll portal to Version 4.2. The system will be offline for 90 minutes. Employees must submit May timesheets before 5:00 P.M. on Tuesday. Note: Version 4.2 requires resetting your Two-Factor Authenticator app on Wednesday morning.",
      },
      {
        label: "Passage 2: Team Chat",
        content:
          "Daniel (9:12 A.M., June 4): Hey Maya, is TimeTrack letting you log in this morning?\nMaya (9:14 A.M.): Yes! You have to scan the new QR code in your Authenticator app first—remember the IT notice?\nDaniel (9:15 A.M.): Oh, I tried scanning it twice, but I keep getting Error Code 403. I already submitted my May hours yesterday at 3 P.M., so at least that's safe.",
      },
      {
        label: "Passage 3: IT Support Ticket #8841",
        content:
          "Submitted by: Daniel Cho (Marketing)\nIssue: Error 403 when re-linking Authenticator app after v4.2 update.\nResolution Notes (IT Helpdesk): Cleared cached SSO token on user account and emailed fresh QR activation link (valid 24 hours). User confirmed login succeeded at 9:42 A.M.",
      },
    ],
    questions: [
      {
        question: "Did Daniel meet the deadline for submitting his May timesheet?",
        options: [
          "No, because the system went offline at 5:00 P.M.",
          "Yes, he submitted it two hours before the deadline.",
          "No, he waited until Wednesday morning.",
          "Yes, IT submitted it on his behalf.",
        ],
        correctIndex: 1,
        explanationVi:
          "Hạn chót là 5:00 P.M. thứ Ba, còn Daniel đã nộp lúc 3:00 P.M. (sớm 2 tiếng).",
        explanationEn:
          "The deadline was 5:00 P.M. on Tuesday, and Daniel submitted his May hours at 3:00 P.M.—two hours early.",
      },
      {
        question: "What caused Daniel to contact IT Support on June 4?",
        options: [
          "His May timesheet disappeared after the update.",
          "He could not connect his Authenticator app due to Error 403.",
          "The payroll portal was still offline at 9:15 A.M.",
          "He forgot his Marketing department password.",
        ],
        correctIndex: 1,
        explanationVi:
          "Daniel gặp lỗi Error Code 403 khi quét mã QR để liên kết lại ứng dụng Authenticator.",
        explanationEn:
          "Daniel encountered Error Code 403 when trying to re-link his Two-Factor Authenticator app after the v4.2 rollout.",
      },
      {
        question: "How did the IT Helpdesk resolve Ticket #8841?",
        options: [
          "By rolling back TimeTrack to Version 4.1",
          "By resetting his SSO token and sending a new QR link",
          "By extending the May timesheet deadline",
          "By disabling Two-Factor Authentication permanently",
        ],
        correctIndex: 1,
        explanationVi:
          "IT đã xóa cached SSO token và gửi link kích hoạt mã QR mới qua email.",
        explanationEn:
          "IT cleared his cached SSO token and emailed a fresh QR activation link, allowing Daniel to log in at 9:42 A.M.",
      },
    ],
    isGenerated: false,
  },
  {
    id: "p7-21",
    part: 7,
    passageType: "Single",
    title: "Notice · Museum Membership Perks Update",
    passages: [
      {
        label: "Member Bulletin",
        content:
          "CITY ART MUSEUM — MEMBERSHIP UPDATE\nStarting July 1, all Annual Plus members will enjoy early-access entry every Sunday from 9:00 A.M. to 10:00 A.M., one hour before general admission opens. In addition, members receive a 15% discount at the Museum Bookstore and two complimentary guest passes per year. Guest passes must be redeemed at the front ticket counter and cannot be applied to special ticketed exhibitions.",
      },
    ],
    questions: [
      {
        question: "What time does the museum open for general admission on Sundays?",
        options: ["8:00 A.M.", "9:00 A.M.", "10:00 A.M.", "11:00 A.M."],
        correctIndex: 2,
        explanationVi: "Hội viên được vào sớm từ 9:00–10:00 sáng, sớm hơn 1 giờ so với giờ mở cửa chung (10:00 A.M.).",
        explanationEn: "Early access is 9:00–10:00 A.M., one hour before general admission opens at 10:00 A.M.",
      },
      {
        question: "What restriction applies to the complimentary guest passes?",
        options: [
          "They expire after 30 days.",
          "They cannot be used for special ticketed exhibitions.",
          "They are only valid on weekdays.",
          "They must be booked online only.",
        ],
        correctIndex: 1,
        explanationVi: "Vé mời khách không áp dụng cho các triển lãm bán vé riêng ('special ticketed exhibitions').",
        explanationEn: "Guest passes cannot be applied to special ticketed exhibitions.",
      },
      {
        question: "What discount do Annual Plus members receive at the bookstore?",
        options: ["10%", "15%", "20%", "25%"],
        correctIndex: 1,
        explanationVi: "Hội viên được giảm 15% tại hiệu sách của bảo tàng.",
        explanationEn: "Members receive a 15% discount at the Museum Bookstore.",
      },
    ],
    isGenerated: false,
  },
  {
    id: "p7-22",
    part: 7,
    passageType: "Double",
    title: "Double Passage · Shipping Invoice & Damage Claim Email",
    passages: [
      {
        label: "Passage 1: Invoice #INV-774",
        content:
          "WESTCOAST OFFICE SUPPLY\nInvoice #INV-774 · Shipped: April 8\nBuyer: BrightPath Tutoring Center\nItems:\n- 6 Ergonomic Mesh Chairs @ $160 = $960\n- 2 Standing Desk Converters @ $210 = $420\nShipping: Free (Orders over $1,000)\nTotal Paid: $1,380",
      },
      {
        label: "Passage 2: Email",
        content:
          "To: support@westcoastsupply.com\nFrom: Linda Gomez <lgomez@brightpathtutoring.com>\nSubject: Damaged Item in Order #INV-774\n\nHello,\nOur order arrived this morning, and the standing desk converters are in perfect condition. However, two of the six ergonomic mesh chairs had cracked armrests upon opening the boxes. Could you send two replacement chairs right away? Photos of the damage are attached.",
      },
    ],
    questions: [
      {
        question: "Why was shipping free on Invoice #INV-774?",
        options: [
          "BrightPath is a recurring VIP member.",
          "The order total exceeded $1,000.",
          "The items were picked up in store.",
          "It was part of a holiday promotion.",
        ],
        correctIndex: 1,
        explanationVi: "Hóa đơn ghi miễn phí vận chuyển cho đơn hàng trên $1,000 (tổng đơn là $1,380).",
        explanationEn: "Shipping is free on orders over $1,000, and this order totaled $1,380.",
      },
      {
        question: "Which items arrived damaged?",
        options: [
          "Both standing desk converters",
          "Two of the ergonomic mesh chairs",
          "All six mesh chairs",
          "One desk converter and one chair",
        ],
        correctIndex: 1,
        explanationVi: "Linda cho biết 2 trong số 6 ghế lưới bị nứt tay vịn.",
        explanationEn: "Linda reports that two of the six ergonomic mesh chairs had cracked armrests.",
      },
      {
        question: "What did Linda attach to her email?",
        options: [
          "A copy of the wire transfer",
          "Photos of the damaged chairs",
          "A revised purchase order",
          "A courier tracking receipt",
        ],
        correctIndex: 1,
        explanationVi: "Cô đã đính kèm ảnh chụp phần ghế bị hư hỏng.",
        explanationEn: "She attached photos of the damage.",
      },
    ],
    isGenerated: false,
  },
  {
    id: "p7-23",
    part: 7,
    passageType: "Single",
    title: "Job Posting · Bilingual Customer Success Specialist",
    passages: [
      {
        label: "Career Opportunity",
        content:
          "CLOUDFLOW SOFTWARE — NOW HIRING\nPosition: Customer Success Specialist (Hybrid — 3 days in office)\nLocation: Austin, TX\n\nResponsibilities:\n• Onboard new small-business clients via video walkthroughs\n• Respond to billing and feature inquiries within 4 business hours\n• Collaborate with Product Engineering to report recurring bugs\n\nRequirements:\n• 2+ years in B2B SaaS support or account management\n• Fluency in English and either Spanish or Vietnamese\n• Strong spreadsheet and CRM reporting skills",
      },
    ],
    questions: [
      {
        question: "What is the work arrangement for this role?",
        options: [
          "100% remote",
          "Hybrid with 3 days in office",
          "Full-time on-site 5 days a week",
          "Part-time weekend shifts",
        ],
        correctIndex: 1,
        explanationVi: "Tin tuyển dụng ghi 'Hybrid — 3 days in office'.",
        explanationEn: "The posting specifies a hybrid schedule with 3 days in the office.",
      },
      {
        question: "How quickly must inquiries be answered?",
        options: [
          "Within 1 hour",
          "Within 4 business hours",
          "Within 24 hours",
          "Within 2 business days",
        ],
        correctIndex: 1,
        explanationVi: "Nhân viên cần phản hồi các yêu cầu trong vòng 4 giờ làm việc.",
        explanationEn: "Specialists must respond to inquiries within 4 business hours.",
      },
      {
        question: "Which language combination satisfies the requirement?",
        options: [
          "English and French",
          "English and German",
          "English and Vietnamese",
          "Spanish and Japanese only",
        ],
        correctIndex: 2,
        explanationVi: "Yêu cầu thành thạo tiếng Anh và tiếng Tây Ban Nha hoặc tiếng Việt.",
        explanationEn: "Applicants must be fluent in English and either Spanish or Vietnamese.",
      },
    ],
    isGenerated: false,
  },
  {
    id: "p7-24",
    part: 7,
    passageType: "Double",
    title: "Double Passage · Fitness Club Schedule & Member Email",
    passages: [
      {
        label: "Passage 1: Harbor Fit Studio — Group Class Timetable",
        content:
          "• Morning Power Yoga: Mon / Wed / Fri at 7:00 A.M. (Studio A)\n• Spin & Cardio Burn: Tue / Thu at 6:00 P.M. (Cycle Room)\n• Core & Mobility: Sat at 9:30 A.M. (Studio B)\nNote: Studio A closes for floor refinishing on Wednesday, August 14. Morning Power Yoga will move to Studio B that day.",
      },
      {
        label: "Passage 2: Email",
        content:
          "To: members@harborfit.com\nFrom: Jason Park <jpark@email.com>\nSubject: August 14 Class Question\n\nHi Harbor Fit Team,\nI usually attend Morning Power Yoga on Wednesdays before work. Since Studio A is being refinished on August 14, will the 7:00 A.M. class still have enough space in Studio B, or do I need to reserve a mat spot in advance?",
      },
    ],
    questions: [
      {
        question: "Why is Studio A closed on August 14?",
        options: [
          "For air-conditioning repair",
          "For floor refinishing",
          "For a private tournament",
          "For instructor training",
        ],
        correctIndex: 1,
        explanationVi: "Ghi chú cho biết Studio A đóng cửa để làm mới sàn ('floor refinishing') vào ngày 14/8.",
        explanationEn: "The timetable notes that Studio A closes for floor refinishing on August 14.",
      },
      {
        question: "Where will Morning Power Yoga be held on August 14?",
        options: ["Studio A", "Studio B", "Cycle Room", "Outdoor Terrace"],
        correctIndex: 1,
        explanationVi: "Lớp Yoga sáng hôm đó sẽ chuyển sang Studio B.",
        explanationEn: "Morning Power Yoga will move to Studio B that day.",
      },
      {
        question: "What does Jason Park want to know?",
        options: [
          "Whether the class time changed to 9:30 A.M.",
          "Whether he needs to reserve a spot in Studio B",
          "Whether his membership fee will be refunded",
          "Whether Spin & Cardio is canceled",
        ],
        correctIndex: 1,
        explanationVi: "Jason hỏi liệu Studio B có đủ chỗ không hay anh cần đặt trước thảm tập.",
        explanationEn: "Jason asks whether Studio B has enough space or if he needs to reserve a mat spot in advance.",
      },
    ],
    isGenerated: false,
  },
  {
    id: "p7-25",
    part: 7,
    passageType: "Triple",
    title: "Triple Passage · Product Warranty, Receipt & Support Chat",
    passages: [
      {
        label: "Passage 1: AeroBrew Warranty Card",
        content:
          "AEROBREW PRO ESPRESSO MACHINE — 2-YEAR LIMITED WARRANTY\nCovers pump, heating element, and digital control board against manufacturing defects for 24 months from purchase date. Excludes accidental drops or water-scale buildup from using unfiltered tap water.",
      },
      {
        label: "Passage 2: Store Receipt",
        content:
          "BEAN & CO. APPLIANCES\nPurchase Date: March 12, 2025\nItem: AeroBrew Pro Espresso Machine (Serial #AB-9021)\nPrice: $349.00 · Payment: Visa ****4812",
      },
      {
        label: "Passage 3: Support Chat (November 4, 2025)",
        content:
          "Customer (Claire): Hi, my AeroBrew Pro (#AB-9021) stopped heating water this morning. I always use filtered water and descale monthly.\nAgent (Sam): Sorry to hear that! Since you bought it in March 2025 and it's a heating element issue, it's fully covered. Please upload your receipt photo so I can email a prepaid UPS return label.",
      },
    ],
    questions: [
      {
        question: "What is NOT covered under the AeroBrew warranty?",
        options: [
          "A defective heating element",
          "A faulty water pump",
          "Scale buildup from unfiltered tap water",
          "Digital control board failure",
        ],
        correctIndex: 2,
        explanationVi: "Thẻ bảo hành loại trừ lỗi do rơi vỡ hoặc cặn vôi từ việc dùng nước máy chưa lọc.",
        explanationEn: "The warranty excludes accidental drops and scale buildup from using unfiltered tap water.",
      },
      {
        question: "Why is Claire's machine eligible for free warranty service?",
        options: [
          "She bought an extended 5-year plan.",
          "It is within 2 years of purchase and uses filtered water.",
          "Bean & Co. offers lifetime refunds.",
          "The serial number is under recall.",
        ],
        correctIndex: 1,
        explanationVi: "Máy mua tháng 3/2025 (còn trong hạn 2 năm), lỗi bộ phận làm nóng và cô luôn dùng nước lọc.",
        explanationEn: "The machine was purchased in March 2025 (within 2 years), has a heating element defect, and used filtered water.",
      },
      {
        question: "What must Claire do to receive a prepaid return label?",
        options: [
          "Pay a $25 inspection fee",
          "Upload a photo of her purchase receipt",
          "Drop the machine off at Bean & Co.",
          "Call UPS directly",
        ],
        correctIndex: 1,
        explanationVi: "Nhân viên Sam yêu cầu Claire tải ảnh hóa đơn mua hàng lên để gửi nhãn hoàn trả UPS miễn phí.",
        explanationEn: "Agent Sam asks Claire to upload a photo of her receipt so he can email a prepaid UPS return label.",
      },
    ],
    isGenerated: false,
  },
];
