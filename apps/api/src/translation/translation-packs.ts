import type { CefrLevel } from "@english-learning/contracts";

export interface CuratedTranslationItem {
  id: string;
  viPrompt: string;
  referenceEn: string;
  cefrLevel: CefrLevel;
}

export interface CuratedTranslationPack {
  id: string;
  titleVi: string;
  titleEn: string;
  cefrLevel: CefrLevel;
  items: CuratedTranslationItem[];
}

export const CURATED_TRANSLATION_PACKS: CuratedTranslationPack[] = [
  {
    "id": "starter-basics",
    "titleVi": "Làm quen cơ bản",
    "titleEn": "Starter Basics",
    "cefrLevel": "A1",
    "items": [
      {
        "id": "a1-1",
        "viPrompt": "Xin chào, tên tôi là Minh. Rất vui được gặp bạn.",
        "referenceEn": "Hello, my name is Minh. Nice to meet you.",
        "cefrLevel": "A1"
      },
      {
        "id": "a1-2",
        "viPrompt": "Hôm nay tôi uống một ly cà phê sữa vào buổi sáng.",
        "referenceEn": "Today I drink a cup of milk coffee in the morning.",
        "cefrLevel": "A1"
      },
      {
        "id": "a1-3",
        "viPrompt": "Nhà tôi ở gần công viên và trường học.",
        "referenceEn": "My house is near the park and the school.",
        "cefrLevel": "A1"
      },
      {
        "id": "a1-4",
        "viPrompt": "Bạn có thích nghe nhạc tiếng Anh không?",
        "referenceEn": "Do you like listening to English music?",
        "cefrLevel": "A1"
      },
      {
        "id": "a1-5",
        "viPrompt": "Tôi đi làm bằng xe máy mỗi ngày.",
        "referenceEn": "I go to work by motorbike every day.",
        "cefrLevel": "A1"
      },
      {
        "id": "a1-6",
        "viPrompt": "Bây giờ là bảy giờ tối và tôi đang nấu bữa tối.",
        "referenceEn": "It is seven in the evening and I am cooking dinner.",
        "cefrLevel": "A1"
      },
      {
        "id": "a1-f1",
        "viPrompt": "Tôi thức dậy lúc sáu giờ rưỡi mỗi sáng.",
        "referenceEn": "I wake up at six thirty every morning.",
        "cefrLevel": "A1"
      },
      {
        "id": "a1-f2",
        "viPrompt": "Mẹ tôi nấu bữa sáng cho cả nhà.",
        "referenceEn": "My mother cooks breakfast for the whole family.",
        "cefrLevel": "A1"
      },
      {
        "id": "a1-f3",
        "viPrompt": "Em trai tôi đi học bằng xe đạp.",
        "referenceEn": "My younger brother goes to school by bicycle.",
        "cefrLevel": "A1"
      },
      {
        "id": "a1-f4",
        "viPrompt": "Tôi làm việc từ thứ Hai đến thứ Sáu.",
        "referenceEn": "I work from Monday to Friday.",
        "cefrLevel": "A1"
      },
      {
        "id": "a1-f5",
        "viPrompt": "Vào buổi tối, chúng tôi xem tivi cùng nhau.",
        "referenceEn": "In the evening, we watch TV together.",
        "cefrLevel": "A1"
      },
      {
        "id": "a1-f6",
        "viPrompt": "Bố tôi thích đọc báo sau bữa tối.",
        "referenceEn": "My father likes reading the newspaper after dinner.",
        "cefrLevel": "A1"
      },
      {
        "id": "a1-f7",
        "viPrompt": "Tôi thường đi ngủ lúc mười giờ tối.",
        "referenceEn": "I usually go to bed at ten o'clock at night.",
        "cefrLevel": "A1"
      },
      {
        "id": "a1-f8",
        "viPrompt": "Cuối tuần này tôi sẽ thăm ông bà.",
        "referenceEn": "This weekend I will visit my grandparents.",
        "cefrLevel": "A1"
      },
      {
        "id": "a1-s1",
        "viPrompt": "Cái áo sơ mi màu xanh này giá bao nhiêu?",
        "referenceEn": "How much is this blue shirt?",
        "cefrLevel": "A1"
      },
      {
        "id": "a1-s2",
        "viPrompt": "Cho tôi một chai nước suối lạnh, làm ơn.",
        "referenceEn": "Please give me a bottle of cold water.",
        "cefrLevel": "A1"
      },
      {
        "id": "a1-s3",
        "viPrompt": "Tôi muốn mua hai cân táo tươi.",
        "referenceEn": "I want to buy two kilos of fresh apples.",
        "cefrLevel": "A1"
      },
      {
        "id": "a1-s4",
        "viPrompt": "Cửa hàng mở cửa lúc mấy giờ?",
        "referenceEn": "What time does the store open?",
        "cefrLevel": "A1"
      },
      {
        "id": "a1-s5",
        "viPrompt": "Món phở này rất ngon nhưng hơi cay.",
        "referenceEn": "This pho is very delicious, but a little spicy.",
        "cefrLevel": "A1"
      },
      {
        "id": "a1-s6",
        "viPrompt": "Tôi có thể trả bằng thẻ ngân hàng không?",
        "referenceEn": "Can I pay by bank card?",
        "cefrLevel": "A1"
      },
      {
        "id": "a1-s7",
        "viPrompt": "Tôi đang tìm một đôi giày màu đen cỡ 40.",
        "referenceEn": "I am looking for a pair of black shoes in size 40.",
        "cefrLevel": "A1"
      },
      {
        "id": "a1-s8",
        "viPrompt": "Cảm ơn rất nhiều, chúc bạn một ngày tốt lành!",
        "referenceEn": "Thank you very much, have a nice day!",
        "cefrLevel": "A1"
      },
      {
        "id": "a1-x1",
        "viPrompt": "Tôi tên là Lan và tôi hai mươi lăm tuổi.",
        "referenceEn": "My name is Lan and I am twenty-five years old.",
        "cefrLevel": "A1"
      },
      {
        "id": "a1-x2",
        "viPrompt": "Hôm nay trời nắng và rất ấm áp.",
        "referenceEn": "Today it is sunny and very warm.",
        "cefrLevel": "A1"
      },
      {
        "id": "a1-x3",
        "viPrompt": "Bàn làm việc của tôi ở cạnh cửa sổ.",
        "referenceEn": "My desk is next to the window.",
        "cefrLevel": "A1"
      },
      {
        "id": "a1-x4",
        "viPrompt": "Cô ấy là giáo viên tiếng Anh ở trường tôi.",
        "referenceEn": "She is an English teacher at my school.",
        "cefrLevel": "A1"
      },
      {
        "id": "a1-x5",
        "viPrompt": "Chúng tôi có hai con mèo màu trắng.",
        "referenceEn": "We have two white cats.",
        "cefrLevel": "A1"
      },
      {
        "id": "a1-x6",
        "viPrompt": "Bạn sống ở thành phố nào?",
        "referenceEn": "Which city do you live in?",
        "cefrLevel": "A1"
      },
      {
        "id": "a1-x7",
        "viPrompt": "Tôi không uống cà phê vào buổi tối.",
        "referenceEn": "I do not drink coffee in the evening.",
        "cefrLevel": "A1"
      },
      {
        "id": "a1-x8",
        "viPrompt": "Anh ấy đi làm lúc tám giờ sáng.",
        "referenceEn": "He goes to work at eight o'clock in the morning.",
        "cefrLevel": "A1"
      },
      {
        "id": "a1-x9",
        "viPrompt": "Quyển sách này rất hay và dễ hiểu.",
        "referenceEn": "This book is very good and easy to understand.",
        "cefrLevel": "A1"
      },
      {
        "id": "a1-x10",
        "viPrompt": "Phòng khách của nhà tôi rất rộng.",
        "referenceEn": "My living room is very large.",
        "cefrLevel": "A1"
      },
      {
        "id": "a1-x11",
        "viPrompt": "Tôi thích ăn trái cây tươi mỗi ngày.",
        "referenceEn": "I like eating fresh fruit every day.",
        "cefrLevel": "A1"
      },
      {
        "id": "a1-x12",
        "viPrompt": "Xe buýt số 10 dừng ngay trước công ty.",
        "referenceEn": "Bus number 10 stops right in front of the company.",
        "cefrLevel": "A1"
      },
      {
        "id": "a1-x13",
        "viPrompt": "Chị gái tôi đang nấu bữa trưa trong bếp.",
        "referenceEn": "My older sister is cooking lunch in the kitchen.",
        "cefrLevel": "A1"
      },
      {
        "id": "a1-x14",
        "viPrompt": "Bạn có anh chị em nào không?",
        "referenceEn": "Do you have any brothers or sisters?",
        "cefrLevel": "A1"
      },
      {
        "id": "a1-x15",
        "viPrompt": "Ngày mai là thứ Bảy, tôi không phải đi làm.",
        "referenceEn": "Tomorrow is Saturday, so I do not have to go to work.",
        "cefrLevel": "A1"
      },
      {
        "id": "a1-x16",
        "viPrompt": "Tôi cần mua một cây bút mới và hai quyển vở.",
        "referenceEn": "I need to buy a new pen and two notebooks.",
        "cefrLevel": "A1"
      },
      {
        "id": "a1-x17",
        "viPrompt": "Nhà vệ sinh ở tầng hai, bên tay phải.",
        "referenceEn": "The restroom is on the second floor, on the right.",
        "cefrLevel": "A1"
      },
      {
        "id": "a1-x18",
        "viPrompt": "Mùa hè ở đây thường rất nóng.",
        "referenceEn": "Summer here is usually very hot.",
        "cefrLevel": "A1"
      },
      {
        "id": "a1-x19",
        "viPrompt": "Tôi rất thích nghe nhạc trước khi ngủ.",
        "referenceEn": "I really like listening to music before sleeping.",
        "cefrLevel": "A1"
      },
      {
        "id": "a1-x20",
        "viPrompt": "Con chó nhỏ đang chạy trong vườn.",
        "referenceEn": "The small dog is running in the garden.",
        "cefrLevel": "A1"
      },
      {
        "id": "a1-x21",
        "viPrompt": "Xin lỗi, bây giờ là mấy giờ rồi ạ?",
        "referenceEn": "Excuse me, what time is it now?",
        "cefrLevel": "A1"
      },
      {
        "id": "a1-x22",
        "viPrompt": "Tôi uống hai lít nước mỗi ngày.",
        "referenceEn": "I drink two liters of water every day.",
        "cefrLevel": "A1"
      },
      {
        "id": "a1-x23",
        "viPrompt": "Áo khoác của bạn màu đỏ rất đẹp.",
        "referenceEn": "Your red jacket is very nice.",
        "cefrLevel": "A1"
      },
      {
        "id": "a1-x24",
        "viPrompt": "Chúng tôi ăn cơm tối lúc bảy giờ.",
        "referenceEn": "We eat dinner at seven o'clock.",
        "cefrLevel": "A1"
      },
      {
        "id": "a1-x25",
        "viPrompt": "Tôi có một cuộc hẹn với nha sĩ vào thứ Tư.",
        "referenceEn": "I have an appointment with the dentist on Wednesday.",
        "cefrLevel": "A1"
      },
      {
        "id": "a1-x26",
        "viPrompt": "Siêu thị ở đối diện ngân hàng.",
        "referenceEn": "The supermarket is opposite the bank.",
        "cefrLevel": "A1"
      },
      {
        "id": "a1-x27",
        "viPrompt": "Anh ấy có thể bơi rất giỏi.",
        "referenceEn": "He can swim very well.",
        "cefrLevel": "A1"
      },
      {
        "id": "a1-x28",
        "viPrompt": "Tôi thường đi bộ đến trạm xe buýt.",
        "referenceEn": "I usually walk to the bus stop.",
        "cefrLevel": "A1"
      },
      {
        "id": "a1-x29",
        "viPrompt": "Điện thoại của tôi đang ở trên bàn.",
        "referenceEn": "My phone is on the table.",
        "cefrLevel": "A1"
      },
      {
        "id": "a1-x30",
        "viPrompt": "Bạn muốn uống trà nóng hay nước cam?",
        "referenceEn": "Do you want to drink hot tea or orange juice?",
        "cefrLevel": "A1"
      },
      {
        "id": "a1-x31",
        "viPrompt": "Cuối tuần tôi hay đi dạo cùng bạn bè.",
        "referenceEn": "On weekends I often go for a walk with friends.",
        "cefrLevel": "A1"
      },
      {
        "id": "a1-x32",
        "viPrompt": "Bức ảnh này chụp gia đình tôi năm ngoái.",
        "referenceEn": "This photo shows my family last year.",
        "cefrLevel": "A1"
      },
      {
        "id": "a1-x33",
        "viPrompt": "Tôi đang học từ vựng mới mỗi buổi tối.",
        "referenceEn": "I am learning new vocabulary every evening.",
        "cefrLevel": "A1"
      },
      {
        "id": "a1-x34",
        "viPrompt": "Đừng quên đóng cửa trước khi ra ngoài.",
        "referenceEn": "Do not forget to close the door before going out.",
        "cefrLevel": "A1"
      },
      {
        "id": "a1-x35",
        "viPrompt": "Hôm nay tôi cảm thấy rất vui và khỏe.",
        "referenceEn": "Today I feel very happy and healthy.",
        "cefrLevel": "A1"
      },
      {
        "id": "a1-x36",
        "viPrompt": "Cửa hàng bánh ngọt mở cửa suốt cả tuần.",
        "referenceEn": "The bakery is open all week.",
        "cefrLevel": "A1"
      },
      {
        "id": "a1-x37",
        "viPrompt": "Tôi thích màu xanh lá cây hơn màu vàng.",
        "referenceEn": "I prefer green to yellow.",
        "cefrLevel": "A1"
      },
      {
        "id": "a1-x38",
        "viPrompt": "Hẹn gặp lại bạn vào sáng thứ Hai nhé!",
        "referenceEn": "See you again on Monday morning!",
        "cefrLevel": "A1"
      }
    ]
  },
  {
    "id": "daily-life",
    "titleVi": "Giao tiếp hàng ngày",
    "titleEn": "Everyday Conversations",
    "cefrLevel": "A2",
    "items": [
      {
        "id": "dl-1",
        "viPrompt": "Cuối tuần này bạn thường làm gì để thư giãn sau giờ làm việc?",
        "referenceEn": "What do you usually do this weekend to relax after work?",
        "cefrLevel": "A2"
      },
      {
        "id": "dl-2",
        "viPrompt": "Tôi thích đi dạo quanh chợ cuối tuần và thử các món ăn đường phố.",
        "referenceEn": "I enjoy walking around the weekend market and trying street food.",
        "cefrLevel": "A2"
      },
      {
        "id": "dl-3",
        "viPrompt": "Xin lỗi, bạn có thể nói chậm hơn một chút được không?",
        "referenceEn": "Excuse me, could you speak a little more slowly?",
        "cefrLevel": "A2"
      },
      {
        "id": "dl-4",
        "viPrompt": "Hôm nay trời khá mát mẻ, rất thích hợp để đi uống cà phê với bạn bè.",
        "referenceEn": "The weather is quite cool today, perfect for grabbing coffee with friends.",
        "cefrLevel": "B1"
      },
      {
        "id": "dl-5",
        "viPrompt": "Mỗi sáng tôi dành khoảng hai mươi phút để luyện nghe tiếng Anh.",
        "referenceEn": "Every morning I spend about twenty minutes practicing English listening.",
        "cefrLevel": "A2"
      },
      {
        "id": "dl-6",
        "viPrompt": "Nếu bạn không phiền, chúng ta có thể hẹn gặp nhau lúc bảy giờ tối nay không?",
        "referenceEn": "If you don't mind, could we meet up at seven o'clock tonight?",
        "cefrLevel": "B1"
      },
      {
        "id": "dl-7",
        "viPrompt": "Món này trông rất ngon, nhưng tôi không ăn được đồ quá cay.",
        "referenceEn": "This dish looks delicious, but I can't eat food that is too spicy.",
        "cefrLevel": "A2"
      },
      {
        "id": "dl-8",
        "viPrompt": "Cảm ơn bạn đã dành thời gian giúp tôi giải quyết vấn đề này.",
        "referenceEn": "Thank you for taking the time to help me solve this problem.",
        "cefrLevel": "B1"
      },
      {
        "id": "a2-t1",
        "viPrompt": "Xin lỗi, nhà ga gần nhất ở đâu vậy ạ?",
        "referenceEn": "Excuse me, where is the nearest train station?",
        "cefrLevel": "A2"
      },
      {
        "id": "a2-t2",
        "viPrompt": "Bạn đi thẳng hai dãy nhà rồi rẽ trái ở đèn giao thông.",
        "referenceEn": "Go straight for two blocks and turn left at the traffic light.",
        "cefrLevel": "A2"
      },
      {
        "id": "a2-t3",
        "viPrompt": "Chuyến bay của chúng tôi bị hoãn ba mươi phút vì trời mưa.",
        "referenceEn": "Our flight was delayed for thirty minutes because of the rain.",
        "cefrLevel": "A2"
      },
      {
        "id": "a2-t4",
        "viPrompt": "Tôi đã đặt một phòng đôi hướng biển cho hai đêm.",
        "referenceEn": "I booked a double room with an ocean view for two nights.",
        "cefrLevel": "A2"
      },
      {
        "id": "a2-t5",
        "viPrompt": "Từ khách sạn ra sân bay mất khoảng bao lâu?",
        "referenceEn": "How long does it take from the hotel to the airport?",
        "cefrLevel": "A2"
      },
      {
        "id": "a2-t6",
        "viPrompt": "Làm ơn cho tôi xem hộ chiếu và vé máy bay của bạn.",
        "referenceEn": "Please show me your passport and boarding pass.",
        "cefrLevel": "A2"
      },
      {
        "id": "a2-t7",
        "viPrompt": "Tôi thích đi du lịch bằng tàu hỏa hơn vì ngắm được cảnh đẹp.",
        "referenceEn": "I prefer traveling by train because I can enjoy the scenery.",
        "cefrLevel": "A2"
      },
      {
        "id": "a2-t8",
        "viPrompt": "Đừng quên mang theo áo khoác vì tối nay trời sẽ lạnh.",
        "referenceEn": "Don't forget to bring a jacket because it will be cold tonight.",
        "cefrLevel": "A2"
      },
      {
        "id": "a2-h1",
        "viPrompt": "Hôm qua tôi bị đau đầu nhẹ nên đã đi ngủ sớm.",
        "referenceEn": "Yesterday I had a mild headache, so I went to bed early.",
        "cefrLevel": "A2"
      },
      {
        "id": "a2-h2",
        "viPrompt": "Bác sĩ khuyên tôi nên uống nhiều nước và tập thể dục đều đặn.",
        "referenceEn": "The doctor advised me to drink plenty of water and exercise regularly.",
        "cefrLevel": "A2"
      },
      {
        "id": "a2-h3",
        "viPrompt": "Tôi bắt đầu học chơi guitar cách đây sáu tháng.",
        "referenceEn": "I started learning to play the guitar six months ago.",
        "cefrLevel": "A2"
      },
      {
        "id": "a2-h4",
        "viPrompt": "Chiều thứ Bảy này bạn có rảnh đi đánh cầu lông không?",
        "referenceEn": "Are you free to play badminton this Saturday afternoon?",
        "cefrLevel": "A2"
      },
      {
        "id": "a2-h5",
        "viPrompt": "Chụp ảnh phong cảnh là sở thích lớn nhất của tôi khi đi du lịch.",
        "referenceEn": "Taking landscape photos is my biggest hobby when traveling.",
        "cefrLevel": "A2"
      },
      {
        "id": "a2-h6",
        "viPrompt": "Món này ít đường hơn nhiều so với món kia.",
        "referenceEn": "This dish has much less sugar than the other one.",
        "cefrLevel": "A2"
      },
      {
        "id": "a2-h7",
        "viPrompt": "Tôi thường chạy bộ ở công viên mỗi sáng khoảng hai mươi phút.",
        "referenceEn": "I usually jog in the park every morning for about twenty minutes.",
        "cefrLevel": "A2"
      },
      {
        "id": "a2-h8",
        "viPrompt": "Nếu trời không mưa ngày mai, chúng ta sẽ đi dã ngoại nhé.",
        "referenceEn": "If it doesn't rain tomorrow, we will go on a picnic.",
        "cefrLevel": "A2"
      },
      {
        "id": "a2-x1",
        "viPrompt": "Cuối tuần trước tôi đã đi xem phim với hai người bạn thân.",
        "referenceEn": "Last weekend I went to see a movie with two close friends.",
        "cefrLevel": "A2"
      },
      {
        "id": "a2-x2",
        "viPrompt": "Bạn đã bao giờ đi du lịch đến Đà Nẵng chưa?",
        "referenceEn": "Have you ever traveled to Da Nang?",
        "cefrLevel": "A2"
      },
      {
        "id": "a2-x3",
        "viPrompt": "Tôi đang tìm một căn hộ nhỏ gần ga tàu điện.",
        "referenceEn": "I am looking for a small apartment near the train station.",
        "cefrLevel": "A2"
      },
      {
        "id": "a2-x4",
        "viPrompt": "Thời tiết hôm nay mát mẻ hơn hôm qua nhiều.",
        "referenceEn": "The weather today is much cooler than yesterday.",
        "cefrLevel": "A2"
      },
      {
        "id": "a2-x5",
        "viPrompt": "Tôi quên mang theo ô nên bị ướt hết trên đường về.",
        "referenceEn": "I forgot to bring my umbrella, so I got completely wet on the way home.",
        "cefrLevel": "A2"
      },
      {
        "id": "a2-x6",
        "viPrompt": "Chúng tôi dự định tổ chức tiệc sinh nhật vào tối thứ Sáu.",
        "referenceEn": "We plan to hold a birthday party on Friday night.",
        "cefrLevel": "A2"
      },
      {
        "id": "a2-x7",
        "viPrompt": "Bạn có thể nói chậm hơn một chút được không?",
        "referenceEn": "Could you speak a little more slowly?",
        "cefrLevel": "A2"
      },
      {
        "id": "a2-x8",
        "viPrompt": "Chiếc máy tính xách tay này nhẹ hơn chiếc cũ của tôi.",
        "referenceEn": "This laptop is lighter than my old one.",
        "cefrLevel": "A2"
      },
      {
        "id": "a2-x9",
        "viPrompt": "Tôi phải ở lại văn phòng muộn hôm nay để hoàn thành bài thuyết trình.",
        "referenceEn": "I have to stay at the office late today to finish the presentation.",
        "cefrLevel": "A2"
      },
      {
        "id": "a2-x10",
        "viPrompt": "Khi tôi đến sân bay, trời bắt đầu mưa to.",
        "referenceEn": "When I arrived at the airport, it started raining heavily.",
        "cefrLevel": "A2"
      },
      {
        "id": "a2-x11",
        "viPrompt": "Tôi thích tự nấu ăn ở nhà hơn là đi ăn ngoài mỗi ngày.",
        "referenceEn": "I prefer cooking at home to eating out every day.",
        "cefrLevel": "A2"
      },
      {
        "id": "a2-x12",
        "viPrompt": "Bạn mất bao lâu để đi từ nhà đến chỗ làm?",
        "referenceEn": "How long does it take you to get from home to work?",
        "cefrLevel": "A2"
      },
      {
        "id": "a2-x13",
        "viPrompt": "Chúng tôi đã đặt bàn cho bốn người lúc bảy giờ tối.",
        "referenceEn": "We reserved a table for four people at seven in the evening.",
        "cefrLevel": "A2"
      },
      {
        "id": "a2-x14",
        "viPrompt": "Tháng sau tôi sẽ tham gia một khóa học nấu ăn.",
        "referenceEn": "Next month I am going to join a cooking class.",
        "cefrLevel": "A2"
      },
      {
        "id": "a2-x15",
        "viPrompt": "Tôi không tìm thấy chìa khóa xe ở đâu cả.",
        "referenceEn": "I cannot find my car keys anywhere.",
        "cefrLevel": "A2"
      },
      {
        "id": "a2-x16",
        "viPrompt": "Bức thư này được gửi từ văn phòng ở Singapore.",
        "referenceEn": "This letter was sent from the office in Singapore.",
        "cefrLevel": "A2"
      },
      {
        "id": "a2-x17",
        "viPrompt": "Nếu bạn mệt, hãy nghỉ ngơi khoảng mười lăm phút nhé.",
        "referenceEn": "If you are tired, take a rest for about fifteen minutes.",
        "cefrLevel": "A2"
      },
      {
        "id": "a2-x18",
        "viPrompt": "Tôi thường nghe podcast tiếng Anh khi đang rửa bát.",
        "referenceEn": "I usually listen to English podcasts while washing the dishes.",
        "cefrLevel": "A2"
      },
      {
        "id": "a2-x19",
        "viPrompt": "Giá vé máy bay vào mùa hè thường đắt hơn mùa thu.",
        "referenceEn": "Flight tickets in summer are usually more expensive than in autumn.",
        "cefrLevel": "A2"
      },
      {
        "id": "a2-x20",
        "viPrompt": "Anh ấy đã giúp tôi sửa lỗi mạng trên máy tính.",
        "referenceEn": "He helped me fix the network error on my computer.",
        "cefrLevel": "A2"
      },
      {
        "id": "a2-x21",
        "viPrompt": "Đừng lo lắng quá, mọi chuyện rồi sẽ ổn thôi.",
        "referenceEn": "Do not worry too much; everything will be fine.",
        "cefrLevel": "A2"
      },
      {
        "id": "a2-x22",
        "viPrompt": "Tôi vừa nhận được tin nhắn từ đồng nghiệp cũ.",
        "referenceEn": "I just received a text message from a former colleague.",
        "cefrLevel": "A2"
      },
      {
        "id": "a2-x23",
        "viPrompt": "Khách sạn này có hồ bơi và phòng tập thể dục miễn phí.",
        "referenceEn": "This hotel has a free swimming pool and gym.",
        "cefrLevel": "A2"
      },
      {
        "id": "a2-x24",
        "viPrompt": "Tôi muốn đổi cái áo này sang cỡ lớn hơn.",
        "referenceEn": "I would like to exchange this shirt for a larger size.",
        "cefrLevel": "A2"
      },
      {
        "id": "a2-x25",
        "viPrompt": "Sáng nay đường phố rất đông vì có hội chợ.",
        "referenceEn": "This morning the streets were very crowded because of a fair.",
        "cefrLevel": "A2"
      },
      {
        "id": "a2-x26",
        "viPrompt": "Bạn có muốn thử món tráng miệng đặc biệt hôm nay không?",
        "referenceEn": "Would you like to try today's special dessert?",
        "cefrLevel": "A2"
      },
      {
        "id": "a2-x27",
        "viPrompt": "Tôi cần sạc điện thoại trước khi ra khỏi nhà.",
        "referenceEn": "I need to charge my phone before leaving home.",
        "cefrLevel": "A2"
      },
      {
        "id": "a2-x28",
        "viPrompt": "Cô ấy học tiếng Anh rất chăm chỉ để chuẩn bị đi du học.",
        "referenceEn": "She studies English very hard to prepare for studying abroad.",
        "cefrLevel": "A2"
      },
      {
        "id": "a2-x29",
        "viPrompt": "Chúng tôi đã chụp rất nhiều ảnh đẹp ở bảo tàng.",
        "referenceEn": "We took a lot of nice photos at the museum.",
        "cefrLevel": "A2"
      },
      {
        "id": "a2-x30",
        "viPrompt": "Làm ơn cho tôi hóa đơn thanh toán, cảm ơn.",
        "referenceEn": "Please bring me the bill, thank you.",
        "cefrLevel": "A2"
      },
      {
        "id": "a2-x31",
        "viPrompt": "Tôi thích đọc truyện ngắn trước giờ đi ngủ để thư giãn.",
        "referenceEn": "I like reading short stories before bedtime to relax.",
        "cefrLevel": "A2"
      },
      {
        "id": "a2-x32",
        "viPrompt": "Xe lửa sẽ khởi hành trong vòng mười phút nữa.",
        "referenceEn": "The train will depart in ten minutes.",
        "cefrLevel": "A2"
      },
      {
        "id": "a2-x33",
        "viPrompt": "Bạn có biết quán cà phê nào yên tĩnh quanh đây không?",
        "referenceEn": "Do you know any quiet coffee shops around here?",
        "cefrLevel": "A2"
      },
      {
        "id": "a2-x34",
        "viPrompt": "Tôi đã mất gần một tiếng để tìm chỗ đỗ xe.",
        "referenceEn": "It took me nearly an hour to find a parking space.",
        "cefrLevel": "A2"
      },
      {
        "id": "a2-x35",
        "viPrompt": "Cuối năm nay gia đình tôi sẽ đi du lịch cùng nhau.",
        "referenceEn": "At the end of this year my family will travel together.",
        "cefrLevel": "A2"
      },
      {
        "id": "a2-x36",
        "viPrompt": "Cảm ơn bạn rất nhiều vì đã đón tôi ở sân bay.",
        "referenceEn": "Thank you very much for picking me up at the airport.",
        "cefrLevel": "A2"
      }
    ]
  },
  {
    "id": "work-career",
    "titleVi": "Công việc & Phỏng vấn",
    "titleEn": "Work & Career",
    "cefrLevel": "B1",
    "items": [
      {
        "id": "wc-1",
        "viPrompt": "Tôi đã có ba năm kinh nghiệm làm việc trong lĩnh vực phát triển phần mềm.",
        "referenceEn": "I have three years of experience working in software development.",
        "cefrLevel": "B1"
      },
      {
        "id": "wc-2",
        "viPrompt": "Chúng ta cần hoàn thành báo cáo này trước thứ Sáu để kịp cuộc họp với khách hàng.",
        "referenceEn": "We need to finish this report before Friday in time for the client meeting.",
        "cefrLevel": "B1"
      },
      {
        "id": "wc-3",
        "viPrompt": "Điểm mạnh lớn nhất của tôi là khả năng học hỏi nhanh và làm việc nhóm hiệu quả.",
        "referenceEn": "My greatest strength is my ability to learn quickly and work effectively in a team.",
        "cefrLevel": "B1"
      },
      {
        "id": "wc-4",
        "viPrompt": "Tôi sẽ kiểm tra lại lịch trình và gửi phản hồi cho bạn qua email vào chiều nay.",
        "referenceEn": "I will check my schedule and get back to you via email this afternoon.",
        "cefrLevel": "B1"
      },
      {
        "id": "wc-5",
        "viPrompt": "Cuộc họp hôm nay bị hoãn sang sáng mai vì một số thành viên đang bận.",
        "referenceEn": "Today's meeting has been postponed until tomorrow morning because some members are busy.",
        "cefrLevel": "B2"
      },
      {
        "id": "wc-6",
        "viPrompt": "Việc giao tiếp rõ ràng giúp cả nhóm tránh được nhiều hiểu lầm không đáng có.",
        "referenceEn": "Clear communication helps the whole team avoid unnecessary misunderstandings.",
        "cefrLevel": "B2"
      },
      {
        "id": "wc-7",
        "viPrompt": "Bạn có thể chia sẻ thêm chi tiết về yêu cầu của dự án này được không?",
        "referenceEn": "Could you share more details about the requirements of this project?",
        "cefrLevel": "B1"
      },
      {
        "id": "wc-8",
        "viPrompt": "Mục tiêu của tôi trong năm nay là nâng cao khả năng thuyết trình bằng tiếng Anh.",
        "referenceEn": "My goal this year is to improve my English presentation skills.",
        "cefrLevel": "B1"
      },
      {
        "id": "b1-m1",
        "viPrompt": "Trước khi bắt đầu cuộc họp, hãy cùng điểm qua các mục tiêu tuần này.",
        "referenceEn": "Before we start the meeting, let's review our goals for this week.",
        "cefrLevel": "B1"
      },
      {
        "id": "b1-m2",
        "viPrompt": "Tôi hoàn toàn đồng ý với đề xuất cắt giảm chi phí của bạn.",
        "referenceEn": "I completely agree with your proposal to reduce costs.",
        "cefrLevel": "B1"
      },
      {
        "id": "b1-m3",
        "viPrompt": "Bạn có thể chia sẻ màn hình để mọi người xem bản thiết kế mới không?",
        "referenceEn": "Could you share your screen so everyone can see the new design?",
        "cefrLevel": "B1"
      },
      {
        "id": "b1-m4",
        "viPrompt": "Chúng ta cần hoàn thành báo cáo tài chính trước thứ Sáu tuần sau.",
        "referenceEn": "We need to finish the financial report before next Friday.",
        "cefrLevel": "B1"
      },
      {
        "id": "b1-m5",
        "viPrompt": "Nếu khách hàng yêu cầu chỉnh sửa thêm, nhóm kỹ thuật sẽ hỗ trợ ngay.",
        "referenceEn": "If the client requests further changes, the engineering team will support them right away.",
        "cefrLevel": "B1"
      },
      {
        "id": "b1-m6",
        "viPrompt": "Tôi đã làm việc ở bộ phận tiếp thị được hơn ba năm rồi.",
        "referenceEn": "I have worked in the marketing department for over three years.",
        "cefrLevel": "B1"
      },
      {
        "id": "b1-m7",
        "viPrompt": "Xin lỗi vì vào họp muộn, đường hôm nay kẹt xe quá.",
        "referenceEn": "Sorry for joining the meeting late; the traffic was really heavy today.",
        "cefrLevel": "B1"
      },
      {
        "id": "b1-m8",
        "viPrompt": "Tôi sẽ gửi biên bản cuộc họp qua email cho cả nhóm vào cuối ngày.",
        "referenceEn": "I will email the meeting minutes to the whole team by the end of the day.",
        "cefrLevel": "B1"
      },
      {
        "id": "b1-j1",
        "viPrompt": "Điểm mạnh lớn nhất của tôi là khả năng giải quyết vấn đề dưới áp lực.",
        "referenceEn": "My greatest strength is my ability to solve problems under pressure.",
        "cefrLevel": "B1"
      },
      {
        "id": "b1-j2",
        "viPrompt": "Tại sao bạn lại muốn ứng tuyển vào vị trí này tại công ty chúng tôi?",
        "referenceEn": "Why are you interested in applying for this position at our company?",
        "cefrLevel": "B1"
      },
      {
        "id": "b1-j3",
        "viPrompt": "Trong công việc trước đây, tôi từng quản lý một nhóm gồm năm thành viên.",
        "referenceEn": "In my previous job, I managed a team of five members.",
        "cefrLevel": "B1"
      },
      {
        "id": "b1-j4",
        "viPrompt": "Tôi luôn cố gắng học hỏi công nghệ mới để cải thiện hiệu suất làm việc.",
        "referenceEn": "I always try to learn new technologies to improve my work efficiency.",
        "cefrLevel": "B1"
      },
      {
        "id": "b1-j5",
        "viPrompt": "Bạn mong muốn mức lương bao nhiêu cho vị trí toàn thời gian này?",
        "referenceEn": "What salary range are you expecting for this full-time role?",
        "cefrLevel": "B1"
      },
      {
        "id": "b1-j6",
        "viPrompt": "Tôi có thể bắt đầu làm việc ngay sau hai tuần thông báo nghỉ việc.",
        "referenceEn": "I can start working after giving two weeks' notice at my current job.",
        "cefrLevel": "B1"
      },
      {
        "id": "b1-j7",
        "viPrompt": "Môi trường làm việc cởi mở ở đây là điều khiến tôi ấn tượng nhất.",
        "referenceEn": "The open work environment here is what impressed me the most.",
        "cefrLevel": "B1"
      },
      {
        "id": "b1-j8",
        "viPrompt": "Cảm ơn anh chị đã dành thời gian phỏng vấn tôi ngày hôm nay.",
        "referenceEn": "Thank you for taking the time to interview me today.",
        "cefrLevel": "B1"
      },
      {
        "id": "b1-x1",
        "viPrompt": "Tôi đã chuyển sang bộ phận thiết kế sản phẩm từ đầu năm nay.",
        "referenceEn": "I moved to the product design department at the beginning of this year.",
        "cefrLevel": "B1"
      },
      {
        "id": "b1-x2",
        "viPrompt": "Nếu chúng ta không đặt hàng sớm, kho có thể hết linh kiện vào tuần tới.",
        "referenceEn": "If we do not place the order early, the warehouse may run out of parts next week.",
        "cefrLevel": "B1"
      },
      {
        "id": "b1-x3",
        "viPrompt": "Bạn có thể giải thích rõ hơn về lý do thay đổi lịch trình không?",
        "referenceEn": "Could you explain more clearly why the schedule was changed?",
        "cefrLevel": "B1"
      },
      {
        "id": "b1-x4",
        "viPrompt": "Nhờ sự hỗ trợ của cả nhóm, dự án đã hoàn thành trước thời hạn.",
        "referenceEn": "Thanks to the whole team's support, the project was completed ahead of schedule.",
        "cefrLevel": "B1"
      },
      {
        "id": "b1-x5",
        "viPrompt": "Tôi nghĩ chúng ta nên khảo sát ý kiến người dùng trước khi ra mắt tính năng mới.",
        "referenceEn": "I think we should survey user feedback before launching the new feature.",
        "cefrLevel": "B1"
      },
      {
        "id": "b1-x6",
        "viPrompt": "Khách hàng phản hồi rằng giao diện mới dễ sử dụng hơn nhiều.",
        "referenceEn": "Customers reported that the new interface is much easier to use.",
        "cefrLevel": "B1"
      },
      {
        "id": "b1-x7",
        "viPrompt": "Tôi vẫn chưa nhận được xác nhận đặt phòng từ khách sạn.",
        "referenceEn": "I still have not received the booking confirmation from the hotel.",
        "cefrLevel": "B1"
      },
      {
        "id": "b1-x8",
        "viPrompt": "Khi làm việc nhóm, việc lắng nghe ý kiến khác biệt rất quan trọng.",
        "referenceEn": "When working in a team, listening to different opinions is very important.",
        "cefrLevel": "B1"
      },
      {
        "id": "b1-x9",
        "viPrompt": "Chi phí vận chuyển đã tăng nhẹ trong quý vừa qua.",
        "referenceEn": "Shipping costs increased slightly during the past quarter.",
        "cefrLevel": "B1"
      },
      {
        "id": "b1-x10",
        "viPrompt": "Nếu tôi có thêm thời gian, tôi sẽ kiểm tra lại toàn bộ số liệu.",
        "referenceEn": "If I had more time, I would double-check all the figures.",
        "cefrLevel": "B1"
      },
      {
        "id": "b1-x11",
        "viPrompt": "Chúng tôi đang tìm kiếm một nhà cung cấp có thể giao hàng đúng hẹn.",
        "referenceEn": "We are looking for a supplier who can deliver on time.",
        "cefrLevel": "B1"
      },
      {
        "id": "b1-x12",
        "viPrompt": "Bản hợp đồng này cần được phòng pháp chế xem xét trước khi ký.",
        "referenceEn": "This contract needs to be reviewed by the legal department before signing.",
        "cefrLevel": "B1"
      },
      {
        "id": "b1-x13",
        "viPrompt": "Tôi khuyên bạn nên sao lưu dữ liệu quan trọng lên đám mây mỗi tuần.",
        "referenceEn": "I recommend backing up important data to the cloud every week.",
        "cefrLevel": "B1"
      },
      {
        "id": "b1-x14",
        "viPrompt": "Mặc dù gặp một số sự cố kỹ thuật, buổi hội thảo vẫn diễn ra suôn sẻ.",
        "referenceEn": "Although there were some technical issues, the workshop still went smoothly.",
        "cefrLevel": "B1"
      },
      {
        "id": "b1-x15",
        "viPrompt": "Bạn đã chuẩn bị xong tài liệu cho buổi đào tạo ngày mai chưa?",
        "referenceEn": "Have you finished preparing the materials for tomorrow's training session?",
        "cefrLevel": "B1"
      },
      {
        "id": "b1-x16",
        "viPrompt": "Tôi thích làm việc ở môi trường cho phép nhân viên chủ động giờ giấc.",
        "referenceEn": "I enjoy working in an environment that allows employees flexible hours.",
        "cefrLevel": "B1"
      },
      {
        "id": "b1-x17",
        "viPrompt": "Đừng ngần ngại liên hệ với tôi nếu bạn cần thêm thông tin.",
        "referenceEn": "Do not hesitate to contact me if you need further information.",
        "cefrLevel": "B1"
      },
      {
        "id": "b1-x18",
        "viPrompt": "Việc đặt mục tiêu nhỏ mỗi ngày giúp tôi duy trì động lực học tập.",
        "referenceEn": "Setting small daily goals helps me stay motivated to learn.",
        "cefrLevel": "B1"
      },
      {
        "id": "b1-x19",
        "viPrompt": "Hội nghị năm nay thu hút hơn hai trăm khách mời từ khắp cả nước.",
        "referenceEn": "This year's conference attracted over two hundred guests from across the country.",
        "cefrLevel": "B1"
      },
      {
        "id": "b1-x20",
        "viPrompt": "Tôi vừa cập nhật lại lịch họp trên hệ thống để tránh trùng giờ.",
        "referenceEn": "I just updated the meeting schedule on the system to avoid time conflicts.",
        "cefrLevel": "B1"
      },
      {
        "id": "b1-x21",
        "viPrompt": "Nếu trời tiếp tục mưa lớn, sự kiện ngoài trời sẽ được chuyển vào hội trường.",
        "referenceEn": "If it keeps raining heavily, the outdoor event will be moved into the hall.",
        "cefrLevel": "B1"
      },
      {
        "id": "b1-x22",
        "viPrompt": "Kỹ năng giao tiếp rõ ràng giúp giảm đáng kể hiểu lầm nơi công sở.",
        "referenceEn": "Clear communication skills significantly reduce misunderstandings at work.",
        "cefrLevel": "B1"
      },
      {
        "id": "b1-x23",
        "viPrompt": "Tôi dự định lấy chứng chỉ tiếng Anh quốc tế vào cuối mùa thu.",
        "referenceEn": "I plan to earn an international English certificate by late autumn.",
        "cefrLevel": "B1"
      },
      {
        "id": "b1-x24",
        "viPrompt": "Hệ thống thanh toán sẽ tạm ngừng hoạt động ba mươi phút để bảo trì.",
        "referenceEn": "The payment system will be temporarily unavailable for thirty minutes for maintenance.",
        "cefrLevel": "B1"
      },
      {
        "id": "b1-x25",
        "viPrompt": "Nhân viên mới sẽ được hướng dẫn quy trình làm việc trong tuần đầu tiên.",
        "referenceEn": "New employees will be guided through the workflow during their first week.",
        "cefrLevel": "B1"
      },
      {
        "id": "b1-x26",
        "viPrompt": "Chúng tôi đánh giá cao sự kiên nhẫn của quý khách trong lúc chờ đợi.",
        "referenceEn": "We appreciate your patience while waiting.",
        "cefrLevel": "B1"
      },
      {
        "id": "b1-x27",
        "viPrompt": "Tôi đã học được nhiều kinh nghiệm thực tế từ dự án vừa rồi.",
        "referenceEn": "I learned a lot of practical experience from the recent project.",
        "cefrLevel": "B1"
      },
      {
        "id": "b1-x28",
        "viPrompt": "Hãy đảm bảo rằng mọi thiết bị đã được tắt trước khi rời văn phòng.",
        "referenceEn": "Please make sure all equipment is turned off before leaving the office.",
        "cefrLevel": "B1"
      },
      {
        "id": "b1-x29",
        "viPrompt": "Việc đọc tin tức kinh doanh mỗi sáng giúp tôi nắm bắt xu hướng thị trường.",
        "referenceEn": "Reading business news every morning helps me keep up with market trends.",
        "cefrLevel": "B1"
      },
      {
        "id": "b1-x30",
        "viPrompt": "Chúng ta cần tìm giải pháp tiết kiệm thời gian hơn cho quy trình đóng gói.",
        "referenceEn": "We need to find a more time-saving solution for the packing process.",
        "cefrLevel": "B1"
      },
      {
        "id": "b1-x31",
        "viPrompt": "Anh ấy đề nghị hoãn chuyến công tác sang tuần sau để hoàn tất hồ sơ.",
        "referenceEn": "He suggested postponing the business trip until next week to finish the paperwork.",
        "cefrLevel": "B1"
      },
      {
        "id": "b1-x32",
        "viPrompt": "Tôi rất vui khi thấy kết quả kiểm tra tháng này tiến bộ rõ rệt.",
        "referenceEn": "I am very glad to see clear progress in this month's test results.",
        "cefrLevel": "B1"
      },
      {
        "id": "b1-x33",
        "viPrompt": "Khóa học trực tuyến này phù hợp cho những người đi làm bận rộn.",
        "referenceEn": "This online course is suitable for busy working professionals.",
        "cefrLevel": "B1"
      },
      {
        "id": "b1-x34",
        "viPrompt": "Bạn có biết ai phụ trách đặt vé máy bay cho đoàn không?",
        "referenceEn": "Do you know who is in charge of booking flights for the group?",
        "cefrLevel": "B1"
      },
      {
        "id": "b1-x35",
        "viPrompt": "Tôi sẽ kiểm tra lại kho hàng và báo lại cho bạn trước trưa nay.",
        "referenceEn": "I will check the warehouse inventory and get back to you before noon.",
        "cefrLevel": "B1"
      },
      {
        "id": "b1-x36",
        "viPrompt": "Sau khi tốt nghiệp, cô ấy muốn làm việc trong ngành thương mại điện tử.",
        "referenceEn": "After graduating, she wants to work in the e-commerce industry.",
        "cefrLevel": "B1"
      }
    ]
  },
  {
    "id": "tech-life",
    "titleVi": "Công nghệ & Đời sống",
    "titleEn": "Technology & Modern Life",
    "cefrLevel": "B2",
    "items": [
      {
        "id": "tl-1",
        "viPrompt": "Trí tuệ nhân tạo đang âm thầm thay đổi cách chúng ta làm việc và học tập mỗi ngày.",
        "referenceEn": "Artificial intelligence is quietly reshaping how we work and learn every day.",
        "cefrLevel": "B2"
      },
      {
        "id": "tl-2",
        "viPrompt": "Thay vì học thuộc lòng máy móc, chúng ta nên học từ vựng qua ngữ cảnh thực tế.",
        "referenceEn": "Instead of rote memorization, we should learn vocabulary through real-life context.",
        "cefrLevel": "B2"
      },
      {
        "id": "tl-3",
        "viPrompt": "Việc duy trì thói quen học đều đặn mỗi ngày quan trọng hơn học dồn vào cuối tuần.",
        "referenceEn": "Maintaining a consistent daily study habit is more important than cramming on weekends.",
        "cefrLevel": "B2"
      },
      {
        "id": "tl-4",
        "viPrompt": "Nhiều người trẻ hiện nay thích làm việc từ xa để cân bằng giữa công việc và cuộc sống.",
        "referenceEn": "Many young people today prefer remote work to achieve a better work-life balance.",
        "cefrLevel": "B2"
      },
      {
        "id": "tl-5",
        "viPrompt": "Mặc dù công nghệ mang lại nhiều tiện lợi, chúng ta vẫn cần bảo vệ thông tin cá nhân.",
        "referenceEn": "Although technology brings many conveniences, we still need to protect our personal data.",
        "cefrLevel": "B2"
      },
      {
        "id": "tl-6",
        "viPrompt": "Nghe đi nghe lại một đoạn hội thoại ngắn giúp tai bạn quen dần với tốc độ nói tự nhiên.",
        "referenceEn": "Listening repeatedly to a short dialogue helps your ears get used to natural speaking speed.",
        "cefrLevel": "B1"
      },
      {
        "id": "tl-7",
        "viPrompt": "Đừng ngại mắc lỗi khi nói tiếng Anh, vì mỗi lỗi sai là một cơ hội để tiến bộ.",
        "referenceEn": "Don't be afraid of making mistakes when speaking English, because every mistake is an opportunity to improve.",
        "cefrLevel": "B1"
      },
      {
        "id": "tl-8",
        "viPrompt": "Sau khi đọc phản hồi, bạn có thể thử viết lại câu theo một cách tự nhiên hơn.",
        "referenceEn": "After reading the feedback, you can try rewriting the sentence in a more natural way.",
        "cefrLevel": "B1"
      },
      {
        "id": "b2-t1",
        "viPrompt": "Trí tuệ nhân tạo đang thay đổi cách chúng ta làm việc nhanh hơn bao giờ hết.",
        "referenceEn": "Artificial intelligence is transforming the way we work faster than ever before.",
        "cefrLevel": "B2"
      },
      {
        "id": "b2-t2",
        "viPrompt": "Mặc dù làm việc từ xa giúp tiết kiệm thời gian đi lại, nó cũng dễ gây cảm giác cô lập.",
        "referenceEn": "Although remote work saves commuting time, it can also easily lead to feelings of isolation.",
        "cefrLevel": "B2"
      },
      {
        "id": "b2-t3",
        "viPrompt": "Người dùng cần được bảo vệ quyền riêng tư khi dữ liệu cá nhân được thu thập trực tuyến.",
        "referenceEn": "Users need their privacy protected when personal data is collected online.",
        "cefrLevel": "B2"
      },
      {
        "id": "b2-t4",
        "viPrompt": "Nếu không có sự đầu tư vào hạ tầng số, các doanh nghiệp nhỏ sẽ khó cạnh tranh.",
        "referenceEn": "Without investment in digital infrastructure, small businesses will struggle to compete.",
        "cefrLevel": "B2"
      },
      {
        "id": "b2-t5",
        "viPrompt": "Ứng dụng này được thiết kế để giúp người học duy trì thói quen luyện tập mỗi ngày.",
        "referenceEn": "This application is designed to help learners maintain a daily practice habit.",
        "cefrLevel": "B2"
      },
      {
        "id": "b2-t6",
        "viPrompt": "Thay vì thay thế hoàn toàn con người, tự động hóa nên đóng vai trò hỗ trợ ra quyết định.",
        "referenceEn": "Rather than replacing humans entirely, automation should serve to support decision-making.",
        "cefrLevel": "B2"
      },
      {
        "id": "b2-t7",
        "viPrompt": "Chất lượng thông tin trên mạng xã hội đòi hỏi người đọc phải biết kiểm chứng nguồn tin.",
        "referenceEn": "The quality of information on social media requires readers to verify sources carefully.",
        "cefrLevel": "B2"
      },
      {
        "id": "b2-t8",
        "viPrompt": "Cân bằng giữa thời gian dùng màn hình và hoạt động ngoài trời ngày càng trở nên thiết yếu.",
        "referenceEn": "Balancing screen time with outdoor activities is becoming increasingly essential.",
        "cefrLevel": "B2"
      },
      {
        "id": "b2-e1",
        "viPrompt": "Việc chuyển sang năng lượng tái tạo là bước đi tất yếu để giảm phát thải carbon.",
        "referenceEn": "Transitioning to renewable energy is an inevitable step toward reducing carbon emissions.",
        "cefrLevel": "B2"
      },
      {
        "id": "b2-e2",
        "viPrompt": "Nhiều công ty đang thay thế bao bì nhựa bằng vật liệu có thể tái chế hoàn toàn.",
        "referenceEn": "Many companies are replacing plastic packaging with fully recyclable materials.",
        "cefrLevel": "B2"
      },
      {
        "id": "b2-e3",
        "viPrompt": "Giao thông công cộng thuận tiện hơn sẽ khuyến khích người dân hạn chế dùng xe cá nhân.",
        "referenceEn": "More convenient public transit will encourage residents to cut back on private vehicles.",
        "cefrLevel": "B2"
      },
      {
        "id": "b2-e4",
        "viPrompt": "Biến đổi khí hậu không chỉ ảnh hưởng đến nông nghiệp mà còn tác động mạnh tới chuỗi cung ứng.",
        "referenceEn": "Climate change not only affects agriculture but also heavily impacts supply chains.",
        "cefrLevel": "B2"
      },
      {
        "id": "b2-e5",
        "viPrompt": "Người tiêu dùng ngày nay sẵn sàng trả giá cao hơn cho các sản phẩm thân thiện với môi trường.",
        "referenceEn": "Consumers today are willing to pay more for environmentally friendly products.",
        "cefrLevel": "B2"
      },
      {
        "id": "b2-e6",
        "viPrompt": "Chính phủ cần ban hành các quy định nghiêm ngặt hơn đối với việc xử lý rác thải công nghiệp.",
        "referenceEn": "The government needs to enforce stricter regulations on industrial waste treatment.",
        "cefrLevel": "B2"
      },
      {
        "id": "b2-e7",
        "viPrompt": "Nâng cao nhận thức cộng đồng đóng vai trò then chốt trong mọi chiến dịch bảo vệ môi trường.",
        "referenceEn": "Raising public awareness plays a pivotal role in every environmental protection campaign.",
        "cefrLevel": "B2"
      },
      {
        "id": "b2-e8",
        "viPrompt": "Tiết kiệm điện và nước tại văn phòng giúp doanh nghiệp vừa giảm chi phí vừa bảo vệ hành tinh.",
        "referenceEn": "Saving electricity and water at the office helps businesses cut costs while protecting the planet.",
        "cefrLevel": "B2"
      },
      {
        "id": "b2-x1",
        "viPrompt": "Việc áp dụng quy trình kiểm thử tự động đã giúp giảm một nửa số lỗi phát sinh sau khi phát hành.",
        "referenceEn": "Adopting automated testing processes has cut post-release bugs in half.",
        "cefrLevel": "B2"
      },
      {
        "id": "b2-x2",
        "viPrompt": "Dù ngân sách bị cắt giảm, nhóm vẫn xoay xở để giữ nguyên chất lượng dịch vụ.",
        "referenceEn": "Even though the budget was cut, the team still managed to maintain service quality.",
        "cefrLevel": "B2"
      },
      {
        "id": "b2-x3",
        "viPrompt": "Người tiêu dùng ngày càng quan tâm đến nguồn gốc và quy trình sản xuất của thực phẩm.",
        "referenceEn": "Consumers are increasingly concerned about the origin and production process of food.",
        "cefrLevel": "B2"
      },
      {
        "id": "b2-x4",
        "viPrompt": "Sự chậm trễ trong khâu phê duyệt đã khiến chiến dịch quảng cáo bị lùi lại hai tuần.",
        "referenceEn": "Delays in the approval stage pushed the advertising campaign back by two weeks.",
        "cefrLevel": "B2"
      },
      {
        "id": "b2-x5",
        "viPrompt": "Bất kỳ thay đổi nào về điều khoản hợp đồng đều phải được hai bên xác nhận bằng văn bản.",
        "referenceEn": "Any changes to the contract terms must be confirmed in writing by both parties.",
        "cefrLevel": "B2"
      },
      {
        "id": "b2-x6",
        "viPrompt": "Nhờ phân tích dữ liệu hành vi khách hàng, công ty đã tối ưu được tỷ lệ giữ chân người dùng.",
        "referenceEn": "By analyzing customer behavior data, the company optimized its user retention rate.",
        "cefrLevel": "B2"
      },
      {
        "id": "b2-x7",
        "viPrompt": "Không phải lúc nào công nghệ mới nhất cũng là lựa chọn phù hợp nhất cho doanh nghiệp nhỏ.",
        "referenceEn": "The latest technology is not always the most suitable option for a small business.",
        "cefrLevel": "B2"
      },
      {
        "id": "b2-x8",
        "viPrompt": "Sự thiếu hụt nhân lực có tay nghề cao đang tạo ra thách thức lớn cho ngành sản xuất.",
        "referenceEn": "A shortage of skilled labor is creating a major challenge for the manufacturing sector.",
        "cefrLevel": "B2"
      },
      {
        "id": "b2-x9",
        "viPrompt": "Nếu được triển khai đúng cách, chương trình đào tạo nội bộ sẽ nâng cao năng suất đáng kể.",
        "referenceEn": "If implemented properly, the internal training program will significantly boost productivity.",
        "cefrLevel": "B2"
      },
      {
        "id": "b2-x10",
        "viPrompt": "Cô ấy được đánh giá cao nhờ khả năng giữ bình tĩnh khi xử lý khủng hoảng truyền thông.",
        "referenceEn": "She is highly regarded for her ability to stay calm when handling media crises.",
        "cefrLevel": "B2"
      },
      {
        "id": "b2-x11",
        "viPrompt": "Thị trường bất động sản đang có dấu hiệu phục hồi sau giai đoạn trầm lắng kéo dài.",
        "referenceEn": "The real estate market is showing signs of recovery after a prolonged slowdown.",
        "cefrLevel": "B2"
      },
      {
        "id": "b2-x12",
        "viPrompt": "Việc tiêu chuẩn hóa tài liệu hướng dẫn giúp nhân viên mới hòa nhập nhanh hơn rất nhiều.",
        "referenceEn": "Standardizing documentation helps new hires onboard much more quickly.",
        "cefrLevel": "B2"
      },
      {
        "id": "b2-x13",
        "viPrompt": "Nhiều chuyên gia cảnh báo rằng làm việc quá sức kéo dài sẽ làm suy giảm khả năng sáng tạo.",
        "referenceEn": "Many experts warn that prolonged overwork diminishes creativity.",
        "cefrLevel": "B2"
      },
      {
        "id": "b2-x14",
        "viPrompt": "Để thu hút nhân tài trẻ, doanh nghiệp cần xây dựng văn hóa phản hồi minh bạch.",
        "referenceEn": "To attract young talent, companies need to build a culture of transparent feedback.",
        "cefrLevel": "B2"
      },
      {
        "id": "b2-x15",
        "viPrompt": "Dựa trên phản hồi từ đợt thử nghiệm, chúng tôi đã đơn giản hóa màn hình thanh toán.",
        "referenceEn": "Based on feedback from the pilot test, we simplified the checkout screen.",
        "cefrLevel": "B2"
      },
      {
        "id": "b2-x16",
        "viPrompt": "Một kế hoạch dự phòng rõ ràng sẽ giảm thiểu rủi ro khi chuỗi cung ứng bị gián đoạn.",
        "referenceEn": "A clear contingency plan minimizes risk when supply chains are disrupted.",
        "cefrLevel": "B2"
      },
      {
        "id": "b2-x17",
        "viPrompt": "Tính linh hoạt trong chính sách đổi trả là yếu tố giúp tăng niềm tin khi mua sắm trực tuyến.",
        "referenceEn": "Flexibility in return policies is a key factor in building trust for online shopping.",
        "cefrLevel": "B2"
      },
      {
        "id": "b2-x18",
        "viPrompt": "Thay vì mở rộng ồ ạt, thương hiệu này chọn tập trung nâng cao trải nghiệm tại các cửa hàng hiện có.",
        "referenceEn": "Instead of expanding rapidly, the brand chose to focus on improving experiences at existing stores.",
        "cefrLevel": "B2"
      },
      {
        "id": "b2-x19",
        "viPrompt": "Càng nhiều dữ liệu được lưu trữ trên đám mây, yêu cầu về bảo mật mạng càng trở nên khắt khe.",
        "referenceEn": "The more data is stored in the cloud, the stricter cybersecurity requirements become.",
        "cefrLevel": "B2"
      },
      {
        "id": "b2-x20",
        "viPrompt": "Cuộc khảo sát cho thấy phần lớn nhân viên ưu tiên phúc lợi sức khỏe hơn tiền thưởng ngắn hạn.",
        "referenceEn": "The survey showed that most employees prioritize health benefits over short-term bonuses.",
        "cefrLevel": "B2"
      },
      {
        "id": "b2-x21",
        "viPrompt": "Việc đầu tư vào năng lượng mặt trời giúp nhà máy tiết kiệm hàng tỷ đồng tiền điện mỗi năm.",
        "referenceEn": "Investing in solar energy helps the factory save billions of dong in electricity costs each year.",
        "cefrLevel": "B2"
      },
      {
        "id": "b2-x22",
        "viPrompt": "Khả năng truyền đạt ý tưởng kỹ thuật bằng ngôn ngữ đơn giản là một lợi thế rất lớn.",
        "referenceEn": "The ability to explain technical ideas in plain language is a huge advantage.",
        "cefrLevel": "B2"
      },
      {
        "id": "b2-x23",
        "viPrompt": "Nếu không có cơ chế giám sát hiệu quả, quy định mới khó có thể phát huy tác dụng.",
        "referenceEn": "Without an effective monitoring mechanism, the new regulation is unlikely to take effect.",
        "cefrLevel": "B2"
      },
      {
        "id": "b2-x24",
        "viPrompt": "Sự kết hợp giữa học trực tuyến và thực hành trực tiếp mang lại kết quả vượt trội.",
        "referenceEn": "Combining online learning with hands-on practice yields superior results.",
        "cefrLevel": "B2"
      },
      {
        "id": "b2-x25",
        "viPrompt": "Họ đã đàm phán suốt ba ngày trước khi đạt được thỏa thuận phân phối độc quyền.",
        "referenceEn": "They negotiated for three days before reaching an exclusive distribution agreement.",
        "cefrLevel": "B2"
      },
      {
        "id": "b2-x26",
        "viPrompt": "Áp lực cạnh tranh buộc các nhà bán lẻ truyền thống phải đổi mới mô hình kinh doanh.",
        "referenceEn": "Competitive pressure is forcing traditional retailers to innovate their business models.",
        "cefrLevel": "B2"
      },
      {
        "id": "b2-x27",
        "viPrompt": "Bản cập nhật phần mềm lần này tập trung vào cải thiện tốc độ và độ ổn định.",
        "referenceEn": "This software update focuses on improving speed and stability.",
        "cefrLevel": "B2"
      },
      {
        "id": "b2-x28",
        "viPrompt": "Không ít dự án thất bại chỉ vì thiếu sự thống nhất mục tiêu ngay từ giai đoạn đầu.",
        "referenceEn": "Quite a few projects fail simply due to a lack of aligned goals from the start.",
        "cefrLevel": "B2"
      },
      {
        "id": "b2-x29",
        "viPrompt": "Việc khuyến khích nhân viên đóng góp ý kiến giúp phát hiện sớm nhiều lỗ hổng vận hành.",
        "referenceEn": "Encouraging employees to share feedback helps identify operational gaps early.",
        "cefrLevel": "B2"
      },
      {
        "id": "b2-x30",
        "viPrompt": "Tỷ lệ hài lòng của khách hàng đã đạt mức cao nhất trong vòng năm năm trở lại đây.",
        "referenceEn": "The customer satisfaction rate has reached its highest level in the past five years.",
        "cefrLevel": "B2"
      },
      {
        "id": "b2-x31",
        "viPrompt": "Chúng tôi cam kết sử dụng nguyên liệu có nguồn gốc rõ ràng và thân thiện với môi trường.",
        "referenceEn": "We are committed to using traceable and environmentally friendly ingredients.",
        "cefrLevel": "B2"
      },
      {
        "id": "b2-x32",
        "viPrompt": "Khi đối mặt với biến động kinh tế, việc quản trị dòng tiền chặt chẽ trở nên tối quan trọng.",
        "referenceEn": "When facing economic volatility, strict cash flow management becomes paramount.",
        "cefrLevel": "B2"
      },
      {
        "id": "b2-x33",
        "viPrompt": "Những kỹ năng mềm như đàm phán và quản lý thời gian ngày càng được nhà tuyển dụng coi trọng.",
        "referenceEn": "Soft skills such as negotiation and time management are increasingly valued by employers.",
        "cefrLevel": "B2"
      },
      {
        "id": "b2-x34",
        "viPrompt": "Bài nghiên cứu này cung cấp bằng chứng thuyết phục về lợi ích của việc ngủ đủ giấc.",
        "referenceEn": "This research paper provides compelling evidence on the benefits of getting enough sleep.",
        "cefrLevel": "B2"
      },
      {
        "id": "b2-x35",
        "viPrompt": "Sự phối hợp nhịp nhàng giữa các phòng ban là chìa khóa dẫn đến thành công của chiến dịch.",
        "referenceEn": "Smooth coordination among departments is the key to the campaign's success.",
        "cefrLevel": "B2"
      },
      {
        "id": "b2-x36",
        "viPrompt": "Mục tiêu dài hạn của chúng tôi là xây dựng một nền tảng học tập tiếp cận được cho mọi người.",
        "referenceEn": "Our long-term goal is to build a learning platform accessible to everyone.",
        "cefrLevel": "B2"
      }
    ]
  },
  {
    "id": "academic-debate",
    "titleVi": "Lập luận & Thảo luận",
    "titleEn": "Argument & Discussion",
    "cefrLevel": "C1",
    "items": [
      {
        "id": "c1-1",
        "viPrompt": "Mặc dù chính sách mới mang lại lợi ích kinh tế trước mắt, tác động dài hạn đến môi trường vẫn cần được xem xét kỹ lưỡng.",
        "referenceEn": "Although the new policy brings immediate economic benefits, its long-term environmental impact still warrants careful consideration.",
        "cefrLevel": "C1"
      },
      {
        "id": "c1-2",
        "viPrompt": "Thay vì đổ lỗi cho hoàn cảnh, các nhà lãnh đạo nên chủ động đề xuất giải pháp khả thi.",
        "referenceEn": "Rather than blaming external circumstances, leaders should proactively propose viable solutions.",
        "cefrLevel": "C1"
      },
      {
        "id": "c1-3",
        "viPrompt": "Sự chênh lệch về cơ hội tiếp cận giáo dục chất lượng cao đang ngày càng thu hẹp nhờ các nền tảng trực tuyến.",
        "referenceEn": "The disparity in access to quality education is steadily narrowing thanks to online platforms.",
        "cefrLevel": "C1"
      },
      {
        "id": "c1-4",
        "viPrompt": "Để đạt được sự đồng thuận, hai bên buộc phải nhượng bộ ở một số điều khoản then chốt.",
        "referenceEn": "To reach a consensus, both sides had to compromise on several key provisions.",
        "cefrLevel": "C1"
      },
      {
        "id": "c1-5",
        "viPrompt": "Số liệu khảo sát cho thấy phần lớn người tiêu dùng sẵn sàng trả thêm tiền cho sản phẩm bền vững.",
        "referenceEn": "Survey data indicates that the majority of consumers are willing to pay a premium for sustainable products.",
        "cefrLevel": "C1"
      },
      {
        "id": "c1-6",
        "viPrompt": "Việc thiếu minh bạch trong quy trình ra quyết định có thể làm suy giảm niềm tin của cộng đồng.",
        "referenceEn": "A lack of transparency in the decision-making process can erode public trust.",
        "cefrLevel": "C1"
      },
      {
        "id": "c1-l1",
        "viPrompt": "Một nhà lãnh đạo giỏi không chỉ giao việc mà còn trao quyền để nhân viên tự chủ quyết định.",
        "referenceEn": "A strong leader does not merely delegate tasks but also empowers employees to make autonomous decisions.",
        "cefrLevel": "C1"
      },
      {
        "id": "c1-l2",
        "viPrompt": "Chỉ khi lắng nghe phản hồi thẳng thắn từ khách hàng, chúng ta mới nhận ra điểm mù của sản phẩm.",
        "referenceEn": "Only by listening to candid customer feedback can we identify our product's blind spots.",
        "cefrLevel": "C1"
      },
      {
        "id": "c1-l3",
        "viPrompt": "Chiến lược mở rộng sang thị trường Đông Nam Á đòi hỏi sự am hiểu sâu sắc về văn hóa bản địa.",
        "referenceEn": "Expanding into Southeast Asian markets requires a nuanced understanding of local cultures.",
        "cefrLevel": "C1"
      },
      {
        "id": "c1-l4",
        "viPrompt": "Dù dự báo doanh thu quý tới rất khả quan, ban giám đốc vẫn giữ thái độ thận trọng với chi tiêu.",
        "referenceEn": "Promising as next quarter's revenue forecast may be, the board remains cautious about spending.",
        "cefrLevel": "C1"
      },
      {
        "id": "c1-l5",
        "viPrompt": "Việc thiếu giao tiếp minh bạch giữa các phòng ban thường dẫn đến chồng chéo nguồn lực.",
        "referenceEn": "A lack of transparent communication across departments often results in duplicated resources.",
        "cefrLevel": "C1"
      },
      {
        "id": "c1-l6",
        "viPrompt": "Chúng tôi ưu tiên tăng trưởng bền vững thay vì chạy theo doanh số ngắn hạn bằng mọi giá.",
        "referenceEn": "We prioritize sustainable growth over chasing short-term sales figures at all costs.",
        "cefrLevel": "C1"
      },
      {
        "id": "c1-l7",
        "viPrompt": "Nếu không có lộ trình đào tạo lại nhân sự, quá trình chuyển đổi số sẽ vấp phải nhiều lực cản.",
        "referenceEn": "Without a clear reskilling roadmap, digital transformation will inevitably face strong resistance.",
        "cefrLevel": "C1"
      },
      {
        "id": "c1-l8",
        "viPrompt": "Khả năng thích ứng nhanh trước thay đổi chính là lợi thế cạnh tranh lớn nhất của công ty khởi nghiệp.",
        "referenceEn": "Rapid adaptability in the face of change is a startup's greatest competitive advantage.",
        "cefrLevel": "C1"
      },
      {
        "id": "c1-d1",
        "viPrompt": "Số liệu thống kê ban đầu tuy ấn tượng nhưng chưa phản ánh đầy đủ bức tranh dài hạn.",
        "referenceEn": "While the initial statistics look impressive, they fail to capture the full long-term picture.",
        "cefrLevel": "C1"
      },
      {
        "id": "c1-d2",
        "viPrompt": "Cần phân biệt rõ ràng giữa nguyên nhân gốc rễ và những triệu chứng bề mặt của vấn đề.",
        "referenceEn": "A clear distinction must be drawn between root causes and surface-level symptoms of the issue.",
        "cefrLevel": "C1"
      },
      {
        "id": "c1-d3",
        "viPrompt": "Quan điểm này nghe có vẻ hợp lý về mặt lý thuyết nhưng lại thiếu tính khả thi khi triển khai thực tế.",
        "referenceEn": "This argument sounds plausible in theory, yet it lacks feasibility in real-world implementation.",
        "cefrLevel": "C1"
      },
      {
        "id": "c1-d4",
        "viPrompt": "Càng phụ thuộc nhiều vào một nhà cung cấp duy nhất, chuỗi vận hành càng dễ bị tổn thương.",
        "referenceEn": "The more reliant an operation is on a single supplier, the more vulnerable it becomes to disruption.",
        "cefrLevel": "C1"
      },
      {
        "id": "c1-d5",
        "viPrompt": "Không thể đánh giá hiệu quả chính sách nếu thiếu các chỉ số đo lường khách quan.",
        "referenceEn": "Policy effectiveness cannot be evaluated accurately in the absence of objective metrics.",
        "cefrLevel": "C1"
      },
      {
        "id": "c1-d6",
        "viPrompt": "Báo cáo đã chỉ ra mối tương quan chặt chẽ giữa chất lượng giấc ngủ và khả năng tập trung.",
        "referenceEn": "The report highlighted a strong correlation between sleep quality and cognitive focus.",
        "cefrLevel": "C1"
      },
      {
        "id": "c1-d7",
        "viPrompt": "Thay vì bác bỏ hoàn toàn ý kiến trái chiều, chúng ta nên xem xét các rủi ro mà họ nêu ra.",
        "referenceEn": "Instead of dismissing dissenting views outright, we should carefully examine the risks they raise.",
        "cefrLevel": "C1"
      },
      {
        "id": "c1-d8",
        "viPrompt": "Việc trì hoãn quyết định quan trọng chỉ khiến chi phí khắc phục về sau tăng gấp bội.",
        "referenceEn": "Delaying critical decisions only compounds the eventual cost of remediation.",
        "cefrLevel": "C1"
      },
      {
        "id": "c1-x1",
        "viPrompt": "Không chỉ tối ưu hóa chi phí vận hành, hệ thống mới còn giảm thiểu đáng kể sai sót do nhập liệu thủ công.",
        "referenceEn": "Not only does the new system optimize operational costs, but it also significantly reduces manual data-entry errors.",
        "cefrLevel": "C1"
      },
      {
        "id": "c1-x2",
        "viPrompt": "Chính sự thiếu nhất quán trong thông điệp truyền thông đã làm xói mòn niềm tin của cổ đông.",
        "referenceEn": "It was precisely the inconsistency in corporate messaging that eroded shareholder confidence.",
        "cefrLevel": "C1"
      },
      {
        "id": "c1-x3",
        "viPrompt": "Dù các chỉ số tăng trưởng ngắn hạn rất ấn tượng, bài toán giữ chân người dùng mới là thước đo thực chất.",
        "referenceEn": "Impressive as short-term growth metrics may be, user retention remains the true benchmark.",
        "cefrLevel": "C1"
      },
      {
        "id": "c1-x4",
        "viPrompt": "Nếu không giải quyết triệt để nút thắt ở khâu kiểm duyệt, toàn bộ quy trình sẽ tiếp tục bị đình trệ.",
        "referenceEn": "Unless the bottleneck in the review stage is resolved, the entire workflow will remain stalled.",
        "cefrLevel": "C1"
      },
      {
        "id": "c1-x5",
        "viPrompt": "Báo cáo kiểm toán độc lập đã phơi bày hàng loạt lỗ hổng trong cơ chế quản trị rủi ro.",
        "referenceEn": "The independent audit report exposed a series of vulnerabilities in the risk-governance framework.",
        "cefrLevel": "C1"
      },
      {
        "id": "c1-x6",
        "viPrompt": "Việc áp đặt các tiêu chuẩn cứng nhắc lên mọi thị trường địa phương hiếm khi mang lại hiệu quả lâu dài.",
        "referenceEn": "Imposing rigid standards across every local market rarely yields lasting results.",
        "cefrLevel": "C1"
      },
      {
        "id": "c1-x7",
        "viPrompt": "Chưa bao giờ nhu cầu về nguồn nhân lực am hiểu cả công nghệ lẫn quản trị lại cấp thiết như hiện nay.",
        "referenceEn": "Never before has the demand for talent fluent in both technology and management been so urgent.",
        "cefrLevel": "C1"
      },
      {
        "id": "c1-x8",
        "viPrompt": "Bằng cách tái cấu trúc danh mục sản phẩm, doanh nghiệp đã chuyển hướng nguồn lực sang các phân khúc sinh lời cao hơn.",
        "referenceEn": "By restructuring its product portfolio, the company redirected resources toward higher-margin segments.",
        "cefrLevel": "C1"
      },
      {
        "id": "c1-x9",
        "viPrompt": "Những giả định lạc quan quá mức về tốc độ tăng trưởng đã dẫn đến tình trạng dư thừa công suất.",
        "referenceEn": "Overly optimistic assumptions about growth rates led to severe excess capacity.",
        "cefrLevel": "C1"
      },
      {
        "id": "c1-x10",
        "viPrompt": "Một nền văn hóa doanh nghiệp lành mạnh đòi hỏi sự cân bằng tinh tế giữa kỷ luật và tính cởi mở.",
        "referenceEn": "A healthy corporate culture requires a delicate balance between discipline and openness.",
        "cefrLevel": "C1"
      },
      {
        "id": "c1-x11",
        "viPrompt": "Trước khi phê duyệt khoản đầu tư quy mô lớn này, hội đồng quản trị yêu cầu một phân tích kịch bản toàn diện.",
        "referenceEn": "Before approving this large-scale investment, the board requested a comprehensive scenario analysis.",
        "cefrLevel": "C1"
      },
      {
        "id": "c1-x12",
        "viPrompt": "Sự trỗi dậy của các nền tảng số đang tái định hình hoàn toàn cán cân quyền lực trong ngành bán lẻ.",
        "referenceEn": "The rise of digital platforms is fundamentally reshaping the balance of power in retail.",
        "cefrLevel": "C1"
      },
      {
        "id": "c1-x13",
        "viPrompt": "Dù nhận được nhiều lời khen từ giới chuyên môn, sản phẩm vẫn chật vật tìm chỗ đứng trên thị trường đại chúng.",
        "referenceEn": "Despite earning praise from experts, the product struggled to gain traction in the mass market.",
        "cefrLevel": "C1"
      },
      {
        "id": "c1-x14",
        "viPrompt": "Việc đánh giá hiệu suất chỉ dựa trên số giờ làm việc tại văn phòng đã trở nên lỗi thời.",
        "referenceEn": "Evaluating performance solely by hours spent in the office has become obsolete.",
        "cefrLevel": "C1"
      },
      {
        "id": "c1-x15",
        "viPrompt": "Chỉ sau khi tiến hành thử nghiệm mù đôi, nhóm nghiên cứu mới loại bỏ được thiên kiến xác nhận.",
        "referenceEn": "Only after conducting a double-blind trial did the research team eliminate confirmation bias.",
        "cefrLevel": "C1"
      },
      {
        "id": "c1-x16",
        "viPrompt": "Các nhà hoạch định chính sách phải cân nhắc kỹ giữa mục tiêu tăng trưởng nhanh và ổn định vĩ mô.",
        "referenceEn": "Policymakers must carefully weigh rapid growth targets against macroeconomic stability.",
        "cefrLevel": "C1"
      },
      {
        "id": "c1-x17",
        "viPrompt": "Sự minh bạch về thuật toán đang trở thành yêu cầu pháp lý bắt buộc tại nhiều quốc gia phát triển.",
        "referenceEn": "Algorithmic transparency is becoming a mandatory legal requirement across many developed nations.",
        "cefrLevel": "C1"
      },
      {
        "id": "c1-x18",
        "viPrompt": "Khả năng tổng hợp thông tin đa chiều giúp nhà quản lý đưa ra quyết định sáng suốt hơn trong bối cảnh bất định.",
        "referenceEn": "The ability to synthesize multi-dimensional information enables managers to make sounder decisions amid uncertainty.",
        "cefrLevel": "C1"
      },
      {
        "id": "c1-x19",
        "viPrompt": "Thay vì đối đầu trực diện, công ty lựa chọn chiến lược hợp tác bổ trợ với các đối tác bản địa.",
        "referenceEn": "Rather than confronting competitors head-on, the company opted for complementary partnerships with local players.",
        "cefrLevel": "C1"
      },
      {
        "id": "c1-x20",
        "viPrompt": "Mối liên hệ nhân quả giữa hai biến số này vẫn cần thêm dữ liệu thực nghiệm để khẳng định.",
        "referenceEn": "The causal link between these two variables still requires further empirical data to substantiate.",
        "cefrLevel": "C1"
      },
      {
        "id": "c1-x21",
        "viPrompt": "Quá trình chuyển đổi sang kinh tế tuần hoàn đòi hỏi sự đồng bộ từ khâu thiết kế đến thu hồi sản phẩm.",
        "referenceEn": "Transitioning to a circular economy demands alignment from product design through end-of-life recovery.",
        "cefrLevel": "C1"
      },
      {
        "id": "c1-x22",
        "viPrompt": "Những bài học rút ra từ thất bại ban đầu đã đặt nền móng vững chắc cho thành công sau này.",
        "referenceEn": "Lessons drawn from early setbacks laid a solid foundation for subsequent success.",
        "cefrLevel": "C1"
      },
      {
        "id": "c1-x23",
        "viPrompt": "Việc lạm dụng các thuật ngữ chuyên ngành đôi khi khiến người nghe khó nắm bắt thông điệp cốt lõi.",
        "referenceEn": "Overusing technical jargon can occasionally obscure the core message for listeners.",
        "cefrLevel": "C1"
      },
      {
        "id": "c1-x24",
        "viPrompt": "Một cuộc đàm phán thành công không nhất thiết phải có kẻ thắng người thua mà nên hướng tới giá trị cộng hưởng.",
        "referenceEn": "A successful negotiation need not produce a winner and a loser; rather, it should aim for mutual value creation.",
        "cefrLevel": "C1"
      },
      {
        "id": "c1-x25",
        "viPrompt": "Khi chuỗi cung ứng toàn cầu ngày càng phân mảnh, tính tự chủ về công nghệ lõi trở thành ưu tiên chiến lược.",
        "referenceEn": "As global supply chains grow increasingly fragmented, autonomy in core technologies becomes a strategic priority.",
        "cefrLevel": "C1"
      },
      {
        "id": "c1-x26",
        "viPrompt": "Bất chấp những biến động địa chính trị, dòng vốn đầu tư vào năng lượng sạch vẫn duy trì đà tăng trưởng ổn định.",
        "referenceEn": "Despite geopolitical turbulence, capital inflows into clean energy maintained steady momentum.",
        "cefrLevel": "C1"
      },
      {
        "id": "c1-x27",
        "viPrompt": "Sự khác biệt về kỳ vọng giữa các thế hệ trong lực lượng lao động đòi hỏi phương thức lãnh đạo linh hoạt hơn.",
        "referenceEn": "Generational differences in workplace expectations call for a more adaptable leadership style.",
        "cefrLevel": "C1"
      },
      {
        "id": "c1-x28",
        "viPrompt": "Không có công thức chung nào đảm bảo thành công cho mọi mô hình khởi nghiệp.",
        "referenceEn": "There is no universal formula that guarantees success for every startup model.",
        "cefrLevel": "C1"
      },
      {
        "id": "c1-x29",
        "viPrompt": "Việc đầu tư bài bản vào nghiên cứu và phát triển là yếu tố sống còn để duy trì biên lợi nhuận.",
        "referenceEn": "Disciplined investment in research and development is vital to sustaining profit margins.",
        "cefrLevel": "C1"
      },
      {
        "id": "c1-x30",
        "viPrompt": "Tài liệu đề xuất đã chỉ ra những hệ lụy dài hạn nếu tiếp tục trì hoãn cải cách hệ thống.",
        "referenceEn": "The proposal paper outlined the long-term repercussions of further delaying systemic reform.",
        "cefrLevel": "C1"
      },
      {
        "id": "c1-x31",
        "viPrompt": "Cần thận trọng khi ngoại suy xu hướng tương lai chỉ từ dữ liệu của một giai đoạn bất thường.",
        "referenceEn": "Caution is warranted when extrapolating future trends solely from data gathered during an anomalous period.",
        "cefrLevel": "C1"
      },
      {
        "id": "c1-x32",
        "viPrompt": "Việc chuẩn hóa quy trình phản hồi giúp rút ngắn đáng kể chu kỳ cải tiến sản phẩm.",
        "referenceEn": "Streamlining feedback loops significantly shortens the product iteration cycle.",
        "cefrLevel": "C1"
      },
      {
        "id": "c1-x33",
        "viPrompt": "Mỗi quyết định phân bổ ngân sách đều phản ánh rõ thứ tự ưu tiên thực sự của tổ chức.",
        "referenceEn": "Every budget allocation decision clearly reflects an organization's true priorities.",
        "cefrLevel": "C1"
      },
      {
        "id": "c1-x34",
        "viPrompt": "Để giữ vững uy tín thương hiệu, doanh nghiệp phải hành động nhất quán với những giá trị đã tuyên bố.",
        "referenceEn": "To preserve brand credibility, a company must act consistently with its stated values.",
        "cefrLevel": "C1"
      },
      {
        "id": "c1-x35",
        "viPrompt": "Sự kết hợp giữa tư duy phản biện và lòng thấu cảm tạo nên phẩm chất của một người cố vấn xuất sắc.",
        "referenceEn": "Combining critical thinking with empathy defines an exceptional mentor.",
        "cefrLevel": "C1"
      },
      {
        "id": "c1-x36",
        "viPrompt": "Báo cáo thường niên năm nay nhấn mạnh cam kết giảm một nửa lượng khí thải vào năm 2030.",
        "referenceEn": "This year's annual report underscores the commitment to halving emissions by 2030.",
        "cefrLevel": "C1"
      },
      {
        "id": "c1-x37",
        "viPrompt": "Chỉ khi mọi bên liên quan cùng chia sẻ trách nhiệm, sáng kiến cộng đồng mới có thể duy trì bền vững.",
        "referenceEn": "Only when all stakeholders share accountability can community initiatives remain sustainable.",
        "cefrLevel": "C1"
      },
      {
        "id": "c1-x38",
        "viPrompt": "Độ tin cậy của hệ thống được kiểm chứng qua hàng triệu giao dịch mỗi ngày mà không gặp gián đoạn.",
        "referenceEn": "The system's reliability has been proven across millions of daily transactions without interruption.",
        "cefrLevel": "C1"
      }
    ]
  },
  {
    "id": "nuance-idioms",
    "titleVi": "Diễn đạt tự nhiên & Sắc thái",
    "titleEn": "Nuance & Mastery",
    "cefrLevel": "C2",
    "items": [
      {
        "id": "c2-1",
        "viPrompt": "Thoạt nhìn tưởng chừng như một bước lùi, nhưng quyết định đó lại mở đường cho bước đột phá lớn nhất của công ty.",
        "referenceEn": "What initially seemed like a setback ultimately paved the way for the company's greatest breakthrough.",
        "cefrLevel": "C2"
      },
      {
        "id": "c2-2",
        "viPrompt": "Anh ấy có khả năng truyền đạt những khái niệm phức tạp một cách mạch lạc đến mức ai cũng nắm bắt được ngay.",
        "referenceEn": "He has a knack for distilling complex concepts with such clarity that anyone can grasp them effortlessly.",
        "cefrLevel": "C2"
      },
      {
        "id": "c2-3",
        "viPrompt": "Giữa bối cảnh thị trường biến động khôn lường, sự linh hoạt quan trọng hơn bất kỳ bản kế hoạch cứng nhắc nào.",
        "referenceEn": "Amid an increasingly volatile market, adaptability outweighs any rigid blueprint.",
        "cefrLevel": "C2"
      },
      {
        "id": "c2-4",
        "viPrompt": "Lời nhận xét tưởng như vô tình ấy lại vô hình trung chạm đúng vào nỗi băn khoăn lớn nhất của cả nhóm.",
        "referenceEn": "That seemingly offhand remark inadvertently struck a chord with the team's deepest concern.",
        "cefrLevel": "C2"
      },
      {
        "id": "c2-5",
        "viPrompt": "Không thể phủ nhận rằng sự cầu toàn quá mức đôi khi lại trở thành rào cản kìm hãm tiến độ.",
        "referenceEn": "There is no denying that relentless perfectionism can occasionally become a bottleneck that stalls progress.",
        "cefrLevel": "C2"
      },
      {
        "id": "c2-6",
        "viPrompt": "Khi mọi mảnh ghép cuối cùng cũng khớp vào nhau, toàn bộ chiến lược bỗng trở nên sáng rõ hơn bao giờ hết.",
        "referenceEn": "Once all the pieces finally fell into place, the overarching strategy became clearer than ever.",
        "cefrLevel": "C2"
      },
      {
        "id": "c2-n1",
        "viPrompt": "Đằng sau vẻ điềm tĩnh thường ngày của ông ấy là một quyết tâm sắt đá hiếm thấy.",
        "referenceEn": "Beneath his characteristically composed demeanor lies an uncommon iron resolve.",
        "cefrLevel": "C2"
      },
      {
        "id": "c2-n2",
        "viPrompt": "Thỏa thuận này, nói một cách công bằng, là điểm dung hòa khéo léo giữa hai lợi ích tưởng chừng đối lập.",
        "referenceEn": "Fairly put, this agreement strikes a deft balance between two seemingly irreconcilable interests.",
        "cefrLevel": "C2"
      },
      {
        "id": "c2-n3",
        "viPrompt": "Chính sự chú trọng đến từng chi tiết nhỏ đã nâng tầm trải nghiệm khách hàng từ tốt lên xuất sắc.",
        "referenceEn": "It is precisely this meticulous attention to detail that elevates the customer experience from good to extraordinary.",
        "cefrLevel": "C2"
      },
      {
        "id": "c2-n4",
        "viPrompt": "Dù kết quả trước mắt chưa như kỳ vọng, những nền móng chúng ta đặt hôm nay sẽ sớm đơm hoa kết trái.",
        "referenceEn": "Though immediate results fall short of expectations, the groundwork laid today will soon bear fruit.",
        "cefrLevel": "C2"
      },
      {
        "id": "c2-n5",
        "viPrompt": "Ông ấy khéo léo lái cuộc thảo luận khỏi những tranh cãi vụn vặt để tập trung vào tầm nhìn chung.",
        "referenceEn": "He deftly steered the discussion away from petty disputes and back toward a shared vision.",
        "cefrLevel": "C2"
      },
      {
        "id": "c2-n6",
        "viPrompt": "Ranh giới giữa tự tin và tự mãn đôi khi mong manh hơn nhiều người vẫn tưởng.",
        "referenceEn": "The line between confidence and complacency is often far finer than most people realize.",
        "cefrLevel": "C2"
      },
      {
        "id": "c2-n7",
        "viPrompt": "Một khi niềm tin đã bị rạn nứt, việc khôi phục lại uy tín ban đầu đòi hỏi thời gian và hành động nhất quán.",
        "referenceEn": "Once trust has been eroded, restoring one's original credibility demands both time and consistent action.",
        "cefrLevel": "C2"
      },
      {
        "id": "c2-n8",
        "viPrompt": "Nói cách khác, thành công bền vững không đến từ những bước nhảy vọt may rủi mà từ kỷ luật thầm lặng mỗi ngày.",
        "referenceEn": "In other words, enduring success stems not from lucky leaps, but from quiet, everyday discipline.",
        "cefrLevel": "C2"
      },
      {
        "id": "c2-e1",
        "viPrompt": "Lịch sử thường lặp lại theo những cách tinh vi đến mức người trong cuộc chỉ nhận ra khi mọi chuyện đã an bài.",
        "referenceEn": "History tends to repeat itself in ways so subtle that participants only recognize the pattern in hindsight.",
        "cefrLevel": "C2"
      },
      {
        "id": "c2-e2",
        "viPrompt": "Sự bùng nổ thông tin không đồng nghĩa với sự gia tăng tri thức nếu thiếu khả năng chọn lọc.",
        "referenceEn": "An explosion of information does not equate to a rise in wisdom without the discernment to filter it.",
        "cefrLevel": "C2"
      },
      {
        "id": "c2-e3",
        "viPrompt": "Bản báo cáo vẽ nên một bức tranh vừa đáng khích lệ vừa đáng suy ngẫm về tương lai đô thị.",
        "referenceEn": "The report paints a portrait of urban life that is at once encouraging and sobering.",
        "cefrLevel": "C2"
      },
      {
        "id": "c2-e4",
        "viPrompt": "Sẽ là thiển cận nếu đánh giá giá trị của giáo dục thuần túy qua thu nhập khởi điểm sau tốt nghiệp.",
        "referenceEn": "It would be short-sighted to measure the value of education purely by starting salaries after graduation.",
        "cefrLevel": "C2"
      },
      {
        "id": "c2-e5",
        "viPrompt": "Những cải cách nửa vời hiếm khi tạo ra chuyển biến thực chất mà chỉ làm gia tăng sự hoài nghi.",
        "referenceEn": "Half-hearted reforms rarely yield meaningful change; more often, they merely deepen public skepticism.",
        "cefrLevel": "C2"
      },
      {
        "id": "c2-e6",
        "viPrompt": "Điều làm nên sức sống lâu bền của tác phẩm ấy là cách nó chạm tới những trăn trở phổ quát của con người.",
        "referenceEn": "What gives the work its enduring vitality is the way it speaks to universal human anxieties.",
        "cefrLevel": "C2"
      },
      {
        "id": "c2-e7",
        "viPrompt": "Trước tốc độ thay đổi chóng mặt của thời đại, năng lực tự học trở thành tấm hộ chiếu giá trị nhất.",
        "referenceEn": "Against the dizzying pace of modern change, the capacity for self-directed learning has become the ultimate passport.",
        "cefrLevel": "C2"
      },
      {
        "id": "c2-e8",
        "viPrompt": "Suy cho cùng, ngôn ngữ không chỉ là công cụ truyền đạt thông tin mà còn là cầu nối thấu cảm giữa người với người.",
        "referenceEn": "Ultimately, language is not merely a conduit for information, but a bridge of empathy between people.",
        "cefrLevel": "C2"
      },
      {
        "id": "c2-e9",
        "viPrompt": "Khó có thể phủ nhận rằng những bước ngoặt lớn nhất thường bắt nguồn từ các thay đổi âm thầm.",
        "referenceEn": "It is hard to deny that the most pivotal turning points often stem from quiet shifts.",
        "cefrLevel": "C2"
      },
      {
        "id": "c2-e10",
        "viPrompt": "Dù lập luận sắc bén đến đâu, bài viết vẫn cần dẫn chứng thực tế để tạo sức nặng thuyết phục.",
        "referenceEn": "However incisive the argument may be, the essay still requires concrete evidence to carry persuasive weight.",
        "cefrLevel": "C2"
      },
      {
        "id": "c2-x1",
        "viPrompt": "Điều đáng suy ngẫm không nằm ở bản thân công nghệ, mà ở cách con người lựa chọn sử dụng nó cho mục đích nào.",
        "referenceEn": "What warrants reflection lies not in technology itself, but in the ends to which humanity chooses to deploy it.",
        "cefrLevel": "C2"
      },
      {
        "id": "c2-x2",
        "viPrompt": "Những lời hứa hẹn hào nhoáng thường che mờ thực tế rằng mọi chuyển biến bền vững đều đòi hỏi nỗ lực bền bỉ.",
        "referenceEn": "Grandiose promises often obscure the reality that every lasting transformation demands patient, sustained effort.",
        "cefrLevel": "C2"
      },
      {
        "id": "c2-x3",
        "viPrompt": "Sự tinh tế trong giao tiếp đôi khi thể hiện ở việc biết khi nào nên lên tiếng và lúc nào cần giữ im lặng.",
        "referenceEn": "Tact in communication often lies in knowing both when to speak up and when to hold one's tongue.",
        "cefrLevel": "C2"
      },
      {
        "id": "c2-x4",
        "viPrompt": "Dưới lăng kính của sử học, những sự kiện tưởng chừng ngẫu nhiên lại gắn kết với nhau bằng một logic lạnh lùng.",
        "referenceEn": "Through the lens of history, seemingly random events are bound together by a sobering logic.",
        "cefrLevel": "C2"
      },
      {
        "id": "c2-x5",
        "viPrompt": "Một tác phẩm lớn không đưa ra câu trả lời đóng khung, mà khơi gợi nơi người đọc những câu hỏi day dứt.",
        "referenceEn": "A great work does not hand out tidy answers; instead, it stirs lingering questions in the reader's mind.",
        "cefrLevel": "C2"
      },
      {
        "id": "c2-x6",
        "viPrompt": "Chính sự dung hòa giữa lý trí sắc sảo và trực giác nhạy bén đã giúp bà đưa ra quyết định táo bạo ấy.",
        "referenceEn": "It was precisely the marriage of sharp intellect and keen intuition that enabled her to make that bold call.",
        "cefrLevel": "C2"
      },
      {
        "id": "c2-x7",
        "viPrompt": "Khi lợi ích ngắn hạn lấn át tầm nhìn dài hạn, cái giá phải trả thường đến muộn nhưng vô cùng đắt đỏ.",
        "referenceEn": "When short-term gain eclipses long-term foresight, the price paid may arrive late, yet prove exorbitant.",
        "cefrLevel": "C2"
      },
      {
        "id": "c2-x8",
        "viPrompt": "Sự im lặng đồng thuận đôi khi còn nguy hiểm hơn cả những cuộc tranh luận gay gắt công khai.",
        "referenceEn": "Tacit acquiescence can at times prove far more perilous than open, heated debate.",
        "cefrLevel": "C2"
      },
      {
        "id": "c2-x9",
        "viPrompt": "Ông ấy sở hữu khả năng hiếm có trong việc chuyển hóa những bất đồng sâu sắc thành động lực đổi mới.",
        "referenceEn": "He possesses a rare gift for channeling deep-seated disagreements into a catalyst for renewal.",
        "cefrLevel": "C2"
      },
      {
        "id": "c2-x10",
        "viPrompt": "Trong thế giới tràn ngập tiếng ồn, sự điềm tĩnh và chiều sâu tư duy trở thành thứ xa xỉ đích thực.",
        "referenceEn": "In a world saturated with noise, composure and depth of thought have become genuine luxuries.",
        "cefrLevel": "C2"
      },
      {
        "id": "c2-x11",
        "viPrompt": "Bề ngoài tưởng như một nhượng bộ nhỏ, nhưng thực chất đó là nước cờ chiến lược làm thay đổi toàn bộ cục diện.",
        "referenceEn": "On the surface it looked like a minor concession, yet in reality it was a strategic gambit that altered the entire landscape.",
        "cefrLevel": "C2"
      },
      {
        "id": "c2-x12",
        "viPrompt": "Không có nền văn minh nào có thể đứng vững nếu đánh mất khả năng tự phản tỉnh trước những sai lầm của chính mình.",
        "referenceEn": "No civilization can endure once it loses the capacity for self-examination in the face of its own errors.",
        "cefrLevel": "C2"
      },
      {
        "id": "c2-x13",
        "viPrompt": "Vẻ đẹp của ngôn từ không nằm ở sự cầu kỳ hoa mỹ, mà ở khả năng chạm thẳng vào bản chất của sự việc.",
        "referenceEn": "The beauty of language lies not in ornate flourish, but in its power to cut straight to the heart of the matter.",
        "cefrLevel": "C2"
      },
      {
        "id": "c2-x14",
        "viPrompt": "Những định kiến ăn sâu hiếm khi bị lung lay bởi số liệu khô khan; chúng chỉ tan rã khi con người thực sự đối thoại.",
        "referenceEn": "Deeply entrenched prejudices are rarely shaken by dry statistics; they dissolve only when people engage in genuine dialogue.",
        "cefrLevel": "C2"
      },
      {
        "id": "c2-x15",
        "viPrompt": "Cuộc cải tổ này, nói một cách dè dặt nhất, cũng là phép thử khắc nghiệt đối với bản lĩnh của ban điều hành.",
        "referenceEn": "This overhaul is, to put it mildly, a severe test of the executive team's mettle.",
        "cefrLevel": "C2"
      },
      {
        "id": "c2-x16",
        "viPrompt": "Sự phong phú của trải nghiệm sống khiến giọng văn của tác giả vừa từng trải lại vừa giàu lòng trắc ẩn.",
        "referenceEn": "The richness of lived experience lends the author's prose a voice at once seasoned and deeply compassionate.",
        "cefrLevel": "C2"
      },
      {
        "id": "c2-x17",
        "viPrompt": "Giữa hai thái cực bảo thủ và cực đoan, con đường trung dung đòi hỏi sự tỉnh táo lớn nhất.",
        "referenceEn": "Between the poles of rigid conservatism and extremism, the middle path demands the greatest clarity of mind.",
        "cefrLevel": "C2"
      },
      {
        "id": "c2-x18",
        "viPrompt": "Một khi hệ thống mất đi tính chính danh trong mắt công chúng, mọi nỗ lực vá víu kỹ thuật đều trở nên vô nghĩa.",
        "referenceEn": "Once an institution forfeits public legitimacy, no amount of technical patching can restore its standing.",
        "cefrLevel": "C2"
      },
      {
        "id": "c2-x19",
        "viPrompt": "Ánh hào quang của thành công ban đầu dễ khiến người ta nhầm lẫn giữa may mắn thời thế và năng lực thực thụ.",
        "referenceEn": "The glow of early triumph easily tempts people to mistake favorable timing for genuine mastery.",
        "cefrLevel": "C2"
      },
      {
        "id": "c2-x20",
        "viPrompt": "Điều làm nên tầm vóc của một tư tưởng lớn là khả năng vượt qua giới hạn của thời đại mà nó ra đời.",
        "referenceEn": "What defines the stature of a great idea is its capacity to transcend the confines of the era that birthed it.",
        "cefrLevel": "C2"
      },
      {
        "id": "c2-x21",
        "viPrompt": "Khi mọi lập luận đều được mài giũa đến độ sắc bén, cuộc đối thoại trở thành nghệ thuật của tư duy.",
        "referenceEn": "When every argument is honed to a fine edge, dialogue becomes an art of thought.",
        "cefrLevel": "C2"
      },
      {
        "id": "c2-x22",
        "viPrompt": "Sự hào phóng thực sự không phô trương, mà lặng lẽ nâng đỡ người khác đúng lúc họ cần nhất.",
        "referenceEn": "True generosity never seeks applause; it quietly lifts others at the very moment they need it most.",
        "cefrLevel": "C2"
      },
      {
        "id": "c2-x23",
        "viPrompt": "Chính những khoảng lặng giữa các câu nói mới là nơi chứa đựng nhiều thông điệp nhất.",
        "referenceEn": "It is often in the pauses between words that the deepest meaning resides.",
        "cefrLevel": "C2"
      },
      {
        "id": "c2-x24",
        "viPrompt": "Nhìn lại chặng đường mười năm, những lựa chọn khó khăn nhất hóa ra lại là những quyết định sáng suốt nhất.",
        "referenceEn": "Looking back over a decade, the hardest choices turned out to be the wisest ones.",
        "cefrLevel": "C2"
      },
      {
        "id": "c2-x25",
        "viPrompt": "Không ít sáng kiến táo bạo bị khai tử không phải vì thiếu ý tưởng, mà vì thiếu kiên nhẫn chờ đợi kết quả.",
        "referenceEn": "Many bold initiatives perish not from a poverty of ideas, but from impatience for results.",
        "cefrLevel": "C2"
      },
      {
        "id": "c2-x26",
        "viPrompt": "Sự tự do đích thực luôn song hành cùng ý thức trách nhiệm đối với cộng đồng xung quanh.",
        "referenceEn": "Genuine freedom always walks hand in hand with a sense of responsibility toward the wider community.",
        "cefrLevel": "C2"
      },
      {
        "id": "c2-x27",
        "viPrompt": "Nếu chỉ đo lường cuộc sống bằng những gì có thể đong đếm được, ta sẽ bỏ lỡ phần giá trị nhất của nó.",
        "referenceEn": "If we measure life solely by what can be quantified, we risk missing what makes it most worthwhile.",
        "cefrLevel": "C2"
      },
      {
        "id": "c2-x28",
        "viPrompt": "Cách một xã hội đối xử với những người yếu thế phản ánh trung thực nhất thước đo văn minh của xã hội đó.",
        "referenceEn": "How a society treats its most vulnerable members offers the truest measure of its civilization.",
        "cefrLevel": "C2"
      },
      {
        "id": "c2-x29",
        "viPrompt": "Từ đống tro tàn của khủng hoảng, những mô hình kinh doanh kiên cường nhất đã âm thầm hình thành.",
        "referenceEn": "From the ashes of crisis, the most resilient business models quietly took shape.",
        "cefrLevel": "C2"
      },
      {
        "id": "c2-x30",
        "viPrompt": "Sức mạnh của một câu chuyện hay nằm ở chỗ nó khiến ta nhận ra chính mình trong hoàn cảnh của người khác.",
        "referenceEn": "The power of a compelling story lies in how it lets us recognize ourselves in someone else's shoes.",
        "cefrLevel": "C2"
      },
      {
        "id": "c2-x31",
        "viPrompt": "Khi niềm đam mê được dẫn dắt bởi kỷ luật, giới hạn của năng lực cá nhân sẽ liên tục được mở rộng.",
        "referenceEn": "When passion is guided by discipline, the boundaries of personal capability continually expand.",
        "cefrLevel": "C2"
      },
      {
        "id": "c2-x32",
        "viPrompt": "Mọi cuộc cách mạng tri thức đều bắt đầu từ việc dám đặt câu hỏi cho những điều lâu nay vẫn được coi là hiển nhiên.",
        "referenceEn": "Every revolution in knowledge begins with daring to question what has long been taken for granted.",
        "cefrLevel": "C2"
      },
      {
        "id": "c2-x33",
        "viPrompt": "Sự khiêm tốn trước tri thức mênh mông giúp người học không bao giờ ngừng tiến bộ.",
        "referenceEn": "Humility before the vastness of knowledge ensures a learner never ceases to grow.",
        "cefrLevel": "C2"
      },
      {
        "id": "c2-x34",
        "viPrompt": "Một bản dịch xuất sắc không chỉ trung thành với nguyên tác mà còn thổi được hồn tự nhiên của ngôn ngữ đích.",
        "referenceEn": "An accomplished translation is not merely faithful to the original; it breathes the natural cadence of the target tongue.",
        "cefrLevel": "C2"
      },
      {
        "id": "c2-x35",
        "viPrompt": "Khi đối diện với nghịch cảnh, thái độ bình thản chính là chiếc neo giữ cho tâm trí không bị cuốn trôi.",
        "referenceEn": "In the face of adversity, equanimity serves as the anchor that keeps the mind from drifting.",
        "cefrLevel": "C2"
      },
      {
        "id": "c2-x36",
        "viPrompt": "Cuối cùng, di sản bền vững nhất mà mỗi người để lại là những giá trị tích cực họ đã gieo vào cuộc đời người khác.",
        "referenceEn": "In the end, the most enduring legacy anyone leaves is the positive imprint made on the lives of others.",
        "cefrLevel": "C2"
      }
    ]
  }
];
