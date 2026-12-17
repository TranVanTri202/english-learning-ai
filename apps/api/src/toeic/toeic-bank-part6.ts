import type { ToeicPart6ItemDto } from "@english-learning/contracts";

export const CURATED_TOEIC_PART6: ToeicPart6ItemDto[] = [
  {
    id: "p6-1",
    part: 6,
    title: "Internal Memo · Office Relocation",
    passage:
      "To: All Marketing Staff\nFrom: Rachel Lin, Operations Manager\nSubject: Second-Floor Workspace Update\n\nAs our team continues to grow, we will be [1] _______ three new workstations along the east windows next Monday. Technicians will install power outlets and network cables starting at 8:00 A.M. [2] _______. To minimize disruption, employees seated near that wall may work [3] _______ from home on Monday or use the quiet study lounge on the fourth floor. We appreciate your [4] _______ during this brief transition.",
    questions: [
      {
        blankNumber: 1,
        options: ["adding", "add", "addition", "added"],
        correctIndex: 0,
        explanationVi:
          "Sau 'will be' diễn tả kế hoạch tương lai tiếp diễn ở thể chủ động -> dùng V-ing: 'adding'.",
        explanationEn: "After 'will be' indicating a future continuous plan in the active voice, use V-ing: 'adding'.",
      },
      {
        blankNumber: 2,
        options: [
          "The cafeteria menu will also change next month.",
          "Some drilling noise is expected throughout the morning.",
          "Please submit your vacation requests to Human Resources.",
          "Our annual sales target was exceeded last quarter.",
        ],
        correctIndex: 1,
        explanationVi:
          "Câu trước nói về kỹ thuật viên lắp ổ điện và cáp mạng, câu sau nói về giảm thiểu gián đoạn -> câu chèn hợp lý nhất là báo trước sẽ có tiếng ồn khoan đục suốt buổi sáng.",
        explanationEn: "The previous sentence discusses a technician installing electrical outlets and network cables, and the following sentence talks about minimizing disruption. Therefore, the most logical insertion is a warning about drilling noise throughout the morning.",
      },
      {
        blankNumber: 3,
        options: ["remote", "remotely", "remoteness", "remoter"],
        correctIndex: 1,
        explanationVi:
          "Bổ nghĩa cho động từ 'work' cần trạng từ 'remotely' (làm việc từ xa).",
        explanationEn: "To modify the verb 'work', an adverb is needed: 'remotely' (to work remotely).",
      },
      {
        blankNumber: 4,
        options: ["cooperative", "cooperate", "cooperation", "cooperatively"],
        correctIndex: 2,
        explanationVi:
          "Sau tính từ sở hữu 'your' cần danh từ: 'cooperation' (sự hợp tác).",
        explanationEn: "A noun is required after the possessive adjective 'your': 'cooperation'.",
      },
    ],
    isGenerated: false,
  },
  {
    id: "p6-2",
    part: 6,
    title: "Email · Software Subscription Renewal",
    passage:
      "Dear Ms. Gomez,\n\nThank you for using CloudBooks Accounting for the past twelve months. Your annual Pro Plan subscription is scheduled to [1] _______ on November 30. If you do not wish to make any changes, your saved corporate card will be billed automatically. [2] _______, if you need to add more user seats before the next billing cycle, please update your account settings by November 25. [3] _______. Should you have any questions, feel free to reply [4] _______ to this message.",
    questions: [
      {
        blankNumber: 1,
        options: ["renew", "renewal", "renewing", "renewed"],
        correctIndex: 0,
        explanationVi:
          "Sau 'scheduled to' cần động từ nguyên mẫu: 'renew' (gia hạn).",
        explanationEn: "The structure 'scheduled to' requires a bare infinitive: 'renew'.",
      },
      {
        blankNumber: 2,
        options: ["Therefore", "However", "Moreover", "For example"],
        correctIndex: 1,
        explanationVi:
          "Vế trước nói nếu không đổi gì thì tự động trừ tiền; vế sau nêu trường hợp ngược lại nếu muốn thêm tài khoản -> dùng 'However' (Tuy nhiên).",
        explanationEn: "The preceding clause states that if nothing changes, payment will be deducted automatically. The following clause presents the opposite scenario if one wishes to add an account, thus 'However' is appropriate.",
      },
      {
        blankNumber: 3,
        options: [
          "Additional seats are billed at a prorated monthly rate.",
          "Our office is closed on national holidays.",
          "Thank you for attending yesterday's webinar.",
          "The hardware warranty covers accidental drops.",
        ],
        correctIndex: 0,
        explanationVi:
          "Câu trước nhắc đến việc thêm user seats -> câu tiếp theo giải thích cách tính phí cho các seats bổ sung đó.",
        explanationEn: "The previous sentence mentions adding user seats, and the next sentence explains how additional seats are billed.",
      },
      {
        blankNumber: 4,
        options: ["direct", "directly", "direction", "directness"],
        correctIndex: 1,
        explanationVi:
          "Bổ nghĩa cho động từ 'reply' cần trạng từ 'directly' (trả lời trực tiếp).",
        explanationEn: "To modify the verb 'reply', an adverb is needed: 'directly' (to reply directly).",
      },
    ],
    isGenerated: false,
  },
  {
    id: "p6-3",
    part: 6,
    title: "Notice · Public Library Extended Hours",
    passage:
      "Starting this October, the Westside Public Library will extend its evening hours to better [1] _______ working professionals and university students. From Monday through Thursday, the main reading room and computer lab will remain open [2] _______ 9:30 P.M. [3] _______. Weekend hours will stay unchanged, with doors opening at 10:00 A.M. on Saturdays and Sundays. Visitors who arrive after 7:00 P.M. are asked to enter [4] _______ the North Courtyard doors.",
    questions: [
      {
        blankNumber: 1,
        options: ["serve", "service", "serving", "served"],
        correctIndex: 0,
        explanationVi:
          "Sau 'to better + V nguyên mẫu' -> dùng 'serve' (phục vụ).",
        explanationEn: "After 'to better + bare infinitive', use 'serve' (to better serve).",
      },
      {
        blankNumber: 2,
        options: ["until", "since", "between", "among"],
        correctIndex: 0,
        explanationVi:
          "'remain open until 9:30 P.M.' = tiếp tục mở cửa cho đến 9:30 tối.",
        explanationEn: "'remain open until 9:30 P.M.' means to continue being open until 9:30 PM.",
      },
      {
        blankNumber: 3,
        options: [
          "Parking in the underground lot is free after 6:00 P.M.",
          "Late fees for overdue books have been doubled.",
          "The children's story hour takes place every Tuesday morning.",
          "Please silence your mobile phones inside the archive.",
        ],
        correctIndex: 0,
        explanationVi:
          "Đoạn văn nói về việc kéo dài giờ mở cửa buổi tối -> thông tin về bãi đỗ xe miễn phí sau 6 giờ tối liên kết mạch lạc nhất.",
        explanationEn: "The passage discusses extending evening opening hours. Information about free parking after 6 PM connects most coherently.",
      },
      {
        blankNumber: 4,
        options: ["through", "across", "within", "during"],
        correctIndex: 0,
        explanationVi:
          "'enter through the doors' = đi vào qua cửa nào đó.",
        explanationEn: "'enter through the doors' means to go in through a specific entrance.",
      },
    ],
    isGenerated: false,
  },
  {
    id: "p6-4",
    part: 6,
    title: "Customer Email · Damaged Shipment",
    passage:
      "Dear Harbor Home Goods Support,\n\nI recently ordered a set of six ceramic dining bowls from your online store (Order #HG-8841). When the package [1] _______ yesterday afternoon, I noticed that two of the bowls were cracked despite the bubble wrap inside. I have attached photographs of the [2] _______ items and the shipping label for your reference. [3] _______. I would prefer to receive two replacement bowls rather [4] _______ a partial refund. Thank you for your prompt assistance.",
    questions: [
      {
        blankNumber: 1,
        options: ["arrives", "arrived", "will arrive", "had arrived"],
        correctIndex: 1,
        explanationVi:
          "Có mốc thời gian quá khứ 'yesterday afternoon' -> dùng quá khứ đơn 'arrived'.",
        explanationEn: "The past time marker 'yesterday afternoon' requires the simple past tense: 'arrived'.",
      },
      {
        blankNumber: 2,
        options: ["damage", "damaging", "damaged", "damages"],
        correctIndex: 2,
        explanationVi:
          "Trước danh từ 'items' mang nghĩa bị động (món hàng bị hư hỏng) -> dùng phân từ quá khứ làm tính từ: 'damaged'.",
        explanationEn: "Before the noun 'items' in a passive sense (damaged goods), use the past participle as an adjective: 'damaged'.",
      },
      {
        blankNumber: 3,
        options: [
          "The remaining four bowls arrived in perfect condition.",
          "Your store hours are very convenient for commuters.",
          "I also ordered a matching tablecloth last month.",
          "Ceramic tiles require special adhesive during installation.",
        ],
        correctIndex: 0,
        explanationVi:
          "Câu trước nói 2 trong 6 chiếc bát bị nứt -> câu bổ sung tự nhiên là 4 chiếc còn lại vẫn nguyên vẹn.",
        explanationEn: "The previous sentence states that 2 out of 6 bowls were cracked. The natural follow-up is that the remaining 4 bowls were intact.",
      },
      {
        blankNumber: 4,
        options: ["that", "than", "then", "as"],
        correctIndex: 1,
        explanationVi:
          "Cấu trúc 'rather than' = thay vì.",
        explanationEn: "'Rather than' means 'instead of'.",
      },
    ],
    isGenerated: false,
  },
  {
    id: "p6-5",
    part: 6,
    title: "Press Release · New Eco-Friendly Packaging",
    passage:
      "PORTLAND — FreshRoast Coffee Company announced today that all of its retail coffee bags will switch to 100% compostable materials [1] _______ the end of this quarter. The transition follows two years of research aimed at [2] _______ single-use plastic waste across the company's supply chain. [3] _______. Customers can now drop off empty bags at any FreshRoast cafe to receive a fifty-cent discount on their next [4] _______.",
    questions: [
      {
        blankNumber: 1,
        options: ["by", "on", "at", "since"],
        correctIndex: 0,
        explanationVi:
          "'by the end of this quarter' = chậm nhất là vào cuối quý này.",
        explanationEn: "'By the end of this quarter' means no later than the end of this quarter.",
      },
      {
        blankNumber: 2,
        options: ["reduce", "reducing", "reduction", "reduced"],
        correctIndex: 1,
        explanationVi:
          "Sau giới từ 'at' trong 'aimed at' cần danh động từ V-ing: 'reducing'.",
        explanationEn: "After the preposition 'at' in 'aimed at', a gerund (V-ing) is needed: 'reducing'.",
      },
      {
        blankNumber: 3,
        options: [
          "The new bags still keep roasted beans fresh for up to twelve months.",
          "Coffee prices rose sharply in South America last winter.",
          "FreshRoast plans to hire twenty baristas in Seattle.",
          "Espresso machines require daily cleaning after closing.",
        ],
        correctIndex: 0,
        explanationVi:
          "Nói về ưu điểm của loại túi mới phân hủy sinh học nhưng vẫn giữ hạt cà phê tươi lâu đến 12 tháng.",
        explanationEn: "The passage discusses the advantages of a new biodegradable bag that keeps coffee beans fresh for up to 12 months.",
      },
      {
        blankNumber: 4,
        options: ["purchase", "purchasing", "purchased", "purchaser"],
        correctIndex: 0,
        explanationVi:
          "Sau 'their next' cần danh từ: 'purchase' (lần mua hàng tiếp theo).",
        explanationEn: "After 'their next', a noun is required: 'purchase' (their next purchase).",
      },
    ],
    isGenerated: false,
  },
  {
    id: "p6-6",
    part: 6,
    title: "Job Posting · Senior UX Designer",
    passage:
      "BrightPath Technologies is seeking a talented Senior UX Designer to join our mobile product team in Austin. The ideal candidate will have at least five years of experience [1] _______ intuitive interfaces for consumer apps. Responsibilities include conducting user interviews, building interactive prototypes, and [2] _______ closely with front-end engineers. [3] _______. We offer a competitive salary, comprehensive health benefits, and a [4] _______ hybrid work schedule.",
    questions: [
      {
        blankNumber: 1,
        options: ["design", "designing", "designed", "designer"],
        correctIndex: 1,
        explanationVi:
          "Cấu trúc 'experience (in) + V-ing': 'experience designing...'.",
        explanationEn: "The structure is 'experience (in) + V-ing': 'experience designing...'.",
      },
      {
        blankNumber: 2,
        options: ["collaborate", "collaborates", "collaborating", "collaboration"],
        correctIndex: 2,
        explanationVi:
          "Cấu trúc song song sau 'include': 'conducting..., building..., and collaborating...'.",
        explanationEn: "Parallel structure is needed after 'include': 'conducting..., building..., and collaborating...'.",
      },
      {
        blankNumber: 3,
        options: [
          "Familiarity with accessibility standards is strongly preferred.",
          "Our Austin office is located near the central train station.",
          "Candidates should bring a printed receipt to the reception desk.",
          "Annual performance reviews take place every December.",
        ],
        correctIndex: 0,
        explanationVi:
          "Đoạn đang liệt kê yêu cầu và trách nhiệm chuyên môn của vị trí UX Designer -> câu bổ sung ưu tiên ứng viên am hiểu tiêu chuẩn khả năng tiếp cận (accessibility) rất hợp lý.",
        explanationEn: "The text lists the qualifications and responsibilities for a UX Designer position, so adding a preference for candidates familiar with accessibility standards is logical.",
      },
      {
        blankNumber: 4,
        options: ["flexibility", "flexibly", "flexible", "flex"],
        correctIndex: 2,
        explanationVi:
          "Trước cụm danh từ 'hybrid work schedule' cần tính từ: 'flexible' (linh hoạt).",
        explanationEn: "Before the noun phrase 'hybrid work schedule', an adjective is needed: 'flexible'.",
      },
    ],
    isGenerated: false,
  },
  {
    id: "p6-7",
    part: 6,
    title: "Travel Advisory · Airport Shuttle Schedule",
    passage:
      "Attention Grandview Hotel guests: Please be advised that the Central Avenue bridge will be closed for [1] _______ roadwork from 9:00 P.M. Friday until 5:00 A.M. Monday. During this period, our complimentary airport shuttle will take an [2] _______ route via Highway 12. [3] _______. Guests with morning flights are strongly encouraged to reserve a seat at the concierge desk at [4] _______ twenty-four hours in advance.",
    questions: [
      {
        blankNumber: 1,
        options: ["schedule", "scheduled", "scheduling", "scheduler"],
        correctIndex: 1,
        explanationVi:
          "Trước danh từ 'roadwork' cần tính từ mang nghĩa 'đã được lên lịch trước': 'scheduled'.",
        explanationEn: "Before the noun 'roadwork', an adjective meaning 'previously arranged' is needed: 'scheduled'.",
      },
      {
        blankNumber: 2,
        options: ["alternate", "alternating", "alternation", "alternately"],
        correctIndex: 0,
        explanationVi:
          "'an alternate route' = một tuyến đường thay thế (cụm cố định trong TOEIC).",
        explanationEn: "'An alternate route' is a fixed phrase meaning a substitute route.",
      },
      {
        blankNumber: 3,
        options: [
          "As a result, travel time to the terminal may increase by 15 minutes.",
          "Breakfast is served in the Garden Cafe starting at 6:30 A.M.",
          "Luggage carts are available near the main lobby elevators.",
          "Flight 408 has been moved to Gate 27 in the West Wing.",
        ],
        correctIndex: 0,
        explanationVi:
          "Do phải đi đường vòng qua Highway 12 nên hệ quả ('As a result') là thời gian ra sân bay có thể tăng thêm 15 phút.",
        explanationEn: "Because of the detour via Highway 12, 'as a result', travel time to the airport may increase by 15 minutes.",
      },
      {
        blankNumber: 4,
        options: ["least", "last", "most", "best"],
        correctIndex: 0,
        explanationVi:
          "Cụm cố định 'at least' = ít nhất (ít nhất 24 giờ trước).",
        explanationEn: "The fixed phrase 'at least' means a minimum of (at least 24 hours in advance).",
      },
    ],
    isGenerated: false,
  },
  {
    id: "p6-8",
    part: 6,
    title: "Newsletter · Annual Wellness Fair",
    passage:
      "We are excited to invite all employees to our fifth annual Workplace Wellness Fair this Thursday in the Atrium from 11:00 A.M. to 3:00 P.M. Local nutritionists and physical therapists will be on site to offer [1] _______ health screenings and posture assessments. [2] _______. Employees who visit at least four booths will be entered into a raffle to [3] _______ a fitness tracker or a one-month gym pass. Don't miss this great opportunity to invest in your [4] _______!",
    questions: [
      {
        blankNumber: 1,
        options: ["compliment", "complimentary", "complimented", "complimenting"],
        correctIndex: 1,
        explanationVi:
          "Trước cụm danh từ 'health screenings' cần tính từ 'complimentary' (miễn phí).",
        explanationEn: "Before the noun phrase 'health screenings', the adjective 'complimentary' (free) is needed.",
      },
      {
        blankNumber: 2,
        options: [
          "Healthy snacks and herbal teas will also be provided free of charge.",
          "The quarterly financial report is due next Wednesday.",
          "All company laptops must be updated before Friday.",
          "Parking permits expire at the end of the calendar year.",
        ],
        correctIndex: 0,
        explanationVi:
          "Bổ sung thông tin về các hoạt động/tiện ích tại Ngày hội Sức khỏe (đồ ăn nhẹ lành mạnh và trà thảo mộc miễn phí).",
        explanationEn: "This sentence adds information about activities/amenities at the Health Fair (complimentary healthy snacks and herbal tea).",
      },
      {
        blankNumber: 3,
        options: ["win", "won", "winning", "winner"],
        correctIndex: 0,
        explanationVi:
          "Sau 'to' chỉ mục đích cần động từ nguyên mẫu 'win' (trúng thưởng).",
        explanationEn: "After 'to', the infinitive verb 'win' (to win a prize) is needed to express purpose.",
      },
      {
        blankNumber: 4,
        options: ["well-being", "well-known", "well-made", "well-paid"],
        correctIndex: 0,
        explanationVi:
          "Sau 'your' cần danh từ: 'well-being' (sức khỏe & hạnh phúc).",
        explanationEn: "After 'your', the noun 'well-being' (health and happiness) is required.",
      },
    ],
    isGenerated: false,
  },
  {
    id: "p6-9",
    part: 6,
    title: "Memo · Office Relocation Schedule",
    passage:
      "MEMORANDUM\nTo: All Downtown Branch Staff\nFrom: Operations Team\nSubject: Weekend Office Move\n\nAs announced earlier this month, our downtown office will relocate to the Harbor Business Center on Monday, November 4. [1] _______, all employees are asked to pack their personal desk items into labeled boxes by 4:00 P.M. this Friday.\n\nIT technicians will disconnect desktop monitors and phones starting Friday evening so that everything is [2] _______ for the moving crew on Saturday morning. [3] _______ Your new security badges will be distributed at the Harbor reception desk starting at 8:00 A.M. on Monday. Please [4] _______ the Operations Team if you need assistance transporting heavy equipment.",
    questions: [
      {
        blankNumber: 1,
        options: ["Therefore", "Otherwise", "Meanwhile", "Instead"],
        correctIndex: 0,
        explanationVi: "'Therefore' (Vì vậy) nối lý do chuyển văn phòng với yêu cầu đóng gói đồ đạc.",
        explanationEn: "'Therefore' logically connects the upcoming move to the instruction to pack desk items.",
      },
      {
        blankNumber: 2,
        options: ["readily", "ready", "readiness", "readied"],
        correctIndex: 1,
        explanationVi: "Sau động từ 'is' cần tính từ 'ready' (sẵn sàng).",
        explanationEn: "After the linking verb 'is', the adjective 'ready' is needed.",
      },
      {
        blankNumber: 3,
        options: [
          "Parking permits for the new garage can be requested online.",
          "The old cafeteria was renovated two years ago.",
          "Please submit your vacation requests before December.",
          "Our annual picnic has been postponed until spring.",
        ],
        correctIndex: 0,
        explanationVi: "Câu chèn nói về thẻ đỗ xe ở tòa nhà mới nối tiếp mạch thông tin chuyển văn phòng & thẻ ra vào.",
        explanationEn: "Mentioning parking permits for the new garage fits seamlessly between moving logistics and new security badges.",
      },
      {
        blankNumber: 4,
        options: ["contact", "contacts", "contacted", "contacting"],
        correctIndex: 0,
        explanationVi: "Câu mệnh lệnh lịch sự 'Please + V nguyên mẫu' -> 'contact'.",
        explanationEn: "After 'Please' in a polite imperative, use the base verb 'contact'.",
      },
    ],
    isGenerated: false,
  },
  {
    id: "p6-10",
    part: 6,
    title: "Notice · Customer Loyalty Program Update",
    passage:
      "GREENLEAF MARKET — LOYALTY REWARDS UPDATE\n\nThank you for shopping with Greenleaf Market. Starting October 1, members will earn double points on all fresh produce and bakery items purchased on Tuesdays. Points [1] _______ automatically to your digital account at checkout.\n\n[2] _______, members who reach 1,000 points in a calendar year will qualify for free home delivery on orders over $35. [3] _______ Simply open the Greenleaf app and tap 'Redeem Rewards' before paying. For full terms and [4] _______, visit greenleafmarket.com/rewards.",
    questions: [
      {
        blankNumber: 1,
        options: ["will add", "will be added", "are adding", "have added"],
        correctIndex: 1,
        explanationVi: "Chủ ngữ 'Points' nhận hành động -> bị động 'will be added'.",
        explanationEn: "'Points' cannot add themselves, so the passive 'will be added' is required.",
      },
      {
        blankNumber: 2,
        options: ["In addition", "Even so", "As a result", "On the contrary"],
        correctIndex: 0,
        explanationVi: "'In addition' (Ngoài ra) bổ sung thêm quyền lợi mới cho hội viên.",
        explanationEn: "'In addition' introduces another benefit of the updated loyalty program.",
      },
      {
        blankNumber: 3,
        options: [
          "Tracking your available points takes only a few seconds.",
          "Our downtown store closes at 9:00 P.M. on Sundays.",
          "Paper coupons are no longer printed in newspapers.",
          "Thank you for applying for a cashier position.",
        ],
        correctIndex: 0,
        explanationVi: "Câu 'Tracking your available points...' dẫn trực tiếp vào hướng dẫn mở app để đổi thưởng.",
        explanationEn: "Introducing how quick it is to track points leads directly into the app instructions.",
      },
      {
        blankNumber: 4,
        options: ["conditions", "conditional", "conditioned", "conditioning"],
        correctIndex: 0,
        explanationVi: "Cụm cố định 'terms and conditions' (điều khoản và điều kiện).",
        explanationEn: "'terms and conditions' is a standard business collocation.",
      },
    ],
    isGenerated: false,
  },
  {
    id: "p6-11",
    part: 6,
    title: "Email · Software Training Workshop",
    passage:
      "To: All Sales Representatives\nFrom: Priya Nair, Sales Enablement\nSubject: CRM Dashboard Training\n\nNext Wednesday, we will host a 90-minute workshop on the upgraded CRM analytics dashboard. The session is [1] _______ for anyone who joined the team within the past six months, though experienced reps are welcome to attend.\n\nDuring the workshop, you will learn how to [2] _______ custom quarterly forecasts and export client pipelines. [3] _______ Please bring your laptop so you can follow along with the live exercises. If you have a scheduling conflict, a recorded version [4] _______ on the training portal by Friday.",
    questions: [
      {
        blankNumber: 1,
        options: ["mandatory", "mandate", "mandating", "mandatorily"],
        correctIndex: 0,
        explanationVi: "Sau 'is' cần tính từ 'mandatory' (bắt buộc).",
        explanationEn: "After 'is', the adjective 'mandatory' describes who must attend.",
      },
      {
        blankNumber: 2,
        options: ["generate", "generates", "generated", "generation"],
        correctIndex: 0,
        explanationVi: "Sau 'how to' dùng động từ nguyên mẫu 'generate'.",
        explanationEn: "After 'how to', the base verb 'generate' is required.",
      },
      {
        blankNumber: 3,
        options: [
          "Handouts and practice datasets will be shared beforehand.",
          "The sales office was painted last weekend.",
          "Several flights were delayed due to fog.",
          "Our quarterly bonus depends on warehouse inventory.",
        ],
        correctIndex: 0,
        explanationVi: "Thông báo gửi tài liệu và dữ liệu thực hành trước buổi học phù hợp ngay trước lời dặn mang laptop.",
        explanationEn: "Mentioning handouts and practice datasets connects the workshop topics with bringing a laptop.",
      },
      {
        blankNumber: 4,
        options: ["will appear", "appeared", "appears", "appearing"],
        correctIndex: 0,
        explanationVi: "Mệnh đề điều kiện loại 1 chỉ thời điểm tương lai 'by Friday' -> 'will appear'.",
        explanationEn: "The future tense 'will appear' matches the conditional clause and 'by Friday'.",
      },
    ],
    isGenerated: false,
  },
  {
    id: "p6-12",
    part: 6,
    title: "Email · Supplier Price Adjustment",
    passage:
      "Dear Valued Partner,\n\nWe appreciate your continued business with Apex Packaging Solutions. Over the past year, global shipping and raw pulp costs have risen [1] _______, affecting our manufacturing expenses.\n\nTo maintain the [2] _______ quality you expect from us, we will implement a modest 4% price adjustment effective January 15. [3] _______ Orders placed before January 14 will still be billed at current catalog rates. Thank you for your [4] _______ as we continue investing in sustainable materials.",
    questions: [
      {
        blankNumber: 1,
        options: ["significant", "significantly", "significance", "signify"],
        correctIndex: 1,
        explanationVi: "Bổ nghĩa cho động từ 'have risen' cần trạng từ 'significantly'.",
        explanationEn: "The adverb 'significantly' modifies the verb 'have risen'.",
      },
      {
        blankNumber: 2,
        options: ["consist", "consistent", "consistently", "consistency"],
        correctIndex: 1,
        explanationVi: "Trước danh từ 'quality' cần tính từ 'consistent' (chất lượng ổn định).",
        explanationEn: "The adjective 'consistent' modifies the noun 'quality'.",
      },
      {
        blankNumber: 3,
        options: [
          "However, we are locking in current pricing for early orders.",
          "Our factory is closed on national holidays.",
          "Please return defective items to the nearest retail store.",
          "We recently hired twenty delivery drivers.",
        ],
        correctIndex: 0,
        explanationVi: "Câu giữ giá hiện tại cho đơn đặt sớm nối trực tiếp với câu 'Orders placed before January 14...'.",
        explanationEn: "Locking in current pricing for early orders directly introduces the January 14 deadline sentence.",
      },
      {
        blankNumber: 4,
        options: ["understand", "understanding", "understood", "understandable"],
        correctIndex: 1,
        explanationVi: "Sau tính từ sở hữu 'your' cần danh từ 'understanding' (sự thông cảm).",
        explanationEn: "After 'your', the noun 'understanding' is required ('Thank you for your understanding').",
      },
    ],
    isGenerated: false,
  },
];
