import type { ToeicPart4ItemDto } from "@english-learning/contracts";

export const CURATED_TOEIC_PART4: ToeicPart4ItemDto[] = [
  {
    id: "p4-1",
    part: 4,
    talkType: "Airport Announcement",
    voice: "en-US-AriaNeural",
    transcript:
      "Attention passengers traveling on SkyLink Flight 214 to Seattle. Due to heavy rain in the Seattle area, our departure gate has been changed from Gate 9 to Gate 17, and boarding will now begin twenty minutes later than scheduled, at four-forty P.M. Passengers seated in Rows 1 through 10 will be invited to board first. Please have your boarding passes and photo identification ready. Thank you for your patience.",
    questions: [
      {
        question: "Why was the flight schedule adjusted?",
        options: [
          "A mechanical inspection is needed.",
          "The crew arrived late.",
          "There is heavy rain at the destination.",
          "Gate 9 is under construction.",
        ],
        correctIndex: 2,
        explanationVi:
          "Thông báo nêu rõ lý do là mưa lớn tại khu vực Seattle ('heavy rain in the Seattle area').",
        explanationEn: "The announcement states the reason is 'heavy rain in the Seattle area'.",
      },
      {
        question: "What time will boarding begin?",
        options: ["At 4:00 P.M.", "At 4:20 P.M.", "At 4:40 P.M.", "At 5:00 P.M."],
        correctIndex: 2,
        explanationVi:
          "Việc lên máy bay sẽ bắt đầu lúc 4:40 P.M., muộn hơn 20 phút so với lịch cũ.",
        explanationEn: "Boarding will begin at 4:40 P.M., 20 minutes later than originally scheduled.",
      },
      {
        question: "Who will board the plane first?",
        options: [
          "Passengers with connecting flights",
          "Travelers in Rows 1 to 10",
          "Families with young children",
          "Members of the flight crew",
        ],
        correctIndex: 1,
        explanationVi:
          "Hành khách ngồi từ hàng 1 đến hàng 10 sẽ được mời lên máy bay trước.",
        explanationEn: "Passengers in rows 1 through 10 will be invited to board first.",
      },
    ],
    isGenerated: false,
  },
  {
    id: "p4-2",
    part: 4,
    talkType: "Radio Advertisement",
    voice: "en-AU-WilliamNeural",
    transcript:
      "Looking to upgrade your home office without breaking your budget? Visit GreenLeaf Furniture this weekend for our annual Spring Clearance Sale! Enjoy up to forty percent off ergonomic desk chairs, solid oak bookcases, and standing desks. Plus, customers who spend over five hundred dollars receive free next-day delivery anywhere in the metro area. Our showroom on Oak Avenue stays open until eight P.M. Friday through Sunday.",
    questions: [
      {
        question: "What kind of products does GreenLeaf Furniture sell?",
        options: [
          "Kitchen appliances",
          "Office furniture",
          "Garden tools",
          "Laptop computers",
        ],
        correctIndex: 1,
        explanationVi:
          "Quảng cáo nhắc đến ghế làm việc công thái học, kệ sách gỗ sồi và bàn đứng làm việc.",
        explanationEn: "The advertisement mentions ergonomic workstations, oak bookshelves, and standing desks.",
      },
      {
        question: "How can customers qualify for free delivery?",
        options: [
          "By ordering online",
          "By visiting on Friday morning",
          "By spending more than $500",
          "By signing up for a newsletter",
        ],
        correctIndex: 2,
        explanationVi:
          "Khách chi tiêu trên 500 đô la sẽ được giao hàng miễn phí vào ngày hôm sau.",
        explanationEn: "Customers who spend over $500 will receive free next-day delivery.",
      },
      {
        question: "When does the showroom close during the weekend?",
        options: ["At 5:00 P.M.", "At 6:00 P.M.", "At 8:00 P.M.", "At 9:00 P.M."],
        correctIndex: 2,
        explanationVi:
          "Showroom mở cửa đến 8 giờ tối từ thứ Sáu đến Chủ nhật.",
        explanationEn: "The showroom is open until 8 P.M. from Friday to Sunday.",
      },
    ],
    isGenerated: false,
  },
  {
    id: "p4-3",
    part: 4,
    talkType: "Voicemail Message",
    voice: "en-GB-RyanNeural",
    transcript:
      "Hello, this is Marcus Vance from Brightline Design calling for Ms. Sato. I've finished reviewing the color proofs for your autumn product catalog. Everything looks sharp, except the company logo on page twelve appears slightly blurry. Could you send me the vector file for that logo by Thursday noon? Once I swap it in, we'll be ready to send the final layout to print. Thanks!",
    questions: [
      {
        question: "Who is the speaker?",
        options: [
          "A print shop customer",
          "A designer at Brightline Design",
          "A delivery driver",
          "A catalog photographer",
        ],
        correctIndex: 1,
        explanationVi:
          "Người nói tự giới thiệu là Marcus Vance từ Brightline Design, đang kiểm tra bản in thử.",
        explanationEn: "The speaker introduces himself as Marcus Vance from Brightline Design, checking a proof print.",
      },
      {
        question: "What issue did the speaker find on page twelve?",
        options: [
          "A price was listed incorrectly.",
          "The page number was missing.",
          "A logo looked slightly blurry.",
          "The wrong photo was used.",
        ],
        correctIndex: 2,
        explanationVi:
          "Logo công ty ở trang 12 bị hơi mờ ('slightly blurry').",
        explanationEn: "The company logo on page 12 is 'slightly blurry'.",
      },
      {
        question: "What does the speaker ask Ms. Sato to do?",
        options: [
          "Approve the printing invoice",
          "Email a vector logo file",
          "Visit his office on Thursday",
          "Rewrite the product descriptions",
        ],
        correctIndex: 1,
        explanationVi:
          "Anh ấy nhờ cô Sato gửi file vector của logo trước trưa thứ Năm.",
        explanationEn: "He asked Ms. Sato to send the vector file of the logo before Thursday noon.",
      },
    ],
    isGenerated: false,
  },
  {
    id: "p4-4",
    part: 4,
    talkType: "Tour Guide Introduction",
    voice: "en-CA-ClaraNeural",
    transcript:
      "Welcome everyone to the Maritime Heritage Museum! Before we step into the main gallery, please note that flash photography is not permitted inside, as bright light can damage the historic wooden ship models. Restrooms are located just past the gift shop on your right. Our guided tour will take about forty-five minutes and ends on the rooftop observation deck, where you can see the harbor.",
    questions: [
      {
        question: "Why is flash photography prohibited?",
        options: [
          "It disturbs other visitors.",
          "It can harm the exhibits.",
          "The museum sells postcards instead.",
          "The gallery lighting is too dim.",
        ],
        correctIndex: 1,
        explanationVi:
          "Ánh sáng mạnh có thể làm hư hại các mô hình tàu gỗ lịch sử.",
        explanationEn: "Strong light can damage historical wooden ship models.",
      },
      {
        question: "Where are the restrooms located?",
        options: [
          "On the rooftop deck",
          "Next to the ticket booth",
          "Past the gift shop",
          "Inside the main gallery",
        ],
        correctIndex: 2,
        explanationVi:
          "Nhà vệ sinh nằm ngay sau cửa hàng quà tặng bên tay phải.",
        explanationEn: "The restrooms are located just past the gift shop on the right.",
      },
      {
        question: "Where will the tour conclude?",
        options: [
          "At the gift shop",
          "In the cafe",
          "On the rooftop observation deck",
          "At the harbor pier",
        ],
        correctIndex: 2,
        explanationVi:
          "Chuyến tham quan kết thúc ở đài quan sát trên tầng thượng.",
        explanationEn: "The tour concludes at the rooftop observation deck.",
      },
    ],
    isGenerated: false,
  },
  {
    id: "p4-5",
    part: 4,
    talkType: "Store Announcement",
    voice: "en-US-AndrewNeural",
    transcript:
      "Good afternoon, shoppers! Welcome to FreshMart Supermarket. For the next thirty minutes only, our bakery counter is offering fresh sourdough loaves at half price. Also, don't forget to pick up a loyalty card at Customer Service near the exit—members earn double points on all organic produce every Tuesday. Thank you for shopping with us today!",
    questions: [
      {
        question: "What item is currently discounted by 50 percent?",
        options: [
          "Organic fruit",
          "Sourdough bread",
          "Bottled juice",
          "Roasted coffee",
        ],
        correctIndex: 1,
        explanationVi:
          "Quầy bánh mì đang giảm nửa giá bánh mì men tự nhiên ('sourdough loaves') trong 30 phút.",
        explanationEn: "The bakery is offering a half-price special on 'sourdough loaves' for 30 minutes.",
      },
      {
        question: "Where can shoppers get a loyalty card?",
        options: [
          "At the bakery counter",
          "At the produce aisle",
          "At Customer Service near the exit",
          "From any cashier",
        ],
        correctIndex: 2,
        explanationVi:
          "Khách hàng có thể nhận thẻ thành viên tại quầy Dịch vụ Khách hàng gần lối ra.",
        explanationEn: "Customers can pick up membership cards at the Customer Service desk near the exit.",
      },
      {
        question: "When do members earn double points on organic produce?",
        options: ["Every Monday", "Every Tuesday", "Every Friday", "On weekends"],
        correctIndex: 1,
        explanationVi:
          "Hội viên được nhân đôi điểm cho rau củ hữu cơ vào mỗi thứ Ba.",
        explanationEn: "Members earn double points on organic produce every Tuesday.",
      },
    ],
    isGenerated: false,
  },
  {
    id: "p4-6",
    part: 4,
    talkType: "Staff Meeting Excerpt",
    voice: "en-GB-SoniaNeural",
    transcript:
      "Thanks for joining this morning's briefing. As you know, our customer support center will transition to a new ticketing system next Monday. Each representative is required to complete the forty-minute online tutorial by Friday at five P.M. If you run into any login issues during the practice module, please message Daniel in IT rather than submitting a paper form.",
    questions: [
      {
        question: "What change will occur next Monday?",
        options: [
          "New office hours will begin.",
          "A new ticketing system will launch.",
          "Support staff will move to a new floor.",
          "A new manager will join the team.",
        ],
        correctIndex: 1,
        explanationVi:
          "Trung tâm hỗ trợ sẽ chuyển sang hệ thống quản lý phiếu yêu cầu mới vào thứ Hai tới.",
        explanationEn: "The support center will switch to a new ticketing system next Monday.",
      },
      {
        question: "What must employees finish by Friday at 5:00 P.M.?",
        options: [
          "A written exam",
          "A client satisfaction survey",
          "An online training tutorial",
          "Updating their desk phones",
        ],
        correctIndex: 2,
        explanationVi:
          "Mỗi nhân viên phải hoàn thành bài hướng dẫn trực tuyến dài 40 phút trước 5 giờ chiều thứ Sáu.",
        explanationEn: "Each employee must complete a 40-minute online tutorial before 5 P.M. Friday.",
      },
      {
        question: "Who should employees contact for login problems?",
        options: ["Human Resources", "Daniel in IT", "The shift supervisor", "Customer Service"],
        correctIndex: 1,
        explanationVi:
          "Nếu gặp lỗi đăng nhập, hãy nhắn trực tiếp cho Daniel bên bộ phận IT.",
        explanationEn: "If you encounter login errors, message Daniel in IT directly.",
      },
    ],
    isGenerated: false,
  },
  {
    id: "p4-7",
    part: 4,
    talkType: "Train Announcement",
    voice: "en-AU-NatashaNeural",
    transcript:
      "This is the Metro Express train to Central Station. Our next stop is Oakridge Park, where passengers can transfer to the Green Line for the airport. Please remember to take all personal belongings with you when exiting the train. Due to track maintenance north of Oakridge, trains heading toward Silverton will experience delays of approximately ten minutes this afternoon.",
    questions: [
      {
        question: "Where can passengers transfer to reach the airport?",
        options: [
          "At Central Station",
          "At Oakridge Park",
          "At Silverton Station",
          "At North Terminal",
        ],
        correctIndex: 1,
        explanationVi:
          "Tại ga Oakridge Park, hành khách có thể chuyển sang tuyến Green Line để ra sân bay.",
        explanationEn: "At Oakridge Park station, passengers can transfer to the Green Line for the airport.",
      },
      {
        question: "What is causing delays toward Silverton?",
        options: [
          "Heavy passenger volume",
          "Signal failure",
          "Track maintenance",
          "Bad weather",
        ],
        correctIndex: 2,
        explanationVi:
          "Việc bảo trì đường ray ('track maintenance') phía bắc Oakridge gây chậm chuyến.",
        explanationEn: "Northern 'track maintenance' is causing train delays.",
      },
      {
        question: "How long are the expected delays?",
        options: ["5 minutes", "10 minutes", "15 minutes", "30 minutes"],
        correctIndex: 1,
        explanationVi:
          "Các chuyến tàu hướng về Silverton sẽ chậm khoảng 10 phút.",
        explanationEn: "Trains heading towards Silverton will be delayed by about 10 minutes.",
      },
    ],
    isGenerated: false,
  },
  {
    id: "p4-8",
    part: 4,
    talkType: "Podcast Introduction",
    voice: "en-CA-LiamNeural",
    transcript:
      "Welcome back to Smart Business Weekly, the podcast for small-business founders. I'm your host, Liam Foster. Today we're speaking with Maya Patel, founder of EcoPack Solutions, a company that manufactures biodegradable food containers. Maya will share how she secured funding from local investors and scaled her factory from three employees to over sixty in just four years.",
    questions: [
      {
        question: "Who is the intended audience of the podcast?",
        options: [
          "University students",
          "Small-business founders",
          "Restaurant chefs",
          "Software engineers",
        ],
        correctIndex: 1,
        explanationVi:
          "Chương trình dành cho những người sáng lập doanh nghiệp nhỏ ('small-business founders').",
        explanationEn: "The program is for 'small-business founders'.",
      },
      {
        question: "What does EcoPack Solutions produce?",
        options: [
          "Solar panels",
          "Recycled paper",
          "Biodegradable food containers",
          "Electric delivery vans",
        ],
        correctIndex: 2,
        explanationVi:
          "Công ty sản xuất hộp đựng thực phẩm phân hủy sinh học.",
        explanationEn: "The company manufactures biodegradable food containers.",
      },
      {
        question: "What will Maya Patel discuss?",
        options: [
          "Designing mobile apps",
          "Raising funds and growing her company",
          "Exporting goods to Europe",
          "Managing remote employees",
        ],
        correctIndex: 1,
        explanationVi:
          "Cô ấy sẽ chia sẻ cách gọi vốn từ nhà đầu tư địa phương và mở rộng nhà máy.",
        explanationEn: "She will share how to raise funds from local investors and expand the factory.",
      },
    ],
    isGenerated: false,
  },
  {
    id: "p4-9",
    part: 4,
    talkType: "Voicemail · Event Reminder",
    voice: "en-US-AriaNeural",
    transcript:
      "Hi Mr. Lopez, this is Sarah calling from the City Arts Center. I'm confirming your reservation for two front-row tickets to this Saturday's jazz concert at seven-thirty P.M. Doors open at six-forty-five, and you can pick up your physical tickets at the Will Call window using your photo ID. If you need to park nearby, the Maple Street garage offers a five-dollar evening rate with your concert ticket.",
    questions: [
      {
        question: "What kind of event is Mr. Lopez attending?",
        options: [
          "A theater play",
          "A jazz concert",
          "An art exhibition",
          "A film screening",
        ],
        correctIndex: 1,
        explanationVi:
          "Cô Sarah gọi xác nhận vé cho buổi hòa nhạc jazz tối thứ Bảy.",
        explanationEn: "Ms. Sarah called to confirm tickets for Saturday night's jazz concert.",
      },
      {
        question: "How will Mr. Lopez receive his tickets?",
        options: [
          "By standard mail",
          "Via mobile download",
          "At the Will Call window",
          "From a friend at the door",
        ],
        correctIndex: 2,
        explanationVi:
          "Anh ấy có thể nhận vé giấy tại quầy Will Call bằng giấy tờ tùy thân có ảnh.",
        explanationEn: "He can pick up paper tickets at the Will Call window with a photo ID.",
      },
      {
        question: "What benefit is offered at the Maple Street garage?",
        options: [
          "Free valet service",
          "A $5 evening parking rate",
          "Reserved front-row spaces",
          "Electric vehicle charging",
        ],
        correctIndex: 1,
        explanationVi:
          "Bãi đỗ xe Maple Street có mức giá buổi tối ưu đãi 5 đô la khi trình vé hòa nhạc.",
        explanationEn: "The Maple Street parking lot offers a $5 evening rate with a concert ticket.",
      },
    ],
    isGenerated: false,
  },
  {
    id: "p4-10",
    part: 4,
    talkType: "Weather & Traffic Update",
    voice: "en-GB-RyanNeural",
    transcript:
      "Good morning commuters, here is your seven A.M. traffic update on Metro Radio. An overturned delivery truck is currently blocking two northbound lanes on Highway 45 near Exit 18. Emergency crews are on site, but expect delays of at least twenty-five minutes. Drivers heading downtown are advised to use River Road as an alternate route until nine A.M.",
    questions: [
      {
        question: "What caused the traffic jam on Highway 45?",
        options: [
          "Road paving work",
          "A broken traffic light",
          "An overturned delivery truck",
          "Flooding from heavy rain",
        ],
        correctIndex: 2,
        explanationVi:
          "Một chiếc xe tải giao hàng bị lật ('overturned delivery truck') đang chắn hai làn đường.",
        explanationEn: "An 'overturned delivery truck' is blocking two lanes.",
      },
      {
        question: "Which direction is affected?",
        options: ["Northbound", "Southbound", "Eastbound", "Westbound"],
        correctIndex: 0,
        explanationVi:
          "Sự cố chặn hai làn đường hướng bắc ('northbound lanes').",
        explanationEn: "The incident is blocking the two 'northbound lanes'.",
      },
      {
        question: "What alternate route is recommended?",
        options: ["Exit 18", "Metro Avenue", "River Road", "Oak Street"],
        correctIndex: 2,
        explanationVi:
          "Tài xế được khuyên đi đường River Road cho đến 9 giờ sáng.",
        explanationEn: "Drivers are advised to take River Road until 9 A.M.",
      },
    ],
    isGenerated: false,
  },
  {
    id: "p4-11",
    part: 4,
    talkType: "Company Policy Memo",
    voice: "en-US-AndrewNeural",
    transcript:
      "Attention all building tenants. Starting next Monday, the building's main entrance doors will automatically lock at six-thirty P.M. instead of seven-thirty. Employees working late will still be able to enter and exit using their electronic key cards at the side lobby. Please remember never to prop open the security doors, as this triggers an alarm at the front desk.",
    questions: [
      {
        question: "What is changing next Monday?",
        options: [
          "New key cards will be issued.",
          "The main doors will lock one hour earlier.",
          "The side lobby will close permanently.",
          "Security guards will patrol the garage.",
        ],
        correctIndex: 1,
        explanationVi:
          "Cửa chính sẽ tự động khóa lúc 6:30 tối thay vì 7:30 như trước (sớm hơn 1 tiếng).",
        explanationEn: "The main door will automatically lock at 6:30 PM instead of 7:30 PM, an hour earlier.",
      },
      {
        question: "How can staff enter the building after hours?",
        options: [
          "By calling the front desk",
          "By signing a logbook at the main door",
          "With electronic key cards at the side lobby",
          "Through the parking basement",
        ],
        correctIndex: 2,
        explanationVi:
          "Nhân viên làm muộn dùng thẻ từ ở sảnh phụ ('side lobby').",
        explanationEn: "Late-arriving employees can use their key cards at the 'side lobby'.",
      },
      {
        question: "What are tenants warned NOT to do?",
        options: [
          "Leave lights on overnight",
          "Prop open security doors",
          "Park in visitor spaces",
          "Forget their ID badges",
        ],
        correctIndex: 1,
        explanationVi:
          "Không được chèn giữ cửa an ninh mở vì sẽ kích hoạt chuông báo động.",
        explanationEn: "Do not wedge security doors open, as this will trigger the alarm.",
      },
    ],
    isGenerated: false,
  },
  {
    id: "p4-12",
    part: 4,
    talkType: "Product Launch Presentation",
    voice: "en-AU-WilliamNeural",
    transcript:
      "Thank you all for attending today's product preview. We're excited to introduce the SolarLite 300, a portable camping lantern that weighs less than four hundred grams. Its built-in solar panel charges the battery in five hours of sunlight and can even power a smartphone via its USB-C port. Pre-orders open on our website tomorrow morning at ninety-nine dollars.",
    questions: [
      {
        question: "What is the SolarLite 300?",
        options: [
          "A pocket smartphone",
          "A portable camping lantern",
          "A solar car charger",
          "A lightweight tent",
        ],
        correctIndex: 1,
        explanationVi:
          "Sản phẩm mới là đèn lồng cắm trại di động SolarLite 300.",
        explanationEn: "The new product is the SolarLite 300 portable camping lantern.",
      },
      {
        question: "What extra feature does the device have?",
        options: [
          "A built-in Bluetooth speaker",
          "A waterproof camera",
          "A USB-C port to charge phones",
          "A foldable tripod stand",
        ],
        correctIndex: 2,
        explanationVi:
          "Nó có cổng USB-C có thể sạc điện thoại thông minh.",
        explanationEn: "It features a USB-C port that can charge smartphones.",
      },
      {
        question: "When can customers start pre-ordering?",
        options: [
          "Later this afternoon",
          "Tomorrow morning",
          "Next Monday",
          "In five days",
        ],
        correctIndex: 1,
        explanationVi:
          "Đơn đặt trước mở trên website vào sáng mai ('tomorrow morning').",
        explanationEn: "Pre-orders will be available on the website starting 'tomorrow morning'.",
      },
    ],
    isGenerated: false,
  },
  {
    id: "p4-13",
    part: 4,
    talkType: "Library Workshop Intro",
    voice: "en-CA-ClaraNeural",
    transcript:
      "Good evening everyone, and welcome to the Northside Library's workshop on resume writing. Before we begin, please silence your cell phones. Tonight, career coach David Tran will cover how to tailor your resume for applicant tracking software, followed by a twenty-minute Q&A session. Handouts with sample templates are available on the table near the back door.",
    questions: [
      {
        question: "What is the topic of tonight's workshop?",
        options: [
          "Public speaking skills",
          "Writing effective resumes",
          "Using library databases",
          "Starting a freelance business",
        ],
        correctIndex: 1,
        explanationVi:
          "Hội thảo tối nay bàn về cách viết CV/hồ sơ xin việc ('resume writing').",
        explanationEn: "Tonight's seminar will cover 'resume writing'.",
      },
      {
        question: "What will happen after David Tran's presentation?",
        options: [
          "Refreshments will be served.",
          "Individual interviews will start.",
          "A 20-minute Q&A session will be held.",
          "Participants will take a typing test.",
        ],
        correctIndex: 2,
        explanationVi:
          "Sau bài nói sẽ có phần hỏi đáp (Q&A) kéo dài 20 phút.",
        explanationEn: "Following the presentation, there will be a 20-minute question and answer (Q&A) session.",
      },
      {
        question: "Where can attendees find sample templates?",
        options: [
          "On the library's homepage",
          "At the front reception desk",
          "On a table near the back door",
          "Inside their email inbox",
        ],
        correctIndex: 2,
        explanationVi:
          "Tài liệu mẫu được đặt trên bàn gần cửa sau.",
        explanationEn: "Sample materials are located on a table near the back door.",
      },
    ],
    isGenerated: false,
  },
  {
    id: "p4-14",
    part: 4,
    talkType: "Voicemail · Delivery Update",
    voice: "en-GB-SoniaNeural",
    transcript:
      "Hello Ms. Bennett, this is Courier Express calling regarding your package from Milan Fashion. Our driver attempted delivery at two-fifteen today, but no one was available to sign for it. Because the parcel requires an adult signature, we will reattempt delivery tomorrow between nine A.M. and noon. If you won't be home, you can redirect it to a nearby pickup locker via the link in your text message.",
    questions: [
      {
        question: "Why wasn't the package delivered today?",
        options: [
          "The address was incomplete.",
          "The delivery truck broke down.",
          "Nobody was there to sign for it.",
          "The store cancelled the order.",
        ],
        correctIndex: 2,
        explanationVi:
          "Tài xế đến lúc 2:15 nhưng không có ai ở nhà để ký nhận.",
        explanationEn: "The driver arrived at 2:15 PM, but no one was home to sign for the delivery.",
      },
      {
        question: "When is the next delivery attempt scheduled?",
        options: [
          "Tonight after 6:00 P.M.",
          "Tomorrow between 9:00 A.M. and noon",
          "Tomorrow at 2:15 P.M.",
          "This Saturday morning",
        ],
        correctIndex: 1,
        explanationVi:
          "Công ty sẽ giao lại vào ngày mai trong khung giờ 9 giờ sáng đến 12 giờ trưa.",
        explanationEn: "The company will redeliver tomorrow between 9 AM and 12 PM.",
      },
      {
        question: "How can Ms. Bennett redirect the parcel to a locker?",
        options: [
          "By calling the fashion store",
          "By visiting the post office",
          "By using a link sent by text message",
          "By leaving a note on her door",
        ],
        correctIndex: 2,
        explanationVi:
          "Cô ấy có thể đổi địa điểm nhận sang tủ khóa gần nhà qua đường link trong tin nhắn SMS.",
        explanationEn: "She can change the delivery location to a locker near her home via a link in the SMS message.",
      },
    ],
    isGenerated: false,
  },
  {
    id: "p4-15",
    part: 4,
    talkType: "Award Ceremony Speech",
    voice: "en-US-AriaNeural",
    transcript:
      "Good evening, colleagues. Tonight we are proud to present our Annual Innovation Award to Dr. Kenji Watanabe from Research and Development. Over the past two years, Kenji led the team that reduced our factory's water consumption by thirty-five percent while improving product durability. Please join me in welcoming Dr. Watanabe to the stage to accept this honor.",
    questions: [
      {
        question: "Which department does Dr. Watanabe work in?",
        options: [
          "Human Resources",
          "Manufacturing Operations",
          "Research and Development",
          "Quality Control",
        ],
        correctIndex: 2,
        explanationVi:
          "Ông làm việc ở bộ phận Nghiên cứu và Phát triển (Research and Development).",
        explanationEn: "He works in the 'Research and Development' department.",
      },
      {
        question: "Why is Dr. Watanabe being honored?",
        options: [
          "He recruited twenty new engineers.",
          "He cut water usage by 35 percent.",
          "He opened a new overseas branch.",
          "He authored a safety manual.",
        ],
        correctIndex: 1,
        explanationVi:
          "Nhóm của ông đã giúp giảm 35% lượng nước tiêu thụ của nhà máy.",
        explanationEn: "His team helped reduce the factory's water consumption by 35%.",
      },
      {
        question: "What will happen next?",
        options: [
          "Dinner will be served.",
          "Dr. Watanabe will come up to the stage.",
          "A video presentation will play.",
          "Attendees will take group photos.",
        ],
        correctIndex: 1,
        explanationVi:
          "Người dẫn chương trình mời tiến sĩ Watanabe bước lên sân khấu nhận giải.",
        explanationEn: "The host invited Dr. Watanabe to the stage to accept the award.",
      },
    ],
    isGenerated: false,
  },
  {
    id: "p4-16",
    part: 4,
    talkType: "Hotel Welcome Message",
    voice: "en-AU-NatashaNeural",
    transcript:
      "Thank you for calling the Oceanview Resort. Our reservation desk is open daily from seven A.M. to eleven P.M. Please note that our outdoor infinity pool will be closed for routine tile cleaning this Wednesday from eight A.M. to two P.M., though our indoor heated pool and spa remain open as usual. To speak with an agent about existing bookings, please press two.",
    questions: [
      {
        question: "Why will the outdoor pool be closed on Wednesday?",
        options: [
          "A private party is scheduled.",
          "Routine tile cleaning is taking place.",
          "A storm is forecasted.",
          "New deck chairs are arriving.",
        ],
        correctIndex: 1,
        explanationVi:
          "Hồ bơi ngoài trời đóng cửa để vệ sinh gạch lát định kỳ ('routine tile cleaning').",
        explanationEn: "The outdoor pool is closed for 'routine tile cleaning'.",
      },
      {
        question: "What facility remains open on Wednesday morning?",
        options: [
          "The rooftop bar",
          "The tennis courts",
          "The indoor heated pool",
          "The beachfront restaurant",
        ],
        correctIndex: 2,
        explanationVi:
          "Hồ bơi nước nóng trong nhà và khu spa vẫn mở cửa bình thường.",
        explanationEn: "The indoor heated pool and spa area remain open.",
      },
      {
        question: "How can callers check an existing reservation?",
        options: [
          "By pressing 1",
          "By pressing 2",
          "By staying on the line",
          "By sending a fax",
        ],
        correctIndex: 1,
        explanationVi:
          "Bấm phím 2 để nói chuyện với nhân viên về đặt phòng hiện có.",
        explanationEn: "Press 2 to speak with a representative about existing reservations.",
      },
    ],
    isGenerated: false,
  },
  {
    id: "p4-17",
    part: 4,
    talkType: "Webinar Opening",
    voice: "en-CA-LiamNeural",
    transcript:
      "Hello everyone, and thanks for logging into today's webinar on sustainable supply chains. My name is Liam, and I'll be moderating today's session. A quick reminder that all participants are muted during the presentation, so please type your questions into the chat box on the right side of your screen. A recording of this session and the presentation slides will be emailed to everyone within forty-eight hours.",
    questions: [
      {
        question: "What is the speaker's role in the webinar?",
        options: [
          "Keynote speaker",
          "Technical support",
          "Moderator",
          "Sponsor representative",
        ],
        correctIndex: 2,
        explanationVi:
          "Anh ấy giới thiệu mình là người điều phối ('moderator') buổi hội thảo trực tuyến.",
        explanationEn: "He introduced himself as the 'moderator' for the online seminar.",
      },
      {
        question: "How should attendees ask questions?",
        options: [
          "By raising their virtual hand",
          "By typing in the chat box",
          "By unmuting their microphone",
          "By emailing after the event",
        ],
        correctIndex: 1,
        explanationVi:
          "Người tham dự gõ câu hỏi vào hộp chat bên phải màn hình.",
        explanationEn: "Attendees should type their questions into the chat box on the right side of the screen.",
      },
      {
        question: "What will participants receive within 48 hours?",
        options: [
          "A printed certificate",
          "A discount coupon",
          "Slides and a video recording",
          "A list of attendees",
        ],
        correctIndex: 2,
        explanationVi:
          "Bản ghi hình và slide bài trình bày sẽ được gửi qua email trong vòng 48 giờ.",
        explanationEn: "A recording and the presentation slides will be emailed within 48 hours.",
      },
    ],
    isGenerated: false,
  },
  {
    id: "p4-18",
    part: 4,
    talkType: "Restaurant Voicemail",
    voice: "en-US-AndrewNeural",
    transcript:
      "Hi, this is Chef Marco from Bella Napoli calling for Ms. Reed. Thank you for booking our private dining room for your retirement dinner on Friday night for eighteen guests. We've finalized the four-course menu you selected, including the gluten-free dessert option. Could you confirm by Thursday morning whether you'd like us to arrange floral centerpieces on the table as well?",
    questions: [
      {
        question: "What occasion is Ms. Reed celebrating?",
        options: [
          "A wedding anniversary",
          "A company merger",
          "A retirement dinner",
          "A birthday party",
        ],
        correctIndex: 2,
        explanationVi:
          "Bữa tối nhằm kỷ niệm dịp nghỉ hưu ('retirement dinner') cho 18 khách.",
        explanationEn: "The dinner is a 'retirement dinner' for 18 guests.",
      },
      {
        question: "What special dietary option was included?",
        options: [
          "Nut-free appetizers",
          "Gluten-free dessert",
          "Vegan main course",
          "Dairy-free soup",
        ],
        correctIndex: 1,
        explanationVi:
          "Thực đơn có món tráng miệng không chứa gluten ('gluten-free dessert').",
        explanationEn: "The menu includes a 'gluten-free dessert' option.",
      },
      {
        question: "What does Chef Marco want Ms. Reed to confirm?",
        options: [
          "The exact number of guests",
          "The arrival time on Friday",
          "Whether she wants floral table decorations",
          "How she will pay the deposit",
        ],
        correctIndex: 2,
        explanationVi:
          "Đầu bếp hỏi xác nhận xem có muốn đặt hoa trang trí giữa bàn không.",
        explanationEn: "The chef asked to confirm if they wanted to order table centerpieces.",
      },
    ],
    isGenerated: false,
  },
  {
    id: "p4-19",
    part: 4,
    talkType: "Fitness Studio Announcement",
    voice: "en-GB-RyanNeural",
    transcript:
      "Attention studio members! Next week we are launching two new early-morning cycling classes on Tuesdays and Thursdays at six A.M. Because space is limited to twenty bikes per session, please reserve your spot through our mobile app at least twelve hours in advance. Towel service and filtered water stations are complimentary for all attendees.",
    questions: [
      {
        question: "What is being added to the schedule next week?",
        options: [
          "Evening yoga sessions",
          "Weekend swimming lessons",
          "Early-morning cycling classes",
          "Outdoor running groups",
        ],
        correctIndex: 2,
        explanationVi:
          "Phòng tập mở thêm 2 lớp đạp xe sáng sớm lúc 6 giờ vào thứ Ba và thứ Năm.",
        explanationEn: "The gym is adding two early morning spin classes at 6 AM on Tuesdays and Thursdays.",
      },
      {
        question: "Why should members book in advance?",
        options: [
          "To receive a discounted rate",
          "Because there are only 20 bikes",
          "To choose their instructor",
          "Because walk-ins are not allowed at all",
        ],
        correctIndex: 1,
        explanationVi:
          "Số lượng giới hạn chỉ có 20 xe đạp mỗi buổi.",
        explanationEn: "There is a limited capacity of only 20 bikes per session.",
      },
      {
        question: "What is provided free of charge?",
        options: [
          "Cycling shoes",
          "Protein shakes",
          "Towels and filtered water",
          "Personal lockers",
        ],
        correctIndex: 2,
        explanationVi:
          "Dịch vụ khăn tắm và trạm nước lọc miễn phí ('complimentary') cho học viên.",
        explanationEn: "Towel service and water stations are provided 'complimentary' for members.",
      },
    ],
    isGenerated: false,
  },
  {
    id: "p4-20",
    part: 4,
    talkType: "City Festival Radio Spot",
    voice: "en-AU-WilliamNeural",
    transcript:
      "Make plans now for the Harbor Food and Music Festival happening this Sunday from eleven A.M. to nine P.M. at Waterfront Park! Over thirty local food trucks and four live bands will perform throughout the day. Admission is completely free, and extra shuttle buses will run every ten minutes from the Central Train Station because parking near the park will be closed to the public.",
    questions: [
      {
        question: "How much does it cost to enter the festival?",
        options: ["Free of charge", "$10 per person", "$15 per family", "$20 at the gate"],
        correctIndex: 0,
        explanationVi:
          "Thông báo nói rõ vé vào cổng hoàn toàn miễn phí ('Admission is completely free').",
        explanationEn: "The announcement clearly states that 'Admission is completely free'.",
      },
      {
        question: "What will be featured at the event?",
        options: [
          "A marathon race",
          "Food trucks and live bands",
          "An indoor craft market",
          "A fireworks competition",
        ],
        correctIndex: 1,
        explanationVi:
          "Lễ hội có hơn 30 xe bán đồ ăn địa phương và 4 ban nhạc biểu diễn trực tiếp.",
        explanationEn: "The festival features over 30 local food trucks and four live bands.",
      },
      {
        question: "How are visitors advised to get to Waterfront Park?",
        options: [
          "By driving to the park garage",
          "By taking a ferry",
          "By taking a shuttle bus from Central Train Station",
          "By renting bicycles",
        ],
        correctIndex: 2,
        explanationVi:
          "Bãi đỗ xe gần công viên đóng cửa nên có xe buýt trung chuyển chạy mỗi 10 phút từ ga trung tâm.",
        explanationEn: "The parking lot near the park is closed, so a shuttle bus runs every 10 minutes from the central station.",
      },
    ],
    isGenerated: false,
  },
];
