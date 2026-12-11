/* TOEIC Speaking & Writing practice (#/toeic) → window.TOEIC. Format theo ETS/IIBC (kiểm tra 2026-11-12):
   SPEAKING (11 câu, ~20 phút)                                  chuẩn bị   trả lời    thang
     s1  Q1–2  Read a text aloud                                  45s        45s        0–3
     s2  Q3–4  Describe a picture                                 45s        30s        0–3
     s3  Q5–7  Respond to questions                               3s         15/15/30s  0–3
     s4  Q8–10 Respond to questions using information provided    45s đọc    15/15/30s  0–3
     s5  Q11   Express an opinion                                 45s        60s        0–5
   WRITING (8 câu, ~60 phút)
     w1  Q1–5  Write a sentence based on a picture (2 từ cho sẵn)  8 phút cho cả 5 câu    0–3
     w2  Q6–7  Respond to a written request (trả lời e-mail)       10 phút mỗi câu        0–4
     w3  Q8    Write an opinion essay (khuyến nghị ≥ 300 từ)        30 phút                0–5
   Mỗi mục là MỘT câu/bộ câu luyện được độc lập; view ghép thành đề thi thử.
   Trường chung: { id: 'toeic-<part>-NNN', part, tips?: ['mẹo tiếng Việt'], tags? }
     s1: text (tiếng Anh 45–80 từ: thông báo, quảng cáo, tin tức ngắn), stress: ['từ/cụm cần nhấn', …]
     s2: scene (mô tả CHI TIẾT bức ảnh bằng tiếng Việt: người, vật, vị trí, hành động — vì app không có ảnh thật),
         sample (tiếng Anh 50–90 từ, đúng thứ tự: tổng quan → chi tiết → suy đoán)
     s3: context (bối cảnh khảo sát, tiếng Anh 1 câu), questions: [3 câu], samples: [3 câu trả lời mẫu]
     s4: info (lịch trình/agenda/hoá đơn dạng text nhiều dòng, tiếng Anh), questions: [3], samples: [3]
     s5: prompt (câu hỏi quan điểm), sample (tiếng Anh 110–160 từ: ý kiến → 2 lý do + ví dụ → kết)
     w1: scene (mô tả ảnh tiếng Việt), words: ['từ 1', 'từ 2'], sample (1 câu tiếng Anh dùng đủ 2 từ, đúng ảnh)
     w2: email (e-mail nhận được, tiếng Anh), task (yêu cầu, ví dụ "ask two questions and make one request"), sample (e-mail trả lời 80–150 từ)
     w3: prompt, outline: ['ý 1', …], sample (bài luận tiếng Anh 300–380 từ)
   Chuỗi bọc dấu nháy kép; nhiều dòng dùng template literal (không backtick lồng, không ${). Nội dung tự viết, không chép đề thật. */
(window.TOEIC = window.TOEIC || []).push(
...[],
{
  id: "toeic-s1-001",
  part: "s1",
  text: "Attention, visitors: the Riverside Public Library will close at six o'clock this Friday for scheduled maintenance. Please return books to the blue drop box near the main entrance. The children's reading room on the second floor will remain open until five thirty. Regular weekend hours resume Saturday at nine a.m. We apologize for the inconvenience and thank you for your cooperation.",
  stress: ["Attention, visitors", "Riverside Public Library", "six o'clock this Friday", "blue drop box", "second floor", "five thirty", "Saturday at nine a.m.", "cooperation"],
  tips: ["Ngắt nhẹ sau lời gọi Attention, visitors để người nghe nhận ra đây là thông báo công cộng.", "Đọc rõ các mốc giờ và địa điểm; không nuốt âm cuối trong six, books và box."]
},
{
  id: "toeic-s1-002",
  part: "s1",
  text: "Planning a team event? Harbor View Conference Center is offering weekday meeting packages for just forty-eight dollars per person through October 18. Each package includes a private room, a projector, morning coffee, and a hot lunch. Groups of twenty or more receive free parking. Call Ms. Elaine Foster at 555-0146 to reserve a date, or visit harborview dot com for details.",
  stress: ["Harbor View Conference Center", "forty-eight dollars per person", "through October 18", "private room", "morning coffee", "hot lunch", "twenty or more", "Elaine Foster"],
  tips: ["Nhấn các con số, thời hạn và quyền lợi vì đó là thông tin quảng cáo người nghe cần nhớ.", "Đọc danh sách theo nhịp song song, mỗi mục cách nhau một khoảng ngắn; đọc chữ số điện thoại theo từng cụm."]
},
{
  id: "toeic-s1-003",
  part: "s1",
  text: "Hello, this is Daniel from Northstar Office Supplies. I'm calling about order 7821, which was scheduled to arrive on Tuesday, May 14. The delivery truck was delayed, so your printer paper and two desk lamps will arrive Thursday morning instead. If that time doesn't work, please call me at 555-0182 before four today. Again, this is Daniel at Northstar. Thank you.",
  stress: ["Daniel from Northstar Office Supplies", "order 7821", "Tuesday, May 14", "printer paper", "two desk lamps", "Thursday morning", "555-0182", "before four today"],
  tips: ["Với voicemail, giữ giọng thân thiện và tự nhiên như đang nói trực tiếp với khách hàng.", "Phân biệt ngày cũ Tuesday, May 14 với ngày giao mới Thursday morning; đọc từng số điện thoại rõ ràng."]
},
{
  id: "toeic-s1-004",
  part: "s1",
  text: "The Lakeside Community Health Fair welcomed more than eight hundred visitors on Saturday, organizers reported. Local clinics provided free blood pressure checks, nutrition advice, and flu shot information. Event coordinator Maria Chen said that thirty volunteers helped serve lunch and guide guests. The annual fair raised six thousand dollars for the neighborhood clinic. Organizers plan to hold next year's event on September 12.",
  stress: ["Lakeside Community Health Fair", "more than eight hundred visitors", "free blood pressure checks", "thirty volunteers", "Maria Chen", "six thousand dollars", "neighborhood clinic", "September 12"],
  tips: ["Tin ngắn thường có nhiều tên riêng và số liệu; hãy đọc chính xác nhưng không tăng tốc ở giữa câu.", "Nhấn các cụm thông tin mới như eight hundred visitors và six thousand dollars, đồng thời hạ giọng ở cuối câu trần thuật."]
},
{
  id: "toeic-s1-005",
  part: "s1",
  text: "Good afternoon, everyone. It is my pleasure to introduce our guest speaker, Dr. Olivia Grant, director of product research at Beacon Technologies. Dr. Grant has spent fifteen years helping teams design accessible software. Her recent book, Better Products for Everyone, received the 2024 Innovation Award. After her presentation, please join us in Room 310 for questions and refreshments. Please welcome Dr. Grant.",
  stress: ["Good afternoon, everyone", "guest speaker", "Dr. Olivia Grant", "Beacon Technologies", "fifteen years", "Better Products for Everyone", "2024 Innovation Award", "Room 310"],
  tips: ["Lời giới thiệu diễn giả cần trang trọng, ấm áp; nhấn tên khách mời nhưng tránh đọc như liệt kê máy móc.", "Tập phát âm rõ cụm accessible software và Innovation Award; dành một nhịp nghỉ trước câu Please welcome."]
},
{
  id: "toeic-s1-006",
  part: "s1",
  text: "Passengers for train 604 to Brookfield, please proceed to platform three. The train is expected to depart at 7:25 p.m., approximately ten minutes later than scheduled. Customers traveling to Westport should remain on board until the train reaches Central Station. For assistance with connections, speak with an agent wearing a green badge near the ticket gates. Thank you for your patience.",
  stress: ["train 604 to Brookfield", "platform three", "7:25 p.m.", "ten minutes later", "Westport", "Central Station", "green badge", "ticket gates"],
  tips: ["Thông báo nhà ga thường cần rõ và bình tĩnh; ngắt giữa hướng dẫn đi platform và thông tin trễ chuyến.", "Đọc các số hiệu, giờ và tên ga đầy đủ; tránh lẫn three với tree khi phát âm."]
},
{
  id: "toeic-s1-007",
  part: "s1",
  text: "Make your next business trip easier with a stay at the Maple Street Hotel. Book two nights before November 30 and receive a complimentary breakfast for each guest. Our downtown location is a five-minute walk from the convention center and the number 12 bus stop. Call 555-0169 to ask about group rates. Mention code TEAM24 when you make your reservation.",
  stress: ["Maple Street Hotel", "two nights", "before November 30", "complimentary breakfast", "five-minute walk", "convention center", "number 12 bus stop", "code TEAM24"],
  tips: ["Quảng cáo có nhiều lợi ích nối tiếp; nhấn từng điểm bán hàng rồi giảm nhẹ ở phần giải thích.", "Phân biệt five-minute walk với số tuyến bus 12 và đọc mã TEAM24 như một mã đặt chỗ."]
},
{
  id: "toeic-s1-008",
  part: "s1",
  text: "The City Arts Center invites you to its autumn open house this Sunday, October 20, from one to four p.m. Visitors can tour the new gallery, watch a pottery demonstration, and sign up for beginner painting classes. Admission is free, but space in the workshops is limited to fifteen people. Register at the information desk or call coordinator James Lee at 555-0127.",
  stress: ["City Arts Center", "this Sunday, October 20", "one to four p.m.", "new gallery", "pottery demonstration", "beginner painting classes", "fifteen people", "James Lee"],
  tips: ["Khi đọc danh sách hoạt động, giữ nhịp và ngữ điệu tương tự cho từng động từ: tour, watch, sign up.", "Tách thông tin miễn phí khỏi giới hạn 15 chỗ; đây là hai ý khác nhau, không nên nối thành một cụm."]
},
{
  id: "toeic-s2-001",
  part: "s2",
  scene: `Một bức ảnh chụp văn phòng sáng sủa với bàn làm việc dài ở giữa. Bên trái, một phụ nữ đeo kính đang nhìn vào màn hình máy tính và ghi chú trên giấy. Ở giữa ảnh, một đồng nghiệp nam đứng cạnh bàn, chỉ vào một biểu đồ in ra. Hai người khác ngồi phía xa, một người đang gõ máy tính xách tay. Trên bàn có cốc nước, bút và vài tập hồ sơ; phía sau là cửa sổ lớn và một chậu cây.`,
  sample: "This picture shows several people working in a bright office. A woman on the left is looking at her computer and taking notes. A man is standing beside her desk and pointing to a chart, while two coworkers are seated farther back. There are folders and a laptop on the table. They appear to be discussing a project or reviewing some results together.",
  tips: ["Mở đầu bằng bối cảnh chung rồi mô tả từ tiền cảnh đến hậu cảnh; cách này giúp câu trả lời có trật tự.", "Dùng hiện tại tiếp diễn như is pointing và are working cho hành động đang diễn ra trong ảnh."]
},
{
  id: "toeic-s2-002",
  part: "s2",
  scene: `Ảnh chụp bên trong một nhà hàng vào giờ ăn trưa. Ở tiền cảnh, một nhân viên phục vụ mặc tạp dề đang cầm sổ nhỏ và trao đổi với một khách hàng ngồi cạnh bàn. Trên bàn có hai chiếc đĩa, dao nĩa, khăn ăn và một bình nước. Một khách khác đang xem thực đơn ở bàn phía sau. Gần cửa sổ có vài bàn trống, còn một nhân viên đang bê khay đi ngang qua.`,
  sample: "This photograph was taken in a restaurant during what looks like a busy lunch period. In the foreground, a server is speaking with a customer and writing something in a small notepad. There are plates, cutlery, and a jug of water on the table. Another diner is reading a menu in the background. The staff seem to be helping customers choose their meals.",
  tips: ["Học các từ chỉ đồ dùng thường gặp như cutlery (dao nĩa) và jug (bình có quai); chỉ cần vài chi tiết tiêu biểu.", "Không khẳng định chính xác món ăn hay cảm xúc nếu ảnh không cho thấy rõ; có thể dùng looks like hoặc seem."]
},
{
  id: "toeic-s2-003",
  part: "s2",
  scene: `Một góc phố đông người vào ban ngày. Một người đi xe đạp đang dừng ở vạch sang đường, cạnh một phụ nữ đẩy xe em bé. Phía đối diện, hai nhân viên mặc áo phản quang đặt một biển báo bên lề đường. Một chiếc xe buýt đang chạy chậm phía sau họ. Các tòa nhà cửa kính và một cửa hàng nhỏ nằm dọc con phố; một vài người đi bộ đang chờ đèn giao thông.`,
  sample: "This is a busy city street. A cyclist and a woman with a stroller are waiting at a crosswalk in the foreground. Across the road, two workers wearing reflective jackets are putting up a sign. A bus is moving slowly behind them, and several pedestrians are standing near the traffic light. The workers may be directing people because some road work is taking place nearby.",
  tips: ["Dùng at a crosswalk, across the road và behind để mô tả vị trí, thay vì lặp lại here và there.", "Khi suy đoán, thêm may hoặc might; không kết luận tuyến đường bị đóng nếu ảnh chỉ có một biển báo."]
},
{
  id: "toeic-s2-004",
  part: "s2",
  scene: `Bức ảnh tại một công trường ngoài trời. Hai công nhân đội mũ bảo hộ đứng cạnh một bản vẽ lớn trải trên chiếc bàn gấp. Một người dùng bút chỉ vào bản vẽ, người còn lại đang lắng nghe và cầm máy tính bảng. Ở phía sau có cần cẩu, khung thép và một xe tải chở vật liệu. Khu vực được ngăn bằng hàng rào tạm; một người thứ ba mặc áo phản quang đang kiểm tra lối đi.`,
  sample: "This picture shows a construction site. Two workers wearing hard hats are standing around a folding table and looking at a large plan. One of them is pointing to a section of the drawing, while the other is holding a tablet. A crane and a truck can be seen in the background. They are probably checking the next stage of the project before work continues.",
  tips: ["Hard hat là mũ bảo hộ; hãy luyện cụm wearing hard hats và construction site để đọc liền mạch.", "Mô tả người và hành động trước, sau đó thêm một câu suy đoán hợp lý về mục đích của họ."]
},
{
  id: "toeic-s2-005",
  part: "s2",
  scene: `Ảnh chụp trong một cửa hàng đồ gia dụng. Một khách hàng đang đứng cạnh kệ trưng bày đèn bàn và so sánh hai sản phẩm, mỗi tay cầm một hộp nhỏ. Nhân viên cửa hàng mặc đồng phục xanh đang chỉ vào nhãn giá trên kệ. Ở phía sau là các kệ có hộp đựng và một quầy thanh toán; một người khác đang đẩy giỏ hàng qua lối đi rộng.`,
  sample: "This photo was taken in a home goods store. A customer is comparing two small boxes near a display of table lamps. A store employee in a blue uniform is pointing to a price label and explaining something. In the background, there are shelves of products and a checkout counter. The customer seems to be deciding which item to buy, and the aisle is wide enough for a shopping cart.",
  tips: ["Dùng is comparing thay vì chỉ nói looks at để diễn tả hành động cụ thể đang xảy ra.", "Các từ display, price label và checkout counter rất hữu ích khi mô tả cửa hàng; chú ý phát âm âm cuối trong counter."]
},
{
  id: "toeic-s2-006",
  part: "s2",
  scene: `Bên trong sân bay, một nhóm hành khách đang chờ gần cửa khởi hành. Một người đàn ông kéo va-li nhỏ và nhìn lên bảng điện tử treo phía trên. Một phụ nữ ngồi trên ghế đang kiểm tra giấy tờ trong túi xách; cạnh cô là một chiếc vali có thẻ hành lý. Ở quầy gần đó, nhân viên mặc đồng phục đang trao đổi với một hành khách. Qua cửa kính có thể thấy một máy bay đỗ trên sân đỗ.`,
  sample: "This scene takes place at an airport gate. A man is pulling a small suitcase and looking up at an electronic board. A woman nearby is checking some documents in her bag, and her luggage has a tag attached to it. At a counter, an employee is talking with another passenger. An airplane is visible through the windows, so the travelers may be waiting to board.",
  tips: ["Nói at an airport gate, not in an airport gate; giới từ đúng làm câu tự nhiên hơn.", "Có thể kết thúc bằng suy đoán may be waiting to board, nhưng tránh đoán điểm đến hoặc giờ bay không nhìn thấy."]
},
{
  id: "toeic-s2-007",
  part: "s2",
  scene: `Một công viên vào buổi sáng. Trên lối đi lát gạch, một người đang chạy bộ với tai nghe và đồng hồ thể thao. Gần đó, một nhân viên làm vườn cúi xuống tưới hàng hoa ven đường. Ở hậu cảnh, hai người lớn tuổi ngồi trên ghế gỗ trò chuyện, còn một người khác dắt chó đi dọc bãi cỏ. Cây cao tạo bóng mát và vài chiếc ghế trống được đặt dọc lối đi.`,
  sample: "This photograph shows a peaceful park in the morning. A person is jogging along a paved path while wearing headphones. Nearby, a gardener is watering flowers beside the walkway. Two older adults are sitting on a bench in the background, and another visitor is walking a dog. The park looks well maintained, and people seem to be enjoying different outdoor activities.",
  tips: ["Từ paved path là lối đi lát cứng; dùng nearby và in the background để chuyển vị trí rõ ràng.", "Dùng well maintained để mô tả công viên được chăm sóc tốt; luyện âm cuối của maintained và activities."]
},
{
  id: "toeic-s2-008",
  part: "s2",
  scene: `Ảnh chụp trong phòng họp công ty. Một người thuyết trình đứng cạnh màn hình lớn, trên màn hình có biểu đồ cột và tiêu đề ngắn. Bốn đồng nghiệp ngồi quanh bàn dài, một người đang giơ tay phát biểu và người khác nhìn vào máy tính xách tay. Trên bàn có sổ ghi chép, cốc cà phê và dây kết nối máy chiếu. Cửa kính phía sau cho thấy một hành lang sáng.`,
  sample: "This picture shows a business meeting in progress. A presenter is standing next to a large screen with a bar chart on it. Four colleagues are seated around a long table; one person is raising a hand, and another is looking at a laptop. There are notebooks and coffee cups on the table. They are likely discussing the information shown in the presentation.",
  tips: ["Nói a meeting in progress để cho biết cuộc họp đang diễn ra; dùng raising a hand cho người đang giơ tay.", "Không đọc từng vật nhỏ; chọn người, hành động chính và một chi tiết nền để dành thời gian cho câu hoàn chỉnh."]
},
{
  id: "toeic-s3-001",
  part: "s3",
  context: "A marketing firm is doing research on weekend shopping habits, and you have agreed to answer a few questions about yourself.",
  questions: [
    "How often do you go shopping for clothes?",
    "What kind of shops do you usually visit?",
    "Some people enjoy shopping, while others see it as a chore. Which do you prefer, and why?"
  ],
  samples: [
    "About twice a month, usually on a Saturday afternoon. I buy most of my clothes at the end of each season, when the prices drop and the sales start, so I save quite a lot of money.",
    "I mostly go to a large shopping mall near my apartment. It has several department stores and a food court, so I can finish everything in one trip and save a lot of time.",
    "I prefer shopping, as long as I am not in a hurry. Walking around a mall helps me relax after a busy week, and I often find things I was not planning to buy. My brother, on the other hand, does all his shopping online in ten minutes, so we hardly ever go together, even at the weekend, unless the weather is really bad."
  ],
  tips: [
    "Câu hỏi 1–2 chỉ có 15 giây: trả lời thẳng vào ý rồi thêm một chi tiết ngắn, đừng mở đầu bằng Well, let me think… vì sẽ mất hết thời gian.",
    "Câu thứ ba là câu so sánh, hãy dùng cấu trúc Some people prefer …, but I … và nêu một lý do cụ thể; đó là cách nhanh nhất để có đủ 60–75 từ.",
    "Cụm hay dùng: go shopping, do the shopping, window shopping (ngắm đồ mà không mua), it depends on, as long as, on the other hand."
  ],
  tags: ["shopping"]
},
{
  id: "toeic-s3-002",
  part: "s3",
  context: "A travel agency is asking its customers about their holiday plans. You are answering as a customer who has just returned from a trip.",
  questions: [
    "Where did you go on your last holiday?",
    "How did you travel there?",
    "Many people now book their trips online instead of using a travel agent. Would you recommend booking online to a friend, and why?"
  ],
  samples: [
    "I went to Da Nang with two friends last April. We stayed there for four nights in a small hotel right next to the beach, and the weather was perfect for swimming.",
    "We flew there from Ho Chi Minh City. The flight took about an hour and a half, and then we took a taxi from the airport straight to the hotel, so we arrived before lunch.",
    "Yes, I would definitely recommend it to a friend, as long as the website is well known. Booking online is usually a lot cheaper, and I can compare prices in a few minutes instead of visiting several agencies. However, my advice is to read the reviews carefully, because a cheap room online is sometimes far from the city centre and difficult to reach."
  ],
  tips: [
    "Dùng thì quá khứ đơn cho hai câu đầu: went, stayed, flew, took — người Việt hay nhầm với hiện tại hoàn thành khi kể chuyện đã kết thúc.",
    "Câu thứ ba cần nêu quan điểm rõ ràng ngay từ đầu: Yes, I would recommend it, as long as …; sau đó thêm một nhượng bộ nhỏ bằng However để câu trả lời tự nhiên hơn.",
    "Chú ý giới từ: fly to, arrive in (thành phố), stay at a hotel, next to the beach."
  ],
  tags: ["travel"]
},
{
  id: "toeic-s3-003",
  part: "s3",
  context: "A sports centre is collecting opinions from its members about a new fitness programme. You are one of the members being interviewed.",
  questions: [
    "Which sport do you play most often?",
    "How much time each week do you spend exercising?",
    "Your sports centre is planning a new running club. What would you suggest to make the club successful?"
  ],
  samples: [
    "I play badminton most often, usually twice a week with some colleagues from my office. We book a court near the office and play for about two hours on Tuesday evenings.",
    "About five hours a week, I would say. I play badminton on Tuesdays and Thursdays, and I go swimming at the weekend, normally on Sunday morning when the pool is quite quiet.",
    "I would suggest three things. First, offer sessions early in the morning and after work, because most members are busy during the day. Second, organise a short group run every Saturday so beginners do not feel alone. Finally, keep the first month's fee low to attract new members and make the club popular. I think these ideas would help the club grow quickly."
  ],
  tips: [
    "Câu thứ ba cho bạn khoảng 30 giây, nên chia rõ ba ý bằng First, Second, Finally — người chấm nghe được cấu trúc ngay cả khi bạn nói hơi nhanh.",
    "Đừng dịch từng từ từ tiếng Việt sang; học sẵn cụm: go swimming, play badminton, work out, keep fit, take part in.",
    "Lỗi hay gặp: nói spend time to exercise. Đúng là spend time exercising hoặc spend time on exercise."
  ],
  tags: ["sports"]
},
{
  id: "toeic-s3-004",
  part: "s3",
  context: "A software company is studying how people use technology at work. You are talking to a researcher about your own experience.",
  questions: [
    "What device do you use most at work?",
    "How often do you check your work messages outside office hours?",
    "Some companies are allowing employees to bring their own devices to work. What is your opinion of this idea?"
  ],
  samples: [
    "I use my work laptop for most of the day. When I am away from my desk, I use my phone to read messages and check the calendar.",
    "Usually once in the evening, just to make sure there is nothing urgent. I try not to reply after nine o'clock, unless it is a real emergency that cannot wait until the next morning.",
    "In my opinion, it can work well if the company is careful. Staff are often faster with their own devices, but the company must protect its data. I would support the idea only with a clear security policy and a limit on what can be stored on a personal phone, so that nobody loses information. I would also ask for training on the new system."
  ],
  tips: [
    "Với câu hỏi opinion, mở đầu bằng In my opinion hoặc I think … để người nghe biết ngay lập trường của bạn.",
    "Câu trả lời tốt thường có hai mặt: nêu lợi ích trước, sau đó thêm một điều kiện bằng if hoặc only if — điều này thể hiện tư duy cân bằng mà giám khảo tìm kiếm.",
    "Cụm nên dùng: work remotely, bring your own device, security policy, keep in touch with the team."
  ],
  tags: ["technology", "work"]
},
{
  id: "toeic-s3-005",
  part: "s3",
  context: "A restaurant is asking its customers for feedback on a new lunch menu. You are answering a short phone survey after eating there.",
  questions: [
    "How often do you eat lunch at restaurants?",
    "What do you usually look at when you choose a restaurant?",
    "The restaurant is thinking of adding more vegetarian dishes. What would you recommend, and why?"
  ],
  samples: [
    "Two or three times a week, usually near my office. I do not have much time at lunchtime, so I normally choose a place within walking distance and eat quickly before going back.",
    "Price and location come first for me. After that I check the online reviews, especially the comments about the service and the waiting time, because I hate waiting for a table.",
    "I think that is a good idea. I would recommend adding two or three simple dishes, such as a vegetable curry or a mushroom pasta, rather than changing the whole menu. Many people today eat less meat, and a small choice of tasty vegetarian food would bring in new customers without costing the restaurant much money. They could also label the dishes clearly on the menu."
  ],
  tips: [
    "Câu ba dài 30 giây: hãy đưa ra một lời khuyên cụ thể (thêm vài món, không đổi cả menu) kèm lý do — giám khảo thích chi tiết hơn ý chung chung.",
    "Học cụm chỉ đồ ăn: main course, side dish, vegetarian, mild and spicy, set menu; tránh nói food is delicious cho mọi món.",
    "Nói về giá dùng reasonable và affordable, đừng dùng cheap vì cheap có thể mang nghĩa chê bai."
  ],
  tags: ["food"]
},
{
  id: "toeic-s3-006",
  part: "s3",
  context: "A manager is asking employees about working from home. You are talking to a colleague who is collecting opinions for the report.",
  questions: [
    "How many days a week do you work from home?",
    "What do you like most about working from home?",
    "Some managers believe that teams work better when everyone is in the office together. How would you respond to that view?"
  ],
  samples: [
    "Two days a week, usually Tuesday and Friday. My team comes to the office on the other three days, so we still meet face to face regularly and talk about our work.",
    "The time I save on travelling is the best part. I spend almost an hour and a half on the road every day, so working from home gives me time to exercise.",
    "I understand the point, but I do not fully agree. In my team, we keep a short online meeting every morning, so we still know what everyone is doing and we can ask questions immediately. In fact, our last report was finished on time, and nobody complained about the result. I think what matters is clear communication and trust, not where people sit."
  ],
  tips: [
    "Câu ba là câu phản biện: hãy công nhận ý người khác trước (I understand the point, but …) rồi mới đưa lý do — cách này lịch sự và chuyên nghiệp hơn nói thẳng I disagree.",
    "Dùng I do not fully agree thay vì I do not agree; sắc thái mềm hơn và tự nhiên hơn trong tiếng Anh công sở.",
    "Chuẩn bị sẵn từ vựng: commute (đi lại), flexible working hours, stay focused, fewer distractions."
  ],
  tags: ["remote work"]
},
{
  id: "toeic-s4-001",
  part: "s4",
  info: `Grandview Hotel — Spring Marketing Workshop
Date: Thursday, April 18
Registration: 8:30 a.m. | Workshop: 9:00 a.m. to 12:30 p.m.
Location: Conference Room B, second floor

Agenda
9:00  Opening remarks — Ms. Laura Kim, Marketing Director
9:20  Session 1: Understanding your customers
10:30  Coffee break
10:50  Session 2: Social media on a small budget
12:00  Questions and answers
12:30 Lunch is provided in the Garden Room

Please bring your name badge. Parking is free for participants.`,
  questions: [
    "What time does the workshop begin?",
    "Where will the lunch take place?",
    "Please tell me the time and the topic of each session, and the length of the coffee break."
  ],
  samples: [
    "The workshop begins at nine o'clock in the morning. Registration opens half an hour earlier, at half past eight, and it takes only a few minutes to finish.",
    "Lunch will be served in the Garden Room. It starts at half past twelve, right after the question and answer session ends at twelve thirty, so nobody has to wait for a table.",
    "There are two sessions. The first one is at twenty past nine and it is about understanding your customers. The second one is at ten to eleven, and it covers social media on a small budget. The coffee break is twenty minutes long, from half past ten to ten to eleven, which is enough for a quick cup of coffee as well."
  ],
  tips: [
    "Trước khi trả lời, gạch chân đúng ba thông tin giám khảo hỏi: giờ, địa điểm, tên topic — đừng đọc lại cả bảng.",
    "Câu ba phải gồm đủ các mục: giờ + chủ đề của từng session, và độ dài giờ nghỉ; nói theo thứ tự thời gian để người nghe dễ theo dõi.",
    "Luyện đọc số giờ kiểu Anh: 9:20 là twenty past nine, 10:50 là ten to eleven; và phân biệt half past eight với half past twelve."
  ],
  tags: ["conference"]
},
{
  id: "toeic-s4-002",
  part: "s4",
  info: `Northbridge Company — Job Interview Schedule
Candidate: Mr. Daniel Pham
Position: Backend Developer

10:00 a.m.  Welcome and company introduction (HR, Meeting Room 1)
10:20 a.m.  Technical interview (Mr. Robert Hayes, Technical Lead)
11:15 a.m.  Written test (45 minutes, Computer Lab 2)
12:00 p.m.  Lunch with the team (staff cafeteria)
1:00 p.m.   Meeting with the Engineering Manager

Please bring a passport or ID card and a copy of your CV.`,
  questions: [
    "Who will the candidate meet at ten twenty?",
    "Where will he take the written test?",
    "Please tell me what time each part of the interview starts and ends, and where each one takes place."
  ],
  samples: [
    "At twenty past ten he will meet Mr. Robert Hayes, the technical lead. They have a technical interview together, and it starts right after the short welcome session ends at ten o'clock.",
    "In Computer Lab 2. The test lasts forty-five minutes, and he should bring his passport or ID card with him, as well as a copy of his CV.",
    "The day starts at ten with a welcome session in Meeting Room 1. The technical interview begins at twenty past ten, also with the technical lead. At a quarter past eleven he moves to Computer Lab 2 for the written test, which finishes at noon. After that there is lunch in the staff cafeteria, and at one o'clock he meets the engineering manager."
  ],
  tips: [
    "Câu ba cần liên kết các mốc giờ bằng after that và at …; đây là cách nối tự nhiên thay vì chỉ liệt kê giờ rời rạc.",
    "Học cách nói 11:15: a quarter past eleven; 12:00: twelve o'clock hoặc noon; 1:00 p.m.: one o'clock in the afternoon.",
    "Khi được hỏi where, trả lời địa điểm cụ thể (phòng, tầng) chứ không chỉ nói in the building."
  ],
  tags: ["interview"]
},
{
  id: "toeic-s4-003",
  part: "s4",
  info: `Harbour City Walking Tour — Saturday Programme
Meeting point: City Hall main entrance, 8:45 a.m.
Tour starts: 9:00 a.m. sharp

9:00 – 10:00  Old Market and the riverside bridge
10:15 – 11:30  City Museum (guided visit, 75 minutes)
11:30 – 12:30  Free time for lunch (not included)
12:30 – 1:30  Central Park and the clock tower
1:30            Tour ends at the souvenir shop

Tour guide: Mr. Henry Cole | Group size: 10 to 15 people`,
  questions: [
    "When should we arrive at the meeting point?",
    "How long can we spend at the museum?",
    "Could you tell me the times and places of each stop, and what the tour includes?"
  ],
  samples: [
    "You should arrive at a quarter to nine, which is fifteen minutes before the tour starts. The tour leaves from the main entrance at nine o'clock sharp, so please do not be late.",
    "You can spend seventy-five minutes there, from a quarter past ten to half past eleven. The guide will show you the main rooms, so you should have enough time for the whole visit.",
    "The tour has four parts. It begins at the Old Market and the riverside bridge, and then we visit the City Museum for an hour and a quarter. After that you have an hour of free time for lunch, which is not included in the price. The last stop is Central Park and the clock tower, and the tour finishes at the souvenir shop at half past one."
  ],
  tips: [
    "Câu ba nên giới thiệu tổng số phần của chuyến đi trước (The tour has four parts) rồi mới kể từng cái — người nghe nắm bố cục ngay.",
    "Chú ý phân biệt included và not included; trong tình huống du lịch, nói rõ cái gì không bao gồm là điểm cộng lớn.",
    "Luyện cụm chỉ thời lượng: for an hour and a quarter, an hour and a half, forty-five minutes; và cụm meet at, leave at, end at."
  ],
  tags: ["tourism"]
},
{
  id: "toeic-s4-004",
  part: "s4",
  info: `Staff Training Programme — First Week
Monday, 3 June
9:00 – 10:30  New employee handbook (Room 105, trainer: Ms. Anne Lee)
11:00 – 12:00 IT systems and email setup (Computer Lab 1)

Tuesday, 4 June
9:00 – 12:00  Health and safety rules (Main Hall)
1:30 – 3:00 p.m.  Customer service standards (Room 210)

Wednesday, 5 June
9:00 – 11:00  Team meeting with your manager
11:15 – 12:00  Final quiz (20 questions, pass mark 80%)
Training ends at 12:00.`,
  questions: [
    "What time does the training start on the first day?",
    "Which room will the participants use for the customer service session?",
    "Please tell me the time and topic of each training session, and when the training ends."
  ],
  samples: [
    "On the first day it starts at nine o'clock in the morning, with the new employee handbook. The trainer is Ms. Anne Lee, and the room is Room 105.",
    "They will use Room 210 for that session. It is on Tuesday afternoon, from half past one to three o'clock, and it is about the customer service standards.",
    "The training begins on Monday at nine with the employee handbook, and at eleven the participants move to the computer lab to set up the IT systems. On Tuesday morning they learn the health and safety rules in the main hall, and in the afternoon they study customer service standards. On the last day there is a team meeting at nine and a final quiz at a quarter past eleven. The training ends at twelve."
  ],
  tips: [
    "Khi có nhiều ngày, hãy mở đầu bằng ngày (On Monday, On Tuesday, On the last day) rồi mới nói giờ và nội dung — đây là cách giữ mạch cho cả người nói và người nghe.",
    "Câu ba dài 30 giây nên chọn những ý chính; không cần đọc lại mọi chi tiết, chỉ cần giờ, chủ đề và thời điểm kết thúc.",
    "Từ vựng hay gặp: handbook, session, trainer, sign up for a course, pass mark, quiz."
  ],
  tags: ["training"]
},
{
  id: "toeic-s4-005",
  part: "s4",
  info: `Bright Print Shop — Price List (per 100 copies)
Black and white A4 pages        $8.00
Colour A4 pages                 $25.00
A3 posters                      $40.00
Binding (per copy)              $1.50

Delivery: free within the city, next working day
Large orders (over 500 copies): 10% discount
Rush service (same day): extra $15.00`,
  questions: [
    "How much do a hundred colour pages cost?",
    "When can we receive our order if we live in the city?",
    "Could you tell me the prices of the main services, and explain the delivery and discount options?"
  ],
  samples: [
    "A hundred colour A4 pages cost twenty-five dollars. If you order more than five hundred copies, you get a ten percent discount on that price, which is a good deal for us.",
    "You can receive it on the next working day, and delivery inside the city is free. If you need it on the same day, there is a rush service.",
    "Black and white A4 pages are eight dollars per hundred, and colour pages are twenty-five. Posters in A3 size cost forty dollars, and binding is one dollar fifty for each copy. Delivery is free in the city and arrives the next working day, while orders over five hundred copies get a ten percent discount, which is worth considering for a big order."
  ],
  tips: [
    "Câu ba nên dùng cấu trúc so sánh: cheaper than, twice as much as, per hundred — nhờ đó người nghe hiểu được chênh lệch giá mà không cần nhớ từng con số.",
    "Đọc số tiền rõ ràng: twenty-five dollars, one dollar fifty, ten percent; đừng đọc kiểu Việt hoá twenty-five đô.",
    "Cụm hữu ích: per copy, per hundred, price list, delivery charge, bulk order, discount on large orders."
  ],
  tags: ["price list", "shopping"]
},
{
  id: "toeic-s4-006",
  part: "s4",
  info: `Online Meeting Instructions — Project Update
Date: Monday, 20 May | Time: 2:00 to 3:00 p.m. (Vietnam time)

Who should attend: team leaders and project members
Platform: video call link sent by email one day before
Agenda: progress report, budget review, next steps

Before the meeting
- Send your weekly report to the project manager by Friday, 5:00 p.m.
- Test your camera and microphone 10 minutes early
During the meeting
- Mute your microphone when you are not speaking
- Use the chat for questions
The minutes will be sent by email on Wednesday.`,
  questions: [
    "When exactly will the meeting take place?",
    "What should participants send to the project manager, and by when?",
    "Please tell me what the participants must do before the meeting, and the rules they should follow during it."
  ],
  samples: [
    "The meeting is on Monday, the twentieth of May, from two to three in the afternoon, Vietnam time. The video call link will be sent to everyone by email one day before.",
    "They should send their weekly report to the project manager by five o'clock on Friday afternoon. After that, they have the weekend to prepare, so nobody should leave it until Monday morning.",
    "Before the meeting, each person must send the weekly report on Friday, and they should also test the camera and microphone ten minutes early. During the meeting, they must mute the microphone when they are not speaking, and use the chat to ask questions instead of interrupting. The minutes will be sent to everyone by email on Wednesday, so that the team can follow up."
  ],
  tips: [
    "Câu hỏi dạng tóm tắt nhiều mục: hãy nhóm theo thời gian — before the meeting, during the meeting — rồi mới thêm chi tiết; cách này giúp bạn không bỏ sót ý.",
    "Luyện các động từ chỉ yêu cầu: must, should, have to, be supposed to; đừng dùng must cho lời khuyên nhẹ.",
    "Từ vựng họp trực tuyến: mute, unmute, chat box, agenda, minutes (biên bản họp), attendee, host."
  ],
  tags: ["meeting", "remote work"]
},
{
  id: "toeic-s5-001",
  part: "s5",
  prompt: "Some companies allow employees to work from home several days a week. Do you think this is a good policy? Give reasons and examples.",
  sample: `I believe working from home several days a week is a good policy for many employees. First, it saves commuting time. For example, a worker who spends an hour traveling each way can use that time to rest or prepare for the day. Second, people may focus better when they have a quiet place to work. At my previous company, our team completed reports more quickly on home-working days because there were fewer interruptions. Of course, remote work can make communication harder, so companies should set clear goals and arrange regular online meetings. Employees should also come to the office when a project needs close teamwork. Overall, a flexible schedule can improve both productivity and job satisfaction, as long as managers stay in touch with their teams.`,
  tips: [
    "Mở đầu bằng I believe… rồi nêu hai lý do riêng biệt; mỗi lý do nên có một ví dụ cụ thể thay vì chỉ lặp lại ý kiến.",
    "Dùng First và Second để người nghe theo kịp bố cục; phát âm rõ âm cuối trong saves, goals và teams.",
    "Đừng khẳng định làm ở nhà luôn tốt hơn; thêm một điều kiện như as long as để câu trả lời cân bằng và thực tế."
  ],
  tags: ["remote work", "workplace"]
},
{
  id: "toeic-s5-002",
  part: "s5",
  prompt: "Some people think companies should provide regular training for their employees. Do you agree or disagree? Explain your opinion with reasons and examples.",
  sample: `I agree that companies should provide regular training for their employees. To begin with, training helps people keep up with changes in their jobs. For instance, when our office introduced a new scheduling system, a short workshop helped everyone use it correctly and avoid mistakes. In addition, training can make employees feel more confident and motivated. They can learn a useful skill instead of having to solve every problem by trial and error. The sessions do not have to be expensive or take a whole day; a monthly online lesson or a short discussion with an experienced coworker can be enough. In conclusion, regular training benefits both the employee and the company because people work more effectively and are better prepared for new responsibilities.`,
  tips: [
    "Với câu hỏi agree/disagree, nói rõ lập trường ngay câu đầu để giám khảo không phải đoán ý.",
    "Học cụm To begin with và In addition để chuyển giữa hai lý do; sau mỗi lý do hãy đưa ví dụ có tình huống cụ thể.",
    "Không cần dùng từ vựng quá khó; dùng đúng động từ như introduce a system, attend a workshop và take responsibility sẽ tự nhiên hơn."
  ],
  tags: ["training", "career"]
},
{
  id: "toeic-s5-003",
  part: "s5",
  prompt: "Do you think using new technology at work usually makes employees more productive? Support your answer with reasons and examples.",
  sample: `In my opinion, new technology can make employees more productive when it solves a real problem. For example, my team started using a shared project board to track tasks. Before that, we exchanged many messages just to find out who was responsible for each step. Now everyone can see the owner and deadline in one place, so we spend less time checking progress. Technology can also automate repetitive work, giving employees more time to help customers or solve difficult issues. However, a new tool is not useful simply because it is modern. If it is confusing or does not work with existing systems, people may waste time learning it. Companies should provide basic training and ask employees for feedback. Overall, the right technology improves work, but good planning matters too.`,
  tips: [
    "Cụm when it solves a real problem giúp câu trả lời không tuyệt đối hoá công nghệ; hãy nêu một vấn đề trước và kết quả sau.",
    "Dùng before that/now để mô tả sự thay đổi rõ ràng, nhưng tránh phát âm lẫn productive và productivity.",
    "Kết bài bằng một điều kiện ngắn như good planning matters too để thể hiện cân nhắc cả mặt lợi và hạn chế."
  ],
  tags: ["technology", "productivity"]
},
{
  id: "toeic-s5-004",
  part: "s5",
  prompt: "Some people believe businesses should do more to reduce their impact on the environment, even if it increases costs. What is your opinion?",
  sample: `I believe businesses should take practical steps to reduce their impact on the environment, even if some costs increase at first. One reason is that reducing waste can save money over time. For example, an office that uses less paper and turns off unused equipment can lower its monthly expenses. Another reason is that customers increasingly care about how products are made. A company that explains its environmental efforts honestly may earn their trust and encourage them to return. However, businesses should choose changes that are measurable rather than making promises they cannot keep. They could start by tracking energy use and setting a realistic target for the next year. In short, protecting the environment is a responsibility, and sensible improvements can also support a company's long-term success.`,
  tips: [
    "Nêu cả lợi ích môi trường và một lợi ích thực tế cho doanh nghiệp để lập luận thuyết phục, không chỉ nói it is good.",
    "Dùng at first và over time để diễn tả chi phí ban đầu có thể khác với kết quả dài hạn.",
    "Phân biệt environment (môi trường) và environmental (thuộc về môi trường); chú ý âm tiết cuối khi nói environmental efforts."
  ],
  tags: ["environment", "business"]
},
{
  id: "toeic-s5-005",
  part: "s5",
  prompt: "Should schools spend more time teaching practical skills, such as communication and money management? Give reasons and examples.",
  sample: `I think schools should spend more time teaching practical skills alongside academic subjects. First, communication is important in almost every job. Students who practice explaining their ideas and listening to others may work better in a team later. For example, a class presentation can teach them how to organize information and answer questions politely. Second, basic money management helps young people make responsible choices. They should understand how to plan a budget and compare prices before they start earning their own income. These lessons do not need to replace subjects such as math or science; teachers can include practical examples in existing classes. To sum up, schools prepare students for adult life, and practical skills make that preparation more complete.`,
  tips: [
    "Dùng alongside để nói kỹ năng thực tế bổ sung chứ không thay thế môn học; điều này làm quan điểm cân bằng hơn.",
    "Nêu ví dụ học đường dễ hình dung như class presentation hoặc plan a budget, thay vì ví dụ quá dài.",
    "Ở câu kết, diễn đạt lại ý chính bằng từ khác; không cần lặp nguyên văn câu mở đầu."
  ],
  tags: ["education", "life skills"]
},
{
  id: "toeic-s5-006",
  part: "s5",
  prompt: "Do you think managers should ask employees for their opinions before making important decisions? Explain your view.",
  sample: `I think managers should ask employees for their opinions before making important decisions that affect their daily work. Employees often understand practical problems that may not be visible to senior leaders. For example, when my department changed its customer service process, the staff suggested moving one step to an earlier stage. This small change reduced repeated calls and made the process easier to follow. Asking for feedback can also help employees feel respected and more willing to support a decision. Still, managers cannot follow every suggestion, especially when there is a tight deadline. They should explain the final choice and the reasons behind it. In conclusion, listening to employees leads to better decisions, even though managers remain responsible for making the final call.`,
  tips: [
    "Dùng who may not be visible to… để giải thích vì sao nhân viên trực tiếp có thông tin hữu ích, thay vì chỉ nói they know more.",
    "Cụm Still và even though giúp thừa nhận giới hạn hợp lý mà không làm mất lập trường.",
    "Kể ví dụ theo thứ tự vấn đề → đề xuất → kết quả; dùng reduced repeated calls để nêu tác động cụ thể."
  ],
  tags: ["management", "teamwork"]
},
{
  id: "toeic-s5-007",
  part: "s5",
  prompt: "For work meetings, do you prefer meeting in person or meeting online? Give reasons and examples to support your preference.",
  sample: `I prefer meeting in person when a team needs to discuss a complicated issue. It is easier to notice whether people are confused, and team members can ask quick questions without waiting for someone to unmute. For example, my coworkers and I once planned a new service in a face-to-face workshop. We drew the steps on a whiteboard and agreed on the main tasks in about an hour. However, online meetings are more convenient when people only need to share a short update, especially if they work in different cities. Therefore, I do not think every meeting should be in person. My preference depends on the purpose: I choose a face-to-face discussion for planning, but an online call for a simple check-in.`,
  tips: [
    "Khi chọn một trong hai phương án, vẫn có thể thừa nhận phương án kia hữu ích trong trường hợp khác; nêu rõ điều kiện lựa chọn.",
    "Dùng for example để kể một trải nghiệm, và therefore để nối ví dụ với kết luận.",
    "Phân biệt meeting in person (gặp trực tiếp) với online meeting; đừng nói meet physically trong ngữ cảnh này."
  ],
  tags: ["meetings", "communication"]
},
{
  id: "toeic-s5-008",
  part: "s5",
  prompt: "Some employees spend their personal time learning skills for their careers. Do you think this is a good use of their free time?",
  sample: `I think learning a career-related skill in your free time can be worthwhile, as long as it does not leave you exhausted. Many fields change quickly, so learning a new tool can help employees take on different tasks. For example, a colleague of mine spent a few weekends studying spreadsheet skills and later used them to prepare reports more efficiently. This kind of learning can also build confidence because people see that they are able to improve. On the other hand, free time is important for rest and family, so employees should not feel that they must study every evening. A short, realistic plan is more sustainable than trying to learn everything at once. Overall, professional learning is valuable when people balance it with their well-being.`,
  tips: [
    "Dùng as long as để đưa điều kiện cân bằng; câu trả lời không nên biến việc học thêm thành nghĩa vụ phải làm mọi tối.",
    "Cụm take on different tasks và prepare reports more efficiently phù hợp tiếng Anh công sở và dễ tái sử dụng.",
    "Nêu ví dụ cá nhân ngắn, có kết quả cụ thể; tránh khẳng định một trải nghiệm chứng minh điều đó đúng với tất cả mọi người."
  ],
  tags: ["career", "learning"]
},
{
  id: "toeic-s5-009",
  part: "s5",
  prompt: "Would you prefer a flexible work schedule or fixed working hours? Explain your choice with reasons and examples.",
  sample: `I would prefer a flexible work schedule because it helps people plan their work around important responsibilities. For instance, an employee may start earlier to pick up a child in the afternoon, while still completing the same number of working hours. Flexibility can also help people avoid the busiest commuting times and arrive at work with more energy. However, a flexible schedule only works well when coworkers agree on times to communicate and attend important meetings. At my last job, our team had shared hours from ten to three, so everyone could arrange the rest of the day differently but still work together. In my view, clear expectations and fair results matter more than having every employee follow exactly the same timetable.`,
  tips: [
    "Nêu lựa chọn bằng I would prefer… và giải thích bằng ví dụ; dùng may để nói một tình huống có thể xảy ra.",
    "Dùng while still completing để cho thấy linh hoạt về giờ không đồng nghĩa giảm trách nhiệm.",
    "Học cụm shared hours (khung giờ cả nhóm cùng sẵn sàng) và commuting times; nói rõ điều kiện để lịch linh hoạt vận hành."
  ],
  tags: ["flexible schedule", "workplace"]
},
{
  id: "toeic-s5-010",
  part: "s5",
  prompt: "Do you think companies should use automated technology to answer simple customer questions? Why or why not?",
  sample: `I think companies can use automated technology to answer simple customer questions, but customers should be able to contact a person when they need more help. An automated system can quickly provide basic information, such as store hours or delivery status. This is convenient because customers do not have to wait for an employee to become available. It can also allow staff to spend more time solving unusual or complicated problems. However, an automated response may frustrate someone whose situation does not fit the standard choices. For example, a delayed order might need a personal explanation or a different solution. Companies should make the system easy to use and offer a clear way to speak with an employee. This balance can improve service without making it feel impersonal.`,
  tips: [
    "Mở đầu bằng quan điểm có điều kiện: automation hữu ích cho câu hỏi đơn giản, nhưng vẫn cần người xử lý tình huống đặc biệt.",
    "Dùng such as để đưa ví dụ ngắn; phân biệt basic information với complicated problems.",
    "Kết bài bằng hệ quả cho khách hàng, không chỉ nói công ty tiết kiệm thời gian; luyện nói rõ automated và impersonal."
  ],
  tags: ["technology", "customer service"]
},
{
  id: "toeic-w1-001",
  part: "w1",
  scene: `Trong kho hàng sáng sớm, một nhân viên đeo áo phao phản quang đang mang một chiếc hộp lớn đi theo lối đi giữa các kệ hàng hóa. Một tay cầm hộp, tay kia cuộn lại một cuộn băng keo dán trên kệ.`,
  words: ["carry", "box"],
  sample: "A warehouse worker is carrying a heavy box through the storage area.",
  tips: ["Carry nghĩa là mang hoặc vận chuyển; ở đây chia thành is carrying vì hành động đang diễn ra trong ảnh.", "Through (qua) dùng để chỉ di chuyển trong một khoảng không gian, chẳng hạn lối đi giữa các kệ hàng."],
  tags: ["workplace"]
},
{
  id: "toeic-w1-002",
  part: "w1",
  scene: `Trong văn phòng sáng sủa, một phụ nữ đang ngồi trên ghế văn phòng ngay bên cạnh cửa sổ lớn, cuốn một cuốn sách trong tay. Trên bàn trước cô có máy tính xách tay và một cốc cà phê.`,
  words: ["next to", "window"],
  sample: "A woman is sitting next to the window and reading a book at her desk.",
  tips: ["Next to nghĩa là 'bên cạnh', dùng để chỉ vị trí của người hoặc vật so với một đối tượng khác.", "Is sitting + V-ing mô tả hai hành động kèm nhau đang xảy ra trong khoảnh khắc chụp ảnh."],
  tags: ["workplace"]
},
{
  id: "toeic-w1-003",
  part: "w1",
  scene: `Một nhóm đồng nghiệp đang hội họp quanh bàn làm việc, thảo luận các bộ tài liệu đang sprawl trên bề mặt bàn. Một người đang chỉ vào bảng biểu in trên một tờ giấy lớn.`,
  words: ["discuss", "documents"],
  sample: "Several colleagues are discussing documents around a meeting table.",
  tips: ["Discuss (thảo luận) là động từ trực tiếp, không cần thêm about sau nó: nói discuss documents chứ không phải discuss about documents.", "Is discussing là thì hiện tại tiếp diễn, phù hợp cho ảnh đang diễn ra."],
  tags: ["workplace"]
},
{
  id: "toeic-w1-004",
  part: "w1",
  scene: `Một công viên vào thứ bảy buổi sáng, nhưng trời đang mưa to nên rất ít người dạo bước. Một vài người đang ngồi dưới máng che mưa trên ghế công viên, cầm áo ô trong tay.`,
  words: ["because", "rain"],
  sample: "Few people are walking in the park because it is raining.",
  tips: ["Because (bởi vì) nối phần lí do vào sau kết quả chính của câu; trong ví dụ, mưa là lý do ít người đi dạo.", "It is raining là cách nói về thời tiết mưa, không cần có chủ ngữ cụ thể nào."],
  tags: ["daily life"]
},
{
  id: "toeic-w1-005",
  part: "w1",
  scene: `Bên trong ga tàu, các hành khách đang đứng và ngồi trên sân plataform chờ chuyến tàu. Một chiếc vali lớn đặt cạnh một phụ nữ đang nhìn lên bảng thông tin lịch trình treo trên tường.`,
  words: ["wait", "train"],
  sample: "Passengers are waiting for a train on the platform.",
  tips: ["Wait for (chờ đợi ai hay cái gì) luôn đi kèm giới từ for, không được bỏ for.", "Platform là sân đón trong ga tàu hoặc sân bay, nơi hành khách chờ phương tiện."],
  tags: ["travel"]
},
{
  id: "toeic-w1-006",
  part: "w1",
  scene: `Trong phòng hội nghị, nhân viên đang dịch chuyển các bàn ghế gần nhau hơn để mọi người đều có thể nhìn thấy màn hình chiếu đầu phòng. Một người đang điều chỉnh máy chiếu gắn trên trần nhà.`,
  words: ["so that", "see"],
  sample: "They moved the tables closer together so that everyone can see the presentation screen.",
  tips: ["So that (để) dùng để chỉ mục đích của một hành động, sau đó phải đi một mệnh đề đầy đủ có chủ ngữ và động từ.", "Can see (có thể thấy) thể hiện khả năng nhìn thấy nhờ bàn ghế được sắp xếp lại."],
  tags: ["workplace"]
},
{
  id: "toeic-w1-007",
  part: "w1",
  scene: `Trong một cửa hàng quần áo, ba nhân viên bán hàng mặc đồng phục màu xanh đang hướng dẫn khách hàng chọn sản phẩm. Các kệ hàng được sắp xếp ngăn nắp ở hai bên lối đi rộng.`,
  words: ["wear", "uniform"],
  sample: "Store employees wearing blue uniforms are helping customers find items.",
  tips: ["Wearing blue uniforms là cụm định ngữ dùng V-ing để mô tả người đang mặc gì trong ảnh.", "Help customers find items — động từ help sau đó có thể dùng nguyên thể infinitive không cần to (find thay vì to find)."],
  tags: ["shopping"]
},
{
  id: "toeic-w1-008",
  part: "w1",
  scene: `Trong phòng hội nghị công ty, sáu đồng nghiệp đang nhìn lên một màn hình lớn treo trên tường, trên màn hình đang hiển thị bảng biểu doanh thu. Một người đang chỉ vào màn hình bằng bút chỉ điểm.`,
  words: ["look at", "screen"],
  sample: "The team is looking at a large screen mounted on the conference-room wall.",
  tips: ["Look at (nhìn vào) dùng khi người ta tập trung nhìn vào một đối tượng, khác với watch (xem sự kiện diễn biến theo thời gian).", "Mounted on (được gắn trên) là cụm phân từ quá khứ dùng như tính từ để mô tả màn hình được cố định trên tường."],
  tags: ["workplace"]
},
{
  id: "toeic-w1-009",
  part: "w1",
  scene: `Trong một quán cà phê vào giờ cao điểm, hàng khách đang xếp hàng chờ thanh toán tại quầy. Một nhân viên đang pha đồ uống phía sau quầy, và các ly cà phê được sắp xếp trên kệ bên cạnh.`,
  words: ["stand", "line"],
  sample: "Customers are standing in line at the coffee shop counter.",
  tips: ["Stand in line (xếp hàng) là cụm cố định rất hay xuất hiện trong ngữ cảnh mua sắm và dịch vụ.", "Counter là quầy thanh toán hoặc phục vụ trong nhà hàng, quán cà phê và khách sạn."],
  tags: ["daily life"]
},
{
  id: "toeic-w1-010",
  part: "w1",
  scene: `Một nhân viên bảo vệ đang đứng ngay bên cổng vào tòa văn phòng, đang mở cửa cho các nhân viên đi vào làm việc vào sáng sớm. Một người đang đi vào cầm theo một chiếc túi xách.`,
  words: ["open", "door"],
  sample: "A security guard is opening the door for workers entering the office building.",
  tips: ["Open the door for somebody (mở cửa cho ai) thể hiện sự lịch sự và hỗ trợ người khác vào hoặc ra một không gian.", "Entering là dạng V-ing của enter, dùng sau giới từ for trong ví dụ này."],
  tags: ["workplace"]
},
{
  id: "toeic-w1-011",
  part: "w1",
  scene: `Một tài xế giao hàng đang lái một chiếc xe tải lớn vào cửa vào của kho hàng vào thời điểm sớm sáng. Xe tải đang chở nhiều hàng hóa đóng kiện phía sau cabin.`,
  words: ["drive", "truck"],
  sample: "A delivery driver is driving a truck toward the warehouse entrance.",
  tips: ["Drive (lái xe) ở đây chia thành is driving vì hành động đang diễn ra trong ảnh; không được thay bằng từ đồng nghĩa như park.", "Truck là xe tải; delivery truck là xe giao hàng dùng trong thương mại và logistics."],
  tags: ["transportation"]
},
{
  id: "toeic-w1-012",
  part: "w1",
  scene: `Nhân viên văn phòng đang ăn trưa cùng nhau trên một bàn ngoài trời sau tòa nhà công ty. Trên bàn có các hộp thức ăn và chai nước uống, mọi người vui vẻ chuyện chuyện.`,
  words: ["eat", "lunch"],
  sample: "Coworkers are eating lunch together at an outdoor table near the office.",
  tips: ["Eat lunch (ăn trưa) là cụm động từ thường dùng trong ngữ cảnh làm việc; có thể dùng have lunch thay thế với nghĩa tương tự.", "Coworkers là đồng nghiệp làm cùng một công ty hoặc phòng ban."],
  tags: ["workplace"]
},
{
  id: "toeic-w1-013",
  part: "w1",
  scene: `Một nhân viên kho đang xếp các hộp vừa đóng gói lên kệ trong kho hàng. Ít số kệ khác đã đầy hàng hóa, còn vài kệ còn trống chờ đặt hàng mới.`,
  words: ["put", "shelf"],
  sample: "A staff member is putting boxes on a shelf in the storage room.",
  tips: ["Put something on a shelf (đặt thứ gì đó lên kệ) — từ put cho sẵn chia thành putting sau động từ is trong thì hiện tại tiếp diễn.", "Storage room là phòng kho, nơi lưu giữ hàng hóa và vật dụng văn phòng của một công ty."],
  tags: ["workplace"]
},
{
  id: "toeic-w1-014",
  part: "w1",
  scene: `Trong một xưởng sản xuất, một kỹ sư đang sửa chữa một chiếc máy in lớn. Bộ công cụ đang đeo trên eo anh ta, và một trợ lý đang quan sát từ một khoảng cách.`,
  words: ["repair", "machine"],
  sample: "A technician is repairing a large machine inside the factory.",
  tips: ["Repair (sửa chữa) dùng cho máy móc hoặc thiết bị hỏng hóc; dạng chia là repairing sau động từ is.", "Machine là máy móc, thiết bị; factory là nhà máy hoặc xưởng sản xuất."],
  tags: ["workplace"]
},
{
  id: "toeic-w1-015",
  part: "w1",
  scene: `Công viên vào thứ bảy buổi nắng, nhiều người đang dắt chó đi dạo trên lối đi bên bờ hồ, còn trẻ con đang chơi bóng trên bãi cỏ gần đó.`,
  words: ["walk", "dog"],
  sample: "People are walking their dogs in the park on a sunny Saturday morning.",
  tips: ["Walk your dog (dắt chó đi dạo) là cụm cố định; walking sau People are là thì hiện tại tiếp diễn mô tả ảnh đang diễn ra.", "Park là công viên, nơi mọi người tập thể dục, dắt chó và giải trí ngoài trời."],
  tags: ["daily life"]
},
{
  id: "toeic-w1-016",
  part: "w1",
  scene: `Một người đàn ông đang đứng gần thang máy trong tòa văn phòng, đang đàm thoại qua điện thoại di động. Anh ta mặc vest và cầm một chiếc vali nhỏ trong tay bên cạnh.`,
  words: ["talk", "phone"],
  sample: "A man is talking on his phone while standing near the elevator.",
  tips: ["Talk on the phone (nói điện thoại) luôn dùng giới từ on trước phone, không dùng 'in the phone'.", "Elevator là thang máy, thường thấy trong tòa nhà văn phòng có nhiều tầng."],
  tags: ["workplace"]
},
{
  id: "toeic-w1-017",
  part: "w1",
  scene: `Một người doanh nhân mặc áo vest đang đứng bên đường, đang nhìn đồng hồ trên cổ tay trong khi chờ chiếc xe taxi. Một chiếc ô tô đang chạy đi gần đó trên đường.`,
  words: ["check", "watch"],
  sample: "A businessman is checking his watch while waiting for a taxi.",
  tips: ["Check his watch (nhìn đồng hồ) thường diễn tả việc kiểm tra thời gian vì đang chờ một người hoặc một phương tiện.", "Wait for a taxi (chờ taxi) dùng giới từ for; taxi là phương tiện du lịch và di chuyển ngắn hạn trong thành phố."],
  tags: ["daily life"]
},
{
  id: "toeic-w1-018",
  part: "w1",
  scene: `Trong thư viện, một học sinh đang ngồi trước bàn gỗ, đang viết chép vào cuốn sổ tay. Các kệ sách cao từ sàn đến trần nằm xung quanh và đầy cuốn sách tham khảo.`,
  words: ["write", "notebook"],
  sample: "A student is writing in a notebook at a library desk.",
  tips: ["Write in a notebook (viết vào sổ tay) dùng giới từ in trước notebook, không dùng 'on'.", "Library desk là bàn học trong thư viện; notebook là sổ tay ghi chép nhỏ, khác với cuốn sách in ấn."],
  tags: ["education"]
},
{
  id: "toeic-w1-019",
  part: "w1",
  scene: `Một nhân viên giao hàng đang đi xe đạp trên một đường phố đông đúc trong thành phố. Anh ta đeo mũ bảo hiểm và có một chiếc túi hàng treo trên xe đạp.`,
  words: ["ride", "bicycle"],
  sample: "A delivery worker is riding a bicycle down a busy city street.",
  tips: ["Ride a bicycle (đi xe đạp) dùng động từ ride cho xe đạp, máy xe và xe ngựa; driving chỉ dùng cho ô tô và xe máy có động cơ.", "Busy city street là đường phố trong thành phố đông người và xe cộ, thường có nhiều người đi bộ và phương tiện."],
  tags: ["transportation"]
},
{
  id: "toeic-w1-020",
  part: "w1",
  scene: `Một nhân viên phục vụ nhà hàng đang lau bàn sau khi khách hàng rời đi. Bàn đặt trong phòng ăn có cửa sổ lớn, và vài ghế đang được sắp xếp lại cho khách tiếp theo.`,
  words: ["clean", "table"],
  sample: "A waiter is cleaning a table after customers leave the restaurant.",
  tips: ["Clean a table (lau bàn) là công việc thường đối với nhân viên phục vụ sau mỗi lượt khách ăn xong.", "After customers leave (sau khi khách rời đi) — động từ leave chia thì quá khứ đơn trong mệnh đề thời gian sau after."],
  tags: ["daily life"]
},
{
  id: "toeic-w2-001",
  part: "w2",
  email: `From: Ms. Laura Chen, Office Manager
To: All Staff
Subject: Team Lunch Next Friday

Dear Team,

We are planning a team lunch next Friday to welcome our new marketing assistant. I would like to reserve a table at a nearby restaurant, but I need a few details before I make the booking.

Could you please reply by Wednesday afternoon?

Best regards,
Laura Chen
Office Manager`,
  task: "Respond to the email. In your response, give two pieces of information and ask one question.",
  sample: `Dear Ms. Chen,

Thank you for organizing the team lunch next Friday. I would be happy to join, and I prefer a restaurant within walking distance of our office so we can return to work easily. I am available from 12:00 p.m. to 1:30 p.m. on that day.

Could you please let me know whether the company will cover the cost of the meal? If so, I would also like to know if there is a price limit for each person.

Thank you for your help. I look forward to the event.

Best regards,
Minh Tran`,
  tips: [
    "Mở đầu bằng lời cảm ơn ngắn và trả lời đúng đủ yêu cầu trong task; nếu đề yêu cầu cho hai thông tin và hỏi một câu, hãy đánh dấu rõ từng ý để không bị trừ điểm.",
    "Dùng thì hiện tại đơn và can/would để trả lời lịch sự: I am available…, Could you please let me know…; tránh viết quá thân mật với cấp trên hoặc quản lý.",
    "Kết thư nên có câu chốt như I look forward to… và ký tên đầy đủ; người Việt hay quên lời chào cuối (Best regards/Sincerely) trong email công sở."
  ],
  tags: ["workplace", "event"]
},
{
  id: "toeic-w2-002",
  part: "w2",
  email: `From: Mr. David Park, Purchasing Department
To: Sales Representative, Bright Office Supplies
Subject: Question About Our Recent Order

Dear Sales Representative,

We received order #4582 yesterday, but there seems to be an issue with the delivery. We ordered 20 packs of printer paper and 10 black ink cartridges, but the shipment included only 15 packs of paper.

Please let me know how this can be resolved.

Sincerely,
David Park
Purchasing Department`,
  task: "Respond as the sales representative. In your response, apologize, explain what you will do, and ask one question.",
  sample: `Dear Mr. Park,

Thank you for informing us about the issue with order #4582. I sincerely apologize for the inconvenience caused by the missing five packs of printer paper.

I have checked our shipping records, and I will arrange to send the remaining five packs to your office tomorrow by express delivery at no extra cost. I will also send you a tracking number as soon as the package leaves our warehouse.

Could you please confirm that the delivery address on file is still correct? Once I receive your confirmation, I will make sure the shipment is processed immediately.

Sincerely,
Anna Lee
Sales Representative
Bright Office Supplies`,
  tips: [
    "Với email khiếu nại/thiếu hàng, hãy xin lỗi rõ ràng ngay đầu (I sincerely apologize for…) rồi nêu hành động khắc phục cụ thể và thời gian thực hiện.",
    "Task yêu cầu hỏi một câu: đặt câu hỏi có mục đích (xác nhận địa chỉ, thời gian nhận hàng) thay vì câu hỏi chung chung để thể hiện bạn đang xử lý vấn đề.",
    "Tránh đổ lỗi cho khách hàng; dùng giọng điệu chuyên nghiệp, tích cực: I will arrange…, at no extra cost…, as soon as…"
  ],
  tags: ["supplier", "order"]
},
{
  id: "toeic-w2-003",
  part: "w2",
  email: `From: Ms. Karen Smith, Customer Service Manager
To: Customer
Subject: Your Recent Stay at Riverside Hotel

Dear Guest,

Thank you for staying at Riverside Hotel last weekend. We noticed that you checked out earlier than planned, and we hope everything was satisfactory during your visit.

If you have a moment, we would appreciate your feedback about your stay.

Kind regards,
Karen Smith
Customer Service Manager`,
  task: "Respond to the email. In your response, describe one problem you experienced and make one request.",
  sample: `Dear Ms. Smith,

Thank you for contacting me about my recent stay at Riverside Hotel. I enjoyed the convenient location, but I experienced a problem with the air conditioner in my room. It made a loud noise during the night, which made it difficult for me to sleep, so I decided to check out early.

I would appreciate it if you could review this issue with your maintenance team to prevent it from affecting future guests. I would also like to request a partial refund for the night I could not rest comfortably.

Thank you for your attention to this matter. I look forward to your reply.

Sincerely,
James Carter`,
  tips: [
    "Khi phàn nàn lịch sự, hãy bắt đầu bằng điểm tích cực ngắn rồi mới mô tả vấn đề cụ thể (what happened, how it affected you) để giọng điệu vẫn chuyên nghiệp.",
    "Đề yêu cầu make one request: nêu yêu cầu rõ ràng, hợp lý (refund, repair, follow-up) và dùng cấu trúc lịch sự như I would appreciate it if… / I would like to request…",
    "Giữ email 80–150 từ: đủ chi tiết để người đọc hiểu tình huống nhưng tránh kể lể dài; mỗi câu nên mang một ý chính."
  ],
  tags: ["customer", "complaint"]
},
{
  id: "toeic-w2-004",
  part: "w2",
  email: `From: Mr. Thomas Nguyen, Project Coordinator
To: Team Members
Subject: Preparation for Client Meeting

Dear Team Members,

We will meet with the Greenfield Solutions client next Tuesday at 10:00 a.m. to discuss the new website project. I am preparing the agenda and would like your input before finalizing it.

Please reply to this email by Friday.

Best regards,
Thomas Nguyen
Project Coordinator`,
  task: "Respond to the email. In your response, suggest two topics to include in the agenda and ask one question.",
  sample: `Dear Mr. Nguyen,

Thank you for your message about the client meeting with Greenfield Solutions next Tuesday. I would like to suggest including the project timeline in the agenda so we can confirm key deadlines with the client. I also recommend discussing the website design requirements, including the main features and preferred layout.

Could you please let me know whether we should prepare a short presentation or only bring printed notes to the meeting? Knowing this will help me prepare the right materials in advance.

Thank you, and please let me know if you need any further support.

Best regards,
Linh Pham`,
  tips: [
    "Khi đề yêu cầu suggest two topics, hãy nêu mỗi gợi ý kèm lý do ngắn (so we can confirm…, including…) để email có chiều sâu và thuyết phục hơn.",
    "Câu hỏi nên liên quan trực tiếp đến việc chuẩn bị (tài liệu, thời lượng, người tham dự) thay vì hỏi thông tin đã có trong email gốc.",
    "Dùng cụm từ công sở phổ biến: discuss the timeline, confirm key deadlines, prepare materials in advance; chú ý viết hoa tên công ty và ngày đúng như trong email."
  ],
  tags: ["colleague", "meeting"]
},
{
  id: "toeic-w2-005",
  part: "w2",
  email: `From: Ms. Elena Rodriguez, HR Assistant
To: Job Applicant
Subject: Interview for Marketing Coordinator Position

Dear Applicant,

Thank you for applying for the Marketing Coordinator position at Horizon Media. We were impressed with your application and would like to invite you for an interview next week.

Please reply with your availability and any information you may need before the interview.

Sincerely,
Elena Rodriguez
HR Assistant`,
  task: "Respond to the email. In your response, give two pieces of information about your availability and ask one question.",
  sample: `Dear Ms. Rodriguez,

Thank you for inviting me to interview for the Marketing Coordinator position at Horizon Media. I am very interested in this opportunity.

I am available for an interview next Tuesday morning between 9:00 a.m. and 11:30 a.m. I am also available on Thursday afternoon after 2:00 p.m. If neither of these times is convenient, I can adjust my schedule with advance notice.

Could you please let me know whether the interview will be held in person or online? This information will help me prepare appropriately.

Thank you for considering my application. I look forward to hearing from you soon.

Sincerely,
Hoa Nguyen`,
  tips: [
    "Email trả lời lời mời phỏng vấn cần thể hiện sự hào hứng nhưng trang trọng (I am very interested in this opportunity); tránh dùng từ quá suồng sã.",
    "Cung cấp hai mốc thời gian cụ thể (ngày + buổi/giờ) để HR dễ sắp xếp; nếu linh hoạt, nói rõ but I can adjust… để tăng cơ hội.",
    "Câu hỏi phổ biến và phù hợp: hình thức phỏng vấn (in person/online), địa điểm, người phỏng vấn, hoặc tài liệu cần mang theo."
  ],
  tags: ["recruitment", "interview"]
},
{
  id: "toeic-w2-006",
  part: "w2",
  email: `From: Mr. Brian Lee, Training Coordinator
To: Employees
Subject: Customer Service Training Session

Dear Employees,

Our company will hold a customer service training session next month to help staff improve communication with clients. We are currently finalizing the schedule and would like to know who is interested in attending.

Please reply to this email if you would like to participate.

Best regards,
Brian Lee
Training Coordinator`,
  task: "Respond to the email. In your response, express your interest, give one piece of information about your schedule, and ask one question.",
  sample: `Dear Mr. Lee,

Thank you for informing us about the upcoming customer service training session. I am very interested in participating because I would like to improve my communication skills when working with clients.

I am available to attend the training in the morning during the first two weeks of next month, as my afternoons are usually reserved for team meetings. If needed, I can also try to rearrange my schedule.

Could you please let me know the exact date and time of the session? I would like to confirm my availability as soon as possible.

Thank you for organizing this opportunity.

Best regards,
Tuan Nguyen`,
  tips: [
    "Khi bày tỏ quan tâm, nêu lý do ngắn gọn liên quan đến công việc (improve communication skills, work better with clients) để email có mục đích rõ.",
    "Cung cấp thông tin lịch trình cụ thể (buổi sáng, tuần nào, hạn chế buổi chiều) giúp người tổ chức sắp xếp; tránh trả lời mơ hồ như 'any time is fine' nếu thực tế có giới hạn.",
    "Chú ý lỗi hay gặp: interested in + V-ing (interested in participating/attending), không dùng interested to."
  ],
  tags: ["training", "colleague"]
},
{
  id: "toeic-w2-007",
  part: "w2",
  email: `From: Ms. Olivia Brown, Events Coordinator
To: Registered Participants
Subject: Annual Business Networking Event

Dear Participants,

Thank you for registering for our Annual Business Networking Event on May 20. We are finalizing the program and would like to share more details with you soon.

If you have any special requests or questions before the event, please let us know.

Sincerely,
Olivia Brown
Events Coordinator`,
  task: "Respond to the email. In your response, make one request and ask two questions.",
  sample: `Dear Ms. Brown,

Thank you for your email about the Annual Business Networking Event on May 20. I am looking forward to attending and meeting other professionals.

I would like to request a printed copy of the event program when I arrive, as it will help me plan which sessions to attend. I also have a dietary restriction and would appreciate a vegetarian meal option if refreshments are provided.

Could you please let me know what time the registration desk will open? In addition, will there be a name badge prepared for participants in advance?

Thank you for your assistance.

Sincerely,
Phuong Le`,
  tips: [
    "Đề yêu cầu một request và hai câu hỏi: hãy tách rõ từng phần (một đoạn cho request, một đoạn hoặc hai câu riêng cho questions) để người chấm dễ thấy bạn đáp ứng đủ yêu cầu.",
    "Yêu cầu đặc biệt (tài liệu in, chế độ ăn, hỗ trợ đi lại) nên được nêu lịch sự và kèm lý do ngắn; dùng would appreciate / would like to request.",
    "Khi hỏi hai câu, có thể dùng Could you please let me know…? và thêm In addition, …? để câu văn đa dạng nhưng vẫn rõ ràng."
  ],
  tags: ["event", "networking"]
},
{
  id: "toeic-w2-008",
  part: "w2",
  email: `From: Mr. Alan Wright, Finance Department
To: Vendor, GreenLine Printing
Subject: Invoice for March Printing Services

Dear GreenLine Printing Team,

We received your invoice for the March printing services, but we need additional information before we can process the payment. The invoice lists the total amount, but it does not include a breakdown of the charges.

Please reply at your earliest convenience.

Best regards,
Alan Wright
Finance Department`,
  task: "Respond as the vendor. In your response, give two pieces of information and explain one action you will take.",
  sample: `Dear Mr. Wright,

Thank you for your message regarding the invoice for our March printing services. I apologize for the missing details and would be happy to clarify the charges.

The total amount includes $450 for 3,000 color brochures and $120 for express delivery to your main office. These two items make up the full invoice amount of $570, and no additional fees were added.

I will send you an updated invoice with a clear breakdown of each charge by the end of today. Please review it and let me know if you need any further information to process the payment.

Best regards,
Sophie Turner
Accounts Manager
GreenLine Printing`,
  tips: [
    "Khi giải thích hóa đơn, nêu con số và hạng mục cụ thể (amount, quantity, service) để người nhận đối chiếu dễ dàng; tránh chỉ nói 'the charges are correct'.",
    "Đề yêu cầu explain one action you will take: dùng thì tương lai rõ ràng (I will send…, by the end of today) để thể hiện trách nhiệm và thời hạn xử lý.",
    "Giữ giọng điệu hợp tác ngay cả khi khách hàng yêu cầu thêm thông tin; cụm hữu ích: I apologize for the missing details, I would be happy to clarify, please review it."
  ],
  tags: ["vendor", "invoice"]
},
{
  id: "toeic-w3-001",
  part: "w3",
  prompt: "Some companies allow employees to choose their own work schedule. Do you think this is a good idea? Give reasons and examples to support your answer.",
  outline: ["Tiết kiệm thời gian đi lại, giảm căng thẳng", "Nhân viên tự quản lý thời gian hiệu quả hơn", "Cần có khung giờ chung để hợp tác nhóm", "Một số công việc không phù hợp với lịch linh hoạt", "Kết luận: tốt nếu có quy định rõ ràng"],
  sample: `I believe allowing employees to choose their own work schedule is a good idea for many reasons. A flexible schedule gives people more control over their day, but it works best when the company also sets clear expectations about availability and results.


First, it can save commuting time and reduce stress. Employees who travel during rush hour may spend a long time in traffic or on crowded trains before they even begin work. For example, a colleague who lives outside the city now starts at seven in the morning and finishes at four. She avoids the busiest traffic and has more time to pick up her child in the evening. She is also less tired when she arrives at the office.


Second, people do not all do their best work at the same hour. Some employees can concentrate early in the morning, while others are more focused later in the day. If they can arrange their schedules around their most productive hours, they may finish important tasks with fewer interruptions. A designer, for instance, might use a quiet early morning to complete detailed work and leave routine meetings for the afternoon.


However, flexibility should not mean that coworkers are impossible to reach. Teams need time to make decisions, share progress, and solve urgent problems together. A company could set core hours from ten to three, when everyone is expected to be available, and let employees choose their start and finish times outside that period. It should also agree on how quickly people need to respond to messages.


Some roles, such as customer service and factory work, require staff to cover specific hours. Managers should therefore offer flexibility where the job allows it, rather than applying one schedule to every position.


In conclusion, I support employee choice because it can improve well-being and help people organize their work. With shared hours, reliable communication, and schedules suited to each role, companies can give employees freedom without weakening teamwork.`,
  tips: [
    "Mở bài nêu rõ quan điểm ngay: I believe… is a good idea for many reasons; tránh dài dòng vào đề.",
    "Dùng First, Second, However, In addition, In conclusion để tạo cấu trúc rõ ràng; mỗi đoạn chỉ nêu một ý chính.",
    "Kết hợp ví dụ cá nhân (my colleague) và lập luận chung (some jobs) để bài luận đa dạng và thuyết phục.",
    "Tránh dùng I think nhiều lần; thay bằng I believe, In my opinion, Overall."
  ],
  tags: ["workplace", "flexible schedule"]
},
{
  id: "toeic-w3-002",
  part: "w3",
  prompt: "Some people think that companies should only hire candidates with formal education. Others believe that work experience is more important. Which view do you agree with?",
  outline: ["Học vấn chính quy cung cấp nền tảng lý thuyết vững", "Kinh nghiệm thực tế giúp làm việc hiệu quả ngay", "Kết hợp cả hai là lý tưởng nhất", "Một số ngành yêu cầu bằng cấp bắt buộc", "Kết luận: tùy vị trí nhưng kinh nghiệm có thể bù đắp"],
  sample: `I agree that work experience is more important than formal education when hiring for most positions. A degree can show that a person has studied a subject, but experience gives employers evidence of how that person uses knowledge to complete real tasks and work with other people.


To begin with, experienced employees can often contribute sooner. They may already understand common workplace tools, deadlines, and the need to communicate when a problem appears. For example, when our company hired a marketing specialist with five years of experience, she reviewed customer feedback, suggested a campaign plan, and coordinated with the sales team during her first week. A recent graduate could have the same potential, but might need more time and support to learn the company's process.


Experience can also help a candidate develop skills that are difficult to measure through grades alone. Working on a project teaches people how to divide responsibilities, explain an idea clearly, and adjust when a plan changes. These abilities matter in nearly every office role. In an interview, employers can ask candidates to describe a specific challenge they faced and what they learned from it, rather than relying only on the number of years they have worked.


However, education remains essential for some careers. Doctors need extensive medical training, and engineers may need formal study to understand safety standards and technical principles. Even in other jobs, a strong educational foundation can help a new employee learn unfamiliar tasks more quickly. Employers should not assume that every candidate without a degree lacks ability.


In conclusion, I would give more weight to relevant experience for most business positions because it shows practical judgment and the ability to work with a team. The best decision is to assess the actual skills required for each role. When education is legally or technically necessary, it should be a requirement; otherwise, demonstrated ability and results deserve greater attention.`,
  tips: [
    "Chọn một lập trường rõ ràng và bảo vệ bằng lý do cụ thể; tránh lưỡng lự giữa hai phương án.",
    "Dùng To begin with, Furthermore, Of course, However để chuyển ý và thể hiện sự cân bằng trong lập luận.",
    "Ví dụ nên từ bối cảnh công việc cụ thể (marketing campaign, team leadership) để bài luận gần gũi với TOEIC.",
    "Tránh dùng personal experience quá nhiều; nên nói for example, a candidate who… để tránh bị cho là thiên vị."
  ],
  tags: ["hiring", "career"]
},
{
  id: "toeic-w3-003",
  part: "w3",
  prompt: "Do you think businesses should prioritize making profits over protecting the environment? Give reasons with specific examples.",
  outline: ["Lợi nhuận quan trọng để duy trì hoạt động và tạo việc làm", "Bảo vệ môi trường là trách nhiệm xã hội của doanh nghiệp", "Chi phí môi trường ban đầu có thể tiết kiệm lâu dài", "Khách hàng ngày càng quan tâm đến sản phẩm xanh", "Kết luận: cần cân bằng, không phải chọn một bên"],
  sample: `I disagree with the idea that businesses should prioritize profits over environmental protection. A company needs to earn money to pay employees and remain open, but pursuing short-term savings while ignoring waste and pollution can create greater costs later.


First, customers notice how a business treats the environment. If a company makes large claims but continues to waste materials, people may lose trust and choose another brand. By contrast, clear and practical steps can strengthen a company's reputation. For example, a local clothing store could offer reusable bags and explain which products use recycled fabric. It should describe these efforts honestly instead of claiming that every product is completely harmless to the environment.


Second, some environmental improvements also reduce operating expenses. An office that replaces old lights with efficient ones and switches off unused equipment can use less electricity. At my workplace, the facilities team tracked monthly energy bills before and after changing the lighting in two busy areas. The lower bills helped pay back part of the initial cost, while employees still had well-lit work spaces. Measuring the result made it easier to decide whether to expand the program.


I recognize that not every company can afford expensive equipment immediately. A small business may need to protect its cash flow and continue serving customers. It can begin with affordable actions, such as reducing unnecessary printing, repairing equipment, or choosing suppliers that use less packaging. Managers should compare the cost, expected savings, and environmental benefit before making a larger investment.


In conclusion, businesses should protect the environment while maintaining a healthy financial position. Profit is important, but it should not be the only measure of success. Practical changes, supported by honest communication and measurable results, allow companies to serve customers responsibly and remain competitive over time. Regularly reviewing the results helps them keep improving.`,
  tips: [
    "Nêu quan điểm rõ ràng ngay từ đầu: I disagree; tránh viết mơ hồ khiến người chấm không biết bạn đứng về phía nào.",
    "Dùng First, Second, However, In conclusion cho cấu trúc 5 đoạn kinh điển; mỗi đoạn thân bài nên có một lý do và một ví dụ.",
    "Ví dụ cần có số liệu cụ thể (thirty percent) để tăng sự thuyết phục; tránh ví dụ chung chung như it helps the environment.",
    "Thừa nhận mặt khó khăn (initial investment, small businesses) để câu trả lời cân bằng và trưởng thành hơn."
  ],
  tags: ["environment", "business"]
},
{
  id: "toeic-w3-004",
  part: "w3",
  prompt: "Some people believe that success in life comes from hard work and determination. Others think success depends more on luck and opportunities. Which do you agree with?",
  outline: ["Nỗ lực và quyết tâm là nền tảng của thành công", "May mắn và cơ hội mở ra những khả năng mới", "Hai yếu tố bổ trợ lẫn nhau", "Ví dụ về người thành công nhờ nỗ lực", "Kết luận: nỗ lực quan trọng hơn nhưng cần nắm bắt cơ hội"],
  sample: `I believe success depends mainly on hard work and determination, although luck and opportunity also matter. People cannot control every condition around them, but steady effort helps them prepare for opportunities and continue when a first attempt does not work.


To begin with, hard work builds skills that a person can use again and again. Someone who practices regularly learns from mistakes and becomes more capable over time. For example, a student preparing for an important exam may not understand every topic at first. By reviewing a small amount each day, asking a teacher for help, and correcting practice answers, the student can make progress that a lucky guess cannot provide. Determination is especially important when results take weeks or months to appear.


In addition, consistent effort often produces more lasting success. A worker who takes responsibility for projects and learns from coworkers gradually earns their trust. That experience can lead to more challenging assignments in the future. If a person receives a promotion only because of a fortunate connection but does not develop the required skills, it may be difficult to perform well in the new role. Preparation gives people a better chance of keeping an opportunity once it arrives.


At the same time, I do not believe that effort alone guarantees success. A person's family, health, education, and local job market can affect what choices are available. For instance, two equally capable graduates may have different access to internships because one lives near a large business center. Companies and communities can help by offering fair hiring practices and affordable training. Individuals should also look for opportunities, such as applying for a role or asking to join a project, rather than waiting for perfect conditions.


In conclusion, luck and opportunity can influence the path, but hard work and determination are more dependable factors. They help people improve, respond to setbacks, and make good use of chances when they appear. We may not choose every starting point, but we can choose how consistently we learn and act.`,
  tips: [
    "Với câu hỏi so sánh hai quan điểm, hãy chọn một bên và bảo vệ bằng lý do mạnh; thừa nhận bên kia nhưng không để nó làm yếu lập luận chính.",
    "Dùng To begin with, Furthermore, Of course, In conclusion để tạo luồng rõ ràng; tránh nhảy lung tung giữa các ý.",
    "Ví dụ nên gần gũi với người học như học tập, thi cử, hoặc khởi nghiệp — tránh ví dụ quá xa lạ.",
    "Chú ý phân biệt luck (may mắn ngẫu nhiên) với opportunity (cơ hội có thể nắm bắt); dùng đúng ngữ cảnh."
  ],
  tags: ["success", "motivation"]
},
{
  id: "toeic-w3-005",
  part: "w3",
  prompt: "Should companies evaluate employee performance more frequently than once a year? Give your opinion with reasons and examples.",
  outline: ["Đánh giá thường xuyên giúp phát hiện vấn đề sớm", "Nhân viên biết rõ mình đang làm tốt hay chưa", "Có thể tốn thời gian và gây áp lực không cần thiết", "Nên kết hợp đánh giá thường xuyên với phản hồi chính thức", "Kết luận: tốt nếu được thực hiện đúng cách"],
  sample: `I believe companies should discuss employee performance more frequently than once a year. A single annual review may come too late to correct a problem or recognize good work, while regular conversations can help both employees and managers make practical improvements.


First, frequent feedback allows a manager to address difficulties before they become serious. If an employee is unsure how to use a new process, waiting many months to mention it may lead to repeated mistakes. A short monthly check-in gives the manager a chance to clarify expectations, answer questions, and agree on a next step. For example, a new customer service representative might benefit from reviewing a few difficult calls with a supervisor early in the job instead of hearing about them at the end of the year.


Second, employees can make better plans when they understand what they are doing well and what they should improve. At a previous company, monthly one-on-one meetings helped me learn that my reports were accurate but sometimes arrived later than the team needed. I began sharing an early draft and then completing the details. That small change made it easier for my colleagues to plan their work, and I did not have to wait for an annual meeting to hear the feedback.


However, frequent evaluation should not mean constant surveillance or a long formal review every week. Too many meetings can interrupt focused work and make employees feel that every small mistake will be recorded. Companies should keep routine conversations brief and supportive, and reserve a more detailed review for a few times each year. Managers should also use clear goals so that feedback is based on work rather than personal preference.


In conclusion, I support regular performance discussions because they encourage improvement and prevent surprises. The process should be consistent but not burdensome. Monthly check-ins combined with a formal review once or twice a year can give employees useful guidance while allowing them enough time to do their jobs.`,
  tips: [
    "Nêu quan điểm rõ ràng ngay đầu: I believe companies should…; tránh lối mở đầu mô tả chung.",
    "Dùng First, Second, However, In conclusion cho cấu trúc rõ ràng; mỗi đoạn thân bài có một ý chính và ví dụ hỗ trợ.",
    "Ví dụ từ trải nghiệm công việc cụ thể (monthly one-on-one meetings) làm bài luận chân thực hơn.",
    "Tránh tuyệt đối hóa: nói hỗ trợ đánh giá thường xuyên nhưng thừa nhận cần cân bằng với công việc chính."
  ],
  tags: ["management", "performance"]
},
{
  id: "toeic-w3-006",
  part: "w3",
  prompt: "Do you think it is important for children to learn a foreign language at a young age? Give reasons and examples to support your answer.",
  outline: ["Trẻ em học ngôn ngữ tự nhiên và nhanh hơn người lớn", "Biết nhiều ngôn ngữ mở ra cơ hội học tập và nghề nghiệp", "Có thể gây áp lực nếu học quá sớm hoặc không đúng cách", "Nên kết hợp với phương pháp vui vẻ, không gượng ép", "Kết luận: quan trọng nhưng cần cách tiếp cận phù hợp"],
  sample: `I believe children should have the chance to learn a foreign language at a young age. Early exposure gives them more time to become comfortable with another language, although the lessons should be enjoyable and appropriate for their age.


First, young learners can become familiar with sounds and common expressions through regular practice. They do not need to memorize long grammar rules at the beginning. A teacher can use songs, picture books, and simple conversations to help children understand words in context. For example, a child might learn the names of food while playing a pretend restaurant game. Because the activity feels like play, the child can practice speaking without worrying too much about making a mistake.


Second, starting early gives children more years to build their skills gradually. A student who studies a language for a short time each week can later read simple stories, follow classroom instructions, and communicate with visitors. This ability may be useful when the student travels or applies to a university. It can also help children learn about other cultures and understand that people may express ideas in different ways.


However, early lessons should not become an extra source of pressure. Children have many subjects to study, and expecting perfect pronunciation or quick progress may discourage them. In my neighborhood, one family found that their child enjoyed a weekly conversation club but disliked long vocabulary tests. The parents changed the routine to include games and short practice at home, and the child became more willing to speak. A supportive teacher and realistic goals are more valuable than forcing a child to study for hours.


In conclusion, learning a foreign language early can be beneficial because it creates time for steady practice and cultural learning. Parents and schools should focus on curiosity and communication rather than perfection. When lessons are positive and manageable, children can develop a useful skill without losing their interest in learning.`,
  tips: [
    "Mở đầu bằng quan điểm mạnh: I strongly believe, followed by the main reason; tránh dùng I think nhiều lần.",
    "Dùng First, Second, However, In conclusion cho cấu trúc rõ ràng; ví dụ nên so sánh trẻ em với người lớn để thấy sự khác biệt.",
    "Tránh nói trẻ em luôn học tốt hơn; thừa nhận yếu tố phương pháp (poor teaching methods, forced to study).",
    "Chú ý từ vựng: language acquisition, native-like accent, proficiency, bilingual employees — phù hợp bài luận TOEIC."
  ],
  tags: ["education", "language"]
},
{
  "id": "toeic-s5-011",
  "part": "s5",
  "prompt": "Do you think companies should allow employees to take short breaks during the workday? Give reasons and examples to support your opinion.",
  "sample": "I believe companies should allow employees to take short breaks during the workday. First, brief breaks help people stay focused. When someone works on the same task for many hours, it is easy to lose concentration and make small mistakes. A short walk or a few minutes away from the screen can help them return with a clear mind. For example, at my previous company, our team took a ten minute break in the afternoon, and we finished our reports with fewer errors. Second, breaks can reduce stress and improve communication. Employees may talk with coworkers, share ideas, or simply relax before the next meeting. However, companies should set reasonable rules so breaks do not interrupt urgent work. Overall, short breaks support both productivity and employee well-being when they are managed properly.",
  "tips": [
    "Mở bài bằng I believe và nêu rõ quan điểm; sau đó dùng First và Second để tách hai lý do chính.",
    "Nêu ví dụ cụ thể có thời gian hoặc con số như ten minute break để câu trả lời thuyết phục hơn.",
    "Dùng However để thêm một điều kiện thực tế, giúp bài nói cân bằng thay vì khẳng định một chiều."
  ],
  "tags": ["workplace", "productivity"]
},
{
  "id": "toeic-s5-012",
  "part": "s5",
  "prompt": "Some people prefer to shop in local stores, while others prefer to shop online. Which do you think is better? Use reasons and examples to support your answer.",
  "sample": "I think shopping in local stores is better for many everyday purchases. First, customers can see and try products before they buy them. For example, when I buy shoes or office supplies, I can check the size, quality, and price immediately instead of waiting for delivery. This helps me avoid returns and saves time. Second, local stores provide personal service. A sales assistant can answer questions, suggest options, and solve problems quickly if something is wrong. Shopping locally also supports small businesses in the community, which can create jobs and keep neighborhoods active. Of course, online shopping is convenient for busy people, but it may involve shipping delays or damaged items. For these reasons, I prefer local stores because they offer a more reliable and personal experience.",
  "tips": [
    "Chọn một phía rõ ràng ngay từ đầu thay vì nói cả hai đều tốt như nhau trong suốt bài.",
    "Dùng ví dụ đời sống quen thuộc như shoes hoặc office supplies để người nghe dễ hình dung.",
    "Thừa nhận lợi ích của lựa chọn còn lại bằng Of course, nhưng kết luận vẫn phải quay về ý kiến của bạn."
  ],
  "tags": ["shopping", "daily life"]
},
{
  "id": "toeic-s5-013",
  "part": "s5",
  "prompt": "Do you agree or disagree that managers should give employees feedback on their work regularly? Explain your opinion with reasons and examples.",
  "sample": "I agree that managers should give employees feedback on their work regularly. To begin with, regular feedback helps people understand what they are doing well and what they need to improve. If employees wait until the end of the year to hear comments, they may repeat the same mistakes for months. For example, in my team, our manager gives short weekly feedback after client meetings, and this helps us adjust our presentations quickly. In addition, feedback can increase motivation. When employees know their efforts are noticed, they often feel more confident and engaged in their work. Managers should be clear and respectful so the feedback is useful, not discouraging. In conclusion, regular feedback supports professional growth and helps the whole team perform better.",
  "tips": [
    "Với câu agree/disagree, nêu lập trường ở câu đầu và giữ nhất quán đến cuối bài.",
    "Dùng cụm chuyển ý như To begin with và In addition để bài nói có cấu trúc dễ theo dõi.",
    "Thêm điều kiện ngắn như clear and respectful để cho thấy bạn hiểu cách đưa phản hồi hiệu quả."
  ],
  "tags": ["management", "feedback"]
},
{
  "id": "toeic-s5-014",
  "part": "s5",
  "prompt": "Some people believe that learning to use new technology is important for career success. Do you agree? Support your answer with reasons and examples.",
  "sample": "I strongly agree that learning to use new technology is important for career success. First, many jobs now require digital tools, and employees who can use them efficiently have an advantage. For instance, learning how to use project management software or data analysis tools can help a worker complete tasks faster and communicate results clearly. Second, technology changes quickly, so people who continue learning are better prepared for new responsibilities. When a company introduces a new system, adaptable employees can support their teams instead of falling behind. However, technology skills should be combined with communication and problem solving abilities, because tools alone do not guarantee success. In my view, people who keep updating their skills will have more opportunities and feel more confident in a changing workplace.",
  "tips": [
    "Dùng ví dụ công cụ quen thuộc như project management software để làm rõ ý mà không cần thuật ngữ quá khó.",
    "Tránh nói công nghệ là yếu tố duy nhất; thêm communication and problem solving để lập luận thực tế hơn.",
    "Kết bài bằng In my view hoặc For these reasons để nhấn mạnh lại quan điểm một cách tự nhiên."
  ],
  "tags": ["technology", "career"]
},
{
  "id": "toeic-s5-015",
  "part": "s5",
  "prompt": "Do you think it is better for students to study alone or in a group? Give reasons and examples to support your opinion.",
  "sample": "I think it is better for students to study in a group in many situations. First, group study allows students to share ideas and explain difficult topics to each other. When one person understands a lesson well, they can help others learn more quickly. For example, while preparing for an exam, my classmates and I divided the material and taught each section to the group, which made the review process easier. Second, studying together can keep students motivated because they feel responsible for attending and participating. Group members can also practice communication skills that are useful in future jobs. Of course, students sometimes need quiet time to study alone, especially when they must memorize details. Overall, group study is often more effective because it combines learning with cooperation.",
  "tips": [
    "Nêu rõ bối cảnh in many situations để tránh khẳng định tuyệt đối và thể hiện cách suy nghĩ linh hoạt.",
    "Đưa ví dụ học tập cụ thể như preparing for an exam để minh họa lợi ích của học nhóm.",
    "Dùng Of course để nhắc ngắn gọn lợi ích của học một mình, rồi quay lại kết luận chính."
  ],
  "tags": ["education", "study"]
},
{
  "id": "toeic-s5-016",
  "part": "s5",
  "prompt": "Some companies encourage employees to participate in volunteer activities. Do you think this is a good idea? Use reasons and examples to explain your opinion.",
  "sample": "I believe encouraging employees to participate in volunteer activities is a good idea. First, volunteering can strengthen teamwork. When colleagues work together outside the office, they often build trust and communicate more comfortably. For example, employees who help organize a community clean up event may learn to cooperate in a new way. Second, volunteer programs can improve a company's image. Customers and job applicants may respect a business that supports local communities and social causes. This can also make employees feel proud of where they work. However, participation should be voluntary and should not interfere with important work deadlines. Companies can offer flexible schedules so employees can join when they are available. In conclusion, volunteer activities can benefit both employees and the company when they are planned thoughtfully.",
  "tips": [
    "Nhấn mạnh participation should be voluntary để tránh hiểu sai rằng nhân viên bị bắt buộc tham gia.",
    "Dùng ví dụ hoạt động cộng đồng đơn giản như community clean up event để dễ nói và dễ nghe.",
    "Kết hợp lợi ích cho nhân viên và cho công ty để bài trả lời có chiều sâu hơn."
  ],
  "tags": ["workplace", "community"]
},
{
  "id": "toeic-w2-009",
  "part": "w2",
  "email": "From: Ms. Karen Lopez, Training Coordinator\nTo: All New Employees\nSubject: Orientation Session Next Week\n\nDear New Employees,\n\nWe are planning an orientation session next week to help you learn more about our company policies and meet team members. The session will include a short presentation and a tour of the office.\n\nPlease reply to this email with your availability and any questions you may have.\n\nBest regards,\nKaren Lopez\nTraining Coordinator",
  "task": "Respond to the email. In your response, give two pieces of information and ask one question.",
  "sample": "Dear Ms. Lopez,\n\nThank you for informing us about the orientation session next week. I am available on Tuesday morning and Wednesday afternoon, so either of those times would work well for me. I am especially interested in learning more about the company's communication tools because I will be working with different teams.\n\nCould you please let me know how long the orientation session is expected to last? This will help me plan my schedule for the rest of the day.\n\nThank you for organizing this session. I look forward to attending.\n\nBest regards,\nLinh Nguyen",
  "tips": [
    "Đọc kỹ task và trả lời đủ hai thông tin cùng một câu hỏi; có thể dùng dấu chấm câu rõ ràng để tách từng yêu cầu.",
    "Khi nói lịch trống, nêu cụ thể ngày và buổi như Tuesday morning để email hữu ích và chuyên nghiệp.",
    "Giữ giọng lịch sự với cảm ơn ở đầu và câu kết như I look forward to attending ở cuối thư."
  ],
  "tags": ["training", "workplace"]
},
{
  "id": "toeic-w2-010",
  "part": "w2",
  "email": "From: Mr. Thomas Reed, Event Organizer\nTo: Conference Participants\nSubject: Information About the Business Conference\n\nDear Participants,\n\nThank you for registering for the upcoming business conference at the City Convention Center. We are preparing the final schedule and would like to make sure we have the correct information for all attendees.\n\nPlease reply with any details we should know before the event.\n\nSincerely,\nThomas Reed\nEvent Organizer",
  "task": "Respond to the email. In your response, provide two pieces of information and ask one question.",
  "sample": "Dear Mr. Reed,\n\nThank you for your message about the upcoming business conference. I plan to attend the full day program, and I would prefer a vegetarian lunch if meal options are available. I will also arrive early because I am traveling from another city that morning.\n\nCould you please tell me whether printed materials will be provided at the registration desk, or should I bring my own copies? Knowing this in advance will help me prepare.\n\nThank you for your assistance. I look forward to the conference.\n\nSincerely,\nAnh Pham",
  "tips": [
    "Trả lời ngắn gọn nhưng cụ thể: nêu rõ thông tin như full day program hoặc vegetarian lunch thay vì nói chung chung.",
    "Câu hỏi nên liên quan trực tiếp đến sự kiện, ví dụ về tài liệu, địa điểm, hoặc thời gian check in.",
    "Tránh dùng ngôn ngữ quá thân mật; với người tổ chức sự kiện, nên dùng Dear Mr./Ms. và Sincerely."
  ],
  "tags": ["event", "conference"]
},
{
  "id": "toeic-w2-011",
  "part": "w2",
  "email": "From: Ms. Helen Carter, Office Administrator\nTo: Department Staff\nSubject: Office Supply Request\n\nDear Staff,\n\nWe are placing a new order for office supplies this Friday. To make sure we purchase what each department needs, please send your requests as soon as possible.\n\nReply to this email with the items your team needs.\n\nBest regards,\nHelen Carter\nOffice Administrator",
  "task": "Respond to the email. In your response, request two items and ask one question.",
  "sample": "Dear Ms. Carter,\n\nThank you for giving us the opportunity to request office supplies. Our team would like to order two boxes of A4 printer paper and one set of black pens for daily use. We have been using these items frequently during the past month.\n\nCould you please let me know if we may also request a new desk calendar for the meeting room? If that is possible, I can confirm the preferred size.\n\nThank you for handling the order. Please let me know if you need any additional information.\n\nBest regards,\nTuan Le",
  "tips": [
    "Khi đề bài yêu cầu request two items, hãy liệt kê rõ tên và số lượng để người nhận dễ xử lý đơn hàng.",
    "Thêm một câu ngắn giải thích nhu cầu giúp email tự nhiên hơn, nhưng không nên viết quá dài.",
    "Câu hỏi cuối nên thực tế, liên quan đến quy định đặt hàng hoặc thời gian nhận đồ."
  ],
  "tags": ["office", "request"]
},
{
  "id": "toeic-w2-012",
  "part": "w2",
  "email": "From: Mr. Jason Miller, Customer Service Manager\nTo: Store Customers\nSubject: Your Recent Visit to Greenfield Electronics\n\nDear Customer,\n\nThank you for visiting Greenfield Electronics last weekend. We hope you were satisfied with our service. We are always looking for ways to improve our store experience.\n\nPlease reply to this message and share your feedback with us.\n\nSincerely,\nJason Miller\nCustomer Service Manager",
  "task": "Respond to the email. In your response, describe two things and make one suggestion.",
  "sample": "Dear Mr. Miller,\n\nThank you for contacting me about my recent visit to Greenfield Electronics. The staff members were friendly and helped me compare different laptop models patiently. I also appreciated that the store was clean and the products were easy to find.\n\nI would like to suggest adding more chairs near the customer service area, because several people were waiting while their devices were being checked. This small change could make the waiting time more comfortable.\n\nThank you for asking for feedback. I hope my comments are helpful.\n\nSincerely,\nMai Tran",
  "tips": [
    "Với email phản hồi, hãy nêu hai điểm cụ thể đã trải nghiệm trước khi đưa góp ý để giọng điệu cân bằng.",
    "Khi make one suggestion, dùng cấu trúc lịch sự như I would like to suggest và giải thích ngắn lý do.",
    "Tránh phàn nàn chung chung; mô tả tình huống rõ ràng giúp người nhận hiểu và cải thiện dịch vụ."
  ],
  "tags": ["customer service", "feedback"]
},
{
  "id": "toeic-w2-013",
  "part": "w2",
  "email": "From: Ms. Sophia Adams, Project Coordinator\nTo: Project Team Members\nSubject: Preparing for Tomorrow's Meeting\n\nDear Team Members,\n\nTomorrow's project meeting will focus on the timeline for our new website update. I would like everyone to come prepared so we can make decisions efficiently.\n\nPlease reply with the information you can share before the meeting.\n\nBest regards,\nSophia Adams\nProject Coordinator",
  "task": "Respond to the email. In your response, provide two pieces of information and ask one question.",
  "sample": "Dear Ms. Adams,\n\nThank you for your reminder about tomorrow's project meeting. I can share an update on the homepage design, which is almost complete, and I have also prepared a draft schedule for the content review. I believe these updates will help the team discuss the next steps.\n\nCould you please confirm whether the meeting will include the marketing team, or will it be only for the project members? This will help me decide which materials to bring.\n\nThank you, and I look forward to the meeting.\n\nBest regards,\nQuang Ho",
  "tips": [
    "Cung cấp hai thông tin có ích cho cuộc họp, ví dụ tiến độ công việc và tài liệu bạn đã chuẩn bị.",
    "Câu hỏi nên giúp bạn chuẩn bị tốt hơn, như danh sách người tham dự, thời lượng, hoặc mục tiêu cuộc họp.",
    "Dùng thì hiện tại hoàn thành hoặc hiện tại đơn phù hợp: I have prepared, I can share, I look forward to."
  ],
  "tags": ["meeting", "project"]
},
{
  "id": "toeic-w2-014",
  "part": "w2",
  "email": "From: Mr. Daniel Brooks, Facilities Manager\nTo: Office Employees\nSubject: Building Maintenance This Weekend\n\nDear Employees,\n\nPlease note that maintenance work will take place in our office building this weekend. Some areas may be temporarily unavailable, and there may be some noise during the work.\n\nIf you plan to come to the office, please reply to this message.\n\nSincerely,\nDaniel Brooks\nFacilities Manager",
  "task": "Respond to the email. In your response, give two pieces of information and ask one question.",
  "sample": "Dear Mr. Brooks,\n\nThank you for informing us about the building maintenance this weekend. I plan to come to the office on Saturday morning from 9:00 a.m. to 11:00 a.m. to finish a report, and I will need access to the third floor meeting room during that time.\n\nCould you please let me know whether the elevators will be operating normally on Saturday? This information will help me plan my visit.\n\nThank you for the update.\n\nSincerely,\nHoa Bui",
  "tips": [
    "Nêu rõ thời gian và khu vực bạn cần sử dụng để người quản lý cơ sở vật chất có thể hỗ trợ chính xác.",
    "Câu hỏi nên liên quan đến ảnh hưởng thực tế của bảo trì, như thang máy, điện, hoặc lối vào.",
    "Giữ email ngắn, lịch sự và tập trung vào thông tin cần thiết; tránh kể thêm chi tiết không liên quan."
  ],
  "tags": ["office", "maintenance"]
},
{
  id: "toeic-s1-009",
  part: "s1",
  text: "All employees are reminded that the annual performance review period begins next Monday, November 18. Please log into the HR portal and complete your self-assessment by Friday, November 29. Managers will then schedule one-on-one meetings during the first two weeks of December. If you need assistance accessing the system, contact the IT help desk at extension 4000. Thank you for your timely cooperation.",
  stress: ["annual performance review", "next Monday, November 18", "HR portal", "Friday, November 29", "one-on-one meetings", "first two weeks of December", "IT help desk", "extension 4000"],
  tips: ["Thông báo nội bộ cần giọng chuyên nghiệp, trung lập; nhấn mốc thời gian quan trọng để nhân viên nhớ.", "Đọc rõ extension 4000 như từng số riêng biệt; self-assessment phát âm là self-uh-ses-ment."]
},
{
  id: "toeic-s1-010",
  part: "s1",
  text: "Welcome to the Greenfield Tech Summit 2024. Registration opens at eight a.m. in the main lobby, where you will receive your badge and conference bag. The keynote address by CEO Sarah Mitchell starts at nine sharp in Hall A. Breakout sessions begin at ten thirty; please refer to the mobile app for room assignments. Lunch will be served in the garden terrace at twelve fifteen. We hope you have a productive day.",
  stress: ["Greenfield Tech Summit 2024", "eight a.m.", "main lobby", "Sarah Mitchell", "nine sharp", "Hall A", "ten thirty", "garden terrace", "twelve fifteen"],
  tips: ["Chào mừng hội nghị cần giọng nhiệt tình, chào đón; nhấn tên CEO và địa điểm hall chính.", "Breakout sessions phát âm là break-out; đọc giờ nine sharp rõ ràng là chín giờ đúng."]
},
{
  id: "toeic-s1-011",
  part: "s1",
  text: "This is a message for Mr. Alan Thompson regarding your appointment with Dr. Patricia Wong at Meridian Dental Clinic. Your check-up is confirmed for Wednesday, December 4 at two fifteen p.m. Please arrive ten minutes early to update your insurance information. If you need to reschedule, call our office at 555-0198 at least twenty-four hours in advance. We look forward to seeing you.",
  stress: ["Alan Thompson", "Dr. Patricia Wong", "Meridian Dental Clinic", "Wednesday, December 4", "two fifteen p.m.", "ten minutes early", "555-0198", "twenty-four hours"],
  tips: ["Tin nhắn nhắc lịch hẹn cần đọc chậm, rõ ràng từng thông tin: tên bác sĩ, tên phòng khám, giờ.", "Reschedule nhấn vào re-; twenty-four hours đọc liên tục, không tách twenty four."]
},
{
  id: "toeic-s1-012",
  part: "s1",
  text: "The Brookfield Parks Department is pleased to announce the grand opening of the new Riverwalk Trail this Saturday at ten a.m. The two-mile paved path connects Riverside Park to the historic downtown district. There will be live music, free bike rentals for the first fifty visitors, and a guided nature walk at eleven. Parking is available at the community center lot. Join us for a morning of outdoor fun.",
  stress: ["Brookfield Parks Department", "grand opening", "Riverwalk Trail", "this Saturday at ten a.m.", "two-mile paved path", "historic downtown district", "fifty visitors", "community center lot"],
  tips: ["Thông báo sự kiện cộng đồng giọng vui tươi, mời gọi; nhấn grand opening và các hoạt động miễn phí.", "Two-mile phát âm là two-mile (ghép); paved path nhấn vào paved; downtown district đọc liên tục."]
},
{
  id: "toeic-s1-013",
  part: "s1",
  text: "Attention shoppers: Maplewood Mall will extend holiday hours starting tomorrow. Stores will open at nine a.m. and close at ten p.m. Monday through Saturday, and eleven a.m. to seven p.m. on Sundays. The food court opens thirty minutes earlier each day. Gift wrapping service is available near the center court until December 24. Happy holidays from all of us at Maplewood Mall.",
  stress: ["Maplewood Mall", "extend holiday hours", "nine a.m.", "ten p.m.", "Monday through Saturday", "eleven a.m. to seven p.m.", "food court", "Gift wrapping service", "December 24"],
  tips: ["Thông báo trung tâm thương mại cần giọng rõ ràng, dễ nghe giữa không gian ồn ào; nhấn giờ mở cửa/đóng cửa.", "Monday through Saturday đọc liền; gift wrapping service nhấn vào gift và wrapping."]
},
{
  id: "toeic-s1-014",
  part: "s1",
  text: "Good morning, team. This is Jennifer from Facilities Management. Please be advised that the east parking garage will be closed for resurfacing from Monday, December 9 through Wednesday, December 11. During this time, please use the west garage or the overflow lot on Oak Street. Shuttle buses will run every fifteen minutes between the overflow lot and the main building. We apologize for the temporary inconvenience.",
  stress: ["Jennifer from Facilities Management", "east parking garage", "closed for resurfacing", "December 9 through December 11", "west garage", "overflow lot on Oak Street", "every fifteen minutes", "main building"],
  tips: ["Thông báo từ bộ phận cơ sở vật chất giọng thông cảm, chuyên nghiệp; nhấn ngày đóng và phương án thay thế.", "Resurfacing phát âm là re-sur-fac-ing; overflow lot nhấn vào over-flow; every fifteen minutes đọc nhịp đều."]
},
{
  id: "toeic-s2-009",
  part: "s2",
  scene: `Một bức ảnh chụp khu vực tiếp khách của một công ty công nghệ. Ở tiền cảnh, một nhân viên lễ tân nữ đang mỉm cười chào đón một khách đến, tay cầm một tấm thẻ khách. Phía sau quầy là một tấm bảng logo công ty phát sáng. Hai ghế sofa hiện đại và một bàn trà thấp đặt dọc tường; trên bàn có một chậu lan và một chồng tạp chí. Cửa kính tự động mở ra, phía ngoài có một người đang bước vào.`,
  sample: "This picture shows a modern reception area in a technology company. A female receptionist is greeting a visitor and handing over a visitor badge. Behind the desk, there is an illuminated company logo. Two modern sofas and a low coffee table are placed along the wall, with an orchid plant and a stack of magazines on the table. The automatic glass doors are open, and someone is entering the building.",
  tips: ["Mô tả quầy lễ tân trước (người, hành động), sau đó đến không gian chờ (sofa, bàn, trang trí).", "Dùng illuminated logo cho logo phát sáng; handing over cho hành động đưa thẻ; automatic glass doors cho cửa kính tự động."]
},
{
  id: "toeic-s2-010",
  part: "s2",
  scene: `Ảnh chụp một khu vực làm việc chung (coworking space) rộng rãi. Nhiều bàn làm việc được xếp thành hàng, mỗi bàn có một màn hình máy tính và một chiếc đèn bàn. Ở giữa không gian, một nhóm ba người đang đứng quanh một bảng trắng lớn, một người đang viết bằng bút màu. Những người khác ngồi làm việc độc lập, một số đeo tai nghe. Phía sau là quầy cà phê với máy pha espresso và vài loại bánh. Trần nhà cao, có đèn treo và ống dẫn hơi lộ rõ.`,
  sample: "This photo shows a spacious coworking space with rows of desks, each equipped with a monitor and a desk lamp. In the center, a group of three people is gathered around a large whiteboard, and one person is writing with a marker. Other members are working independently at their desks, some wearing headphones. In the background, there is a coffee bar with an espresso machine and pastries. The high ceiling has pendant lights and exposed ducts.",
  tips: ["Coworking space là không gian làm việc chung; hãy dùng equipped with cho thiết bị trên bàn.", "Gathered around bảng trắng (whiteboard) cho nhóm người quanh bảng; exposed ducts cho ống dẫn hơi lộ ra ngoài."]
},
{
  id: "toeic-s2-011",
  part: "s2",
  scene: `Một góc sân thượng (rooftop) của tòa nhà văn phòng vào lúc hoàng hôn. Có vài bàn high-top và ghế bar xếp quanh lan can kính. Một nhóm bốn đồng nghiệp đang đứng uống ly nước, hai người cầm lon bia, hai người cầm ly nước ép. Mặt trời đang lặn phía sau các tòa nhà cao tầng, tạo ánh sáng vàng ấm. Một người đang chụp ảnh bằng điện thoại. Sàn được lát gỗ, có vài chậu cây nhỏ đặt dọc lan can.`,
  sample: "This picture captures a rooftop terrace of an office building at sunset. Several high-top tables and bar stools are arranged along the glass railing. A group of four colleagues is standing and having drinks -- two with cans of beer and two with juice glasses. The sun is setting behind the skyscrapers, casting a warm golden light. One person is taking a photo with a smartphone. The floor is wooden, and small potted plants line the railing.",
  tips: ["Rooftop terrace là sân thượng; high-top tables là bàn cao, bar stools là ghế bar.", "Dùng casting a warm golden light cho ánh hoàng hôn; line the railing cho cây nhỏ dọc lan can; skyscrapers cho tòa nhà cao tầng."]
},
{
  id: "toeic-s2-012",
  part: "s2",
  scene: `Ảnh chụp trong một phòng server (server room) hiện đại. Các rack máy chủ đen xếp thành hàng dài, đèn LED xanh và vàng nhấp nháy trên các thiết bị. Ở tiền cảnh, một kỹ sư nam mặc áo khoác phòng sạch đang kiểm tra một máy chủ, một tay cầm máy tính bảng, tay kia chạm vào rack. Sàn nâng (raised floor) có các lỗ thoáng gió. Tường phía sau có màn hình giám sát hiển thị biểu đồ nhiệt độ và sử dụng CPU. Không gian sạch sẽ, có ánh sáng trắng sáng.`,
  sample: "This image shows a modern server room with rows of black server racks. Blue and yellow LED lights are blinking on the equipment. In the foreground, a male engineer in a cleanroom jacket is inspecting a server, holding a tablet in one hand and touching the rack with the other. The raised floor has ventilation grilles. A monitoring screen on the back wall displays temperature and CPU usage graphs. The room is clean and brightly lit with white lights.",
  tips: ["Server rack là giá máy chủ; LED lights blinking cho đèn nhấp nháy; raised floor cho sàn nâng.", "Cleanroom jacket là áo khoác phòng sạch; ventilation grilles cho lỗ thoáng gió; monitoring screen cho màn hình giám sát."]
},
{
  id: "toeic-s2-013",
  part: "s2",
  scene: `Một buổi đào tạo (training session) trong phòng hội nghị lớn. Một huấn luyện viên nữ đứng ở phía trước, tay cầm điều khiển từ xa (clicker), đang chỉ vào màn hình chiếu slide về quy trình an ninh mạng. Khoảng mười lăm người học ngồi theo kiểu theater, mỗi người có một cuốn sổ tay và bút trước mặt. Một vài người đang ghi chép, người khác nghe tập trung. Phía sau phòng có một bàn trà, nước và bánh quy.`,
  sample: "This picture shows a training session in a large conference room. A female trainer is standing at the front, holding a clicker and pointing to a projected slide about cybersecurity processes. About fifteen participants are seated in theater style, each with a notebook and pen in front of them. Some are taking notes while others are listening attentively. At the back of the room, there is a refreshment table with tea, water, and cookies.",
  tips: ["Training session là buổi đào tạo; theater style cho ghế ngồi kiểu rạp (nhìn về một phía).", "Clicker là điều khiển slide từ xa; projected slide cho slide được chiếu; refreshment table cho bàn đồ ăn nhẹ."]
},
{
  id: "toeic-s2-014",
  part: "s2",
  scene: `Ảnh chụp một khu vực logistic/bưu kiện. Nhiều thùng carton được xếp chồng thành hàng trên vựa bê tông. Một xe nâng (forklift) màu vàng đang nâng một pallet hàng hóa. Hai nhân viên kho mặc áo phản quang và mũ bảo hộ: một người điều khiển xe nâng, người kia đứng gần đó cầm clipboard kiểm tra. Phía xa là cửa kho lớn đang mở, nhìn ra được bãi đỗ xe tải. Trời nắng, bóng của xe tải đổ dài trên mặt đất.`,
  sample: "This photo shows a logistics warehouse area. Many cardboard boxes are stacked in rows on the concrete apron. A yellow forklift is lifting a pallet of goods. Two warehouse workers wearing reflective vests and hard hats are present -- one operating the forklift and the other standing nearby with a clipboard, checking the shipment. A large open bay door in the distance reveals a truck parking lot. It is a sunny day, and the truck's shadow stretches long across the ground.",
  tips: ["Logistics warehouse là kho vận tải/logistics; forklift là xe nâng; pallet là pa-lét hàng hóa.", "Reflective vest là áo phản quang; clipboard là bàn ghi tay; bay door là cửa kho lớn; stretched long cho bóng đổ dài."]
},
{
  id: "toeic-w1-021",
  part: "w1",
  scene: "Trong văn phòng, một nhân viên nữ đang ngồi trước máy tính, tay phải cầm chuột, tay trái đang gõ bàn phím. Trên màn hình hiển thị một bảng tính (spreadsheet) với nhiều hàng số liệu.",
  words: ["analyze", "data"],
  sample: "The employee is analyzing the data on the spreadsheet.",
  tips: ["Analyze (phân tích) ở đây chia thành is analyzing vì hành động đang diễn ra.", "Data là danh từ không đếm được, không thêm 's' ở số nhiều; trên spreadsheet dùng on."]
},
{
  id: "toeic-w1-022",
  part: "w1",
  scene: "Tại quầy nhận khách của một khách sạn, một nhân viên nam mặc vest đang trao chìa khóa phòng cho một khách du lịch. Khách đó cầm vali và có vẻ mệt mỏi sau chuyến bay dài.",
  words: ["check", "in"],
  sample: "The guest is checking in at the front desk.",
  tips: ["Check in (đăng ký nhận phòng) là động từ tách thành hai từ; ở hiện tại tiếp diễn thành is checking in.", "At the front desk dùng at cho địa điểm cụ thể (quầy)."]
},
{
  id: "toeic-w1-023",
  part: "w1",
  scene: "Trong một cuộc họp trực tuyến (video call), một người đàn ông đang chia sẻ màn hình (share screen) để trình bày báo cáo. Các thành viên khác trong cuộc gọi đang nhìn vào màn hình chung và một người đang giơ tay để hỏi.",
  words: ["present", "report"],
  sample: "The man is presenting the report to his colleagues.",
  tips: ["Present (trình bày) chia thành is presenting; present the report (trình bày báo cáo) là cụm quen thuộc.", "To his colleagues chỉ người nhận hành động; có thể dùng for thay vì to."]
},
{
  id: "toeic-w1-024",
  part: "w1",
  scene: "Ở khu vực bãi đỗ xe công ty, một nhân viên bảo vệ đang kiểm tra thẻ xe của một chiếc sedan đen trước khi cho vào. Biển số xe rõ ràng, cổng chắn đang nâng lên.",
  words: ["verify", "vehicle"],
  sample: "The security guard is verifying the vehicle at the gate.",
  tips: ["Verify (xác minh/kiểm tra) chia thành is verifying; verify the vehicle (kiểm tra xe) đúng ngữ cảnh bảo vệ.", "At the gate (tại cổng) dùng at cho vị trí cụ thể."]
},
{
  id: "toeic-w1-025",
  part: "w1",
  scene: "Trong phòng nghỉ (break room), một nữ nhân viên đang nấu cà phê bằng máy pha tự động. Cô ấy đặt một cốc vào khay, bấm nút và chờ cà phê chảy ra. Bên cạnh là một tủ lạnh nhỏ và vi sóng.",
  words: ["make", "coffee"],
  sample: "The woman is making coffee with the automatic machine.",
  tips: ["Make coffee (pha cà phê) là cụm cố định; ở đây chia thành is making coffee.", "With the automatic machine chỉ công cụ/dụng cụ dùng để làm."]
},
{
  id: "toeic-w1-026",
  part: "w1",
  scene: "Tại khu vực tải hàng của kho, một nhân viên đang dùng máy dán băng keo (tape gun) để niêm phong một thùng carton lớn. Thùng đã được ghi địa chỉ người nhận bằng bút dày.",
  words: ["seal", "box"],
  sample: "The worker is sealing the box with a tape gun.",
  tips: ["Seal (niêm phong/kín) chia thành is sealing; seal the box (niêm phong thùng) đúng ngữ cảnh kho hàng.", "With a tape gun chỉ dụng cụ; tape gun là súng dán băng keo chuyên dụng."]
},
{
  id: "toeic-w1-027",
  part: "w1",
  scene: "Trong phòng phỏng vấn, một người phụ nữ mặc vest chính thức đang bắt tay với một người nam ngồi tại bàn phỏng vấn. Cả hai đều mỉm cười, trên bàn có hồ sơ CV và một ly nước.",
  words: ["greet", "candidate"],
  sample: "The interviewer is greeting the candidate with a handshake.",
  tips: ["Greet (chào đón) chia thành is greeting; greet the candidate (chào ứng viên) phù hợp bối cảnh phỏng vấn.", "With a handshake (bằng cách bắt tay) chỉ cách thức chào; handshake là bắt tay."]
},
{
  id: "toeic-w1-028",
  part: "w1",
  scene: "Ở sân bay, một hành khách nam đang đặt vali của mình lên băng tải bảo an (conveyor belt) để qua cửa kiểm tra an ninh. Anh ta cởi thắt lưng và bỏ vào khay cùng với ví và điện thoại.",
  words: ["place", "belt"],
  sample: "The passenger is placing his suitcase on the conveyor belt.",
  tips: ["Place (đặt) chia thành is placing; place on (đặt lên) đi với giới từ on.", "Conveyor belt là băng tải; suitcase là vali; his chỉ sở hữu."]
},
{
  id: "toeic-w1-029",
  part: "w1",
  scene: "Trong cửa hàng điện tử, một khách hàng nữ đang thử đeo một chiếc tai nghe không dây (wireless headphones) và nhìn vào điện thoại để kiểm tra kết nối Bluetooth. Nhân viên bán hàng đứng gần đó quan sát.",
  words: ["test", "connection"],
  sample: "The customer is testing the Bluetooth connection on her phone.",
  tips: ["Test (kiểm tra/thử) chia thành is testing; test the connection (kiểm tra kết nối) cụm thường dùng.", "Bluetooth connection là kết nối Bluetooth; on her phone chỉ nơi kiểm tra."]
},
{
  id: "toeic-w1-030",
  part: "w1",
  scene: "Tại một nhà máy sản xuất, một kỹ sư đang cầm máy quét mã vạch (barcode scanner) quét nhãn trên một thành phần (component) trên dây chuyền lắp ráp. Màn hình máy hiển thị màu xanh xác nhận đã quét thành công.",
  words: ["scan", "label"],
  sample: "The engineer is scanning the label with a barcode scanner.",
  tips: ["Scan (quét) chia thành is scanning; scan the label (quét nhãn) đúng ngữ cảnh sản xuất/kho.", "With a barcode scanner chỉ dụng cụ; barcode scanner là máy quét mã vạch."]
},
{
  id: "toeic-s3-007",
  part: "s3",
  context: "A company is reviewing how its staff spend their time, and you are being asked a few questions about meetings at work.",
  questions: [
    "How many meetings do you usually have in a week?",
    "What do you do to prepare for an important meeting?",
    "Some companies are cutting the number of meetings and replacing them with short written updates. What is your opinion of this change?"
  ],
  samples: [
    "About six or seven meetings a week, I think. Two of them are regular team meetings, and the others are short discussions about projects that cannot be solved by email alone.",
    "I read the agenda and the documents that were sent earlier, and I write down two or three questions I want to ask. I also check who will attend, so that I can invite the right person.",
    "I would support it, but only partly. A short written update is quicker, and it gives people time to think, so routine information could certainly be shared that way. However, difficult problems are often solved faster in a meeting, because everyone can ask questions immediately and we avoid long email chains. I would keep a short weekly meeting for discussion and use written updates for simple progress reports."
  ],
  tips: [
    "Câu 1 hỏi số lượng: trả lời bằng một con số cụ thể rồi thêm một chi tiết ngắn; tránh nói Many meetings mà không có ví dụ.",
    "Câu 3 nên dùng cấu trúc cân bằng I would support it, but only partly, rồi đưa một lý do cho mỗi mặt — giám khảo thích câu trả lời có cả hai phía.",
    "Cụm nên dùng: set up a meeting, attend a meeting, run a meeting (chủ trì), take minutes (ghi biên bản), agenda, follow up."
  ],
  tags: ["meetings", "work"]
},
{
  id: "toeic-s3-008",
  part: "s3",
  context: "A human resources team is asking new employees about their first month at the company. You are one of the new employees being interviewed.",
  questions: [
    "How long have you been working at the company?",
    "What helped you most during your first week?",
    "The company is planning a new online training course for new employees. What would you include in it?"
  ],
  samples: [
    "I have been working here for three weeks now, since the first of this month. I am still learning how the different departments in the company work together, so I ask a lot of questions.",
    "My manager was the biggest help. He introduced me to the team on my first day and gave me a small project to finish in my first week, so I learned the systems quickly by using them.",
    "I would include three parts. First, a short video about the company's history and values, so new employees understand the culture before they arrive. Second, a clear guide to the systems and tools we use every day, with step-by-step instructions. Finally, a list of key contacts in each department, so newcomers know who to ask when they have a question instead of sending emails to everyone."
  ],
  tips: [
    "Câu 1 hỏi khoảng thời gian tính đến hiện tại: dùng hiện tại hoàn thành I have been working here for …, không dùng quá khứ đơn.",
    "Câu 3 là câu đề xuất: nêu đúng ba ý bằng First, Second, Finally, mỗi ý có một chi tiết cụ thể như a short video, a clear guide, a list of key contacts.",
    "Cụm nên dùng: new employee, onboarding (quá trình hướng dẫn nhân viên mới), get familiar with, key contacts, step-by-step instructions."
  ],
  tags: ["onboarding", "HR"]
},
{
  id: "toeic-s3-009",
  part: "s3",
  context: "An IT support team is asking employees about the help they received from the service desk. You are answering as an employee who called the desk last week.",
  questions: [
    "How often do you contact the IT help desk?",
    "How quickly did they solve your problem last time?",
    "The company is considering a chatbot for simple IT questions. What would you suggest?"
  ],
  samples: [
    "Not very often, perhaps once or twice a month. It is usually about something simple, such as a password problem or a printer that has stopped working, so it does not take much of my time.",
    "Quite quickly, I would say. I called in the morning and an engineer came to my desk about twenty minutes later, so I was able to start my work before lunch.",
    "I think a chatbot could help with very simple questions, such as resetting a password or connecting to the office network, because the answers are always the same. However, I would not use it for complicated problems. I would make sure there is a button to reach a real person quickly, and that the chatbot clearly says when it cannot help, so that employees do not waste time repeating their problem."
  ],
  tips: [
    "Câu 2 hỏi quá khứ: dùng I called, an engineer came và thêm mốc thời gian about twenty minutes later để câu trả lời có số liệu.",
    "Câu 3 nên nêu giới hạn của giải pháp mới, không chỉ ca ngợi: I think it could help …, but I would not use it for …",
    "Cụm nên dùng: contact the IT help desk, reset a password, log a ticket (mở phiếu yêu cầu), IT support, get back to me."
  ],
  tags: ["IT support", "work"]
},
{
  id: "toeic-s3-010",
  part: "s3",
  context: "The finance department is asking employees who travel for work about the expense report system. You are answering as a member of the sales team.",
  questions: [
    "How often do you travel for work?",
    "What do you find most difficult about the expense report system?",
    "The company is thinking of giving employees a company card for business trips. What would you advise?"
  ],
  samples: [
    "About once a month, usually to visit clients in another city. Most of my trips last two days, and I normally travel by train because the stations are close to the offices.",
    "Keeping all the receipts, I would say. I collect them during the trip, but by the end of the week I often forget which meal belongs to which day, so I spend a long time checking the details.",
    "I think it would be a good idea, as long as there are clear rules. A company card saves time, because employees do not pay from their own money and wait for a refund. On the other hand, the company should set a daily limit and explain what can be paid with the card. I would also keep the same approval process, so that managers still see the cost before the trip is confirmed."
  ],
  tips: [
    "Câu 2 hỏi điểm khó: đưa vấn đề lên đầu câu (Keeping all the receipts, I would say) rồi giải thích hậu quả — cụ thể hơn nhiều so với It is difficult.",
    "Câu 3 cần hai mặt: lợi ích saves time, no refund, và điều kiện kiểm soát daily limit, approval process.",
    "Cụm nên dùng: business trip, expense report, receipt, claim back (xin hoàn tiền), daily limit, refund, get approval."
  ],
  tags: ["business travel", "finance"]
},
{
  id: "toeic-s3-011",
  part: "s3",
  context: "A bank is asking its customers about their experience with mobile banking. You are answering a short survey by telephone.",
  questions: [
    "How often do you use your bank's mobile app?",
    "What do you mainly use it for?",
    "The bank is thinking of closing some branches because more customers use the app. What is your opinion?"
  ],
  samples: [
    "Almost every day. I check my balance in the morning and pay bills at the weekend, so I hardly ever go to a branch now, except when I need to sign a document.",
    "Mostly payments and transfers. I send money to my family once a month, and I also use the app to check that my salary has arrived, which is much faster than waiting for a paper statement.",
    "I understand why the bank wants to do it, because running branches is expensive. However, I would keep at least one branch in each area. Not everyone is comfortable with apps, especially older customers, and some services, such as a mortgage or a lost card, still need a person. I would also offer free help at the branch for anyone who wants to learn how to use the app."
  ],
  tips: [
    "Chủ đề ngân hàng hay dùng hiện tại đơn và hiện tại hoàn thành: I check my balance, my salary has arrived — hai thì này nên luyện cho đúng.",
    "Câu 3 là câu phản biện có nhượng bộ: I understand why …, but I would keep …; tránh nói They should not close any branches.",
    "Cụm nên dùng: check your balance, transfer money, pay a bill, standing order (chuyển tiền định kỳ), branch, withdraw cash."
  ],
  tags: ["banking"]
},
{
  id: "toeic-s3-012",
  part: "s3",
  context: "An insurance company is asking customers who renewed their policy this year about the service they received. You are one of the customers.",
  questions: [
    "What kind of insurance do you have with this company?",
    "How did you arrange your renewal this year?",
    "Some customers prefer to manage everything online. What would you suggest the company improve first?"
  ],
  samples: [
    "I have car insurance, which covers my small company van as well. I have been with the company for four years, and I have never had a problem with a claim.",
    "Online, in the end. I received a letter with the new price, but it was higher than last year, so I compared a few other companies first and then called your office to ask about a discount.",
    "I would improve the website first, because it is still slow when I upload documents. The online renewal form is good, but it does not show clearly what is included in the price, so I have to call and ask. I would also add a simple message after a claim, telling the customer what happens next and when to expect a reply. Small changes like that would make the service feel more reliable."
  ],
  tips: [
    "Từ vựng bảo hiểm: policy (hợp đồng bảo hiểm), premium (phí), cover (bảo hiểm cho), claim (yêu cầu bồi thường), renew (gia hạn).",
    "Câu 2 có thể kể theo trình tự I received a letter …, but …, so I compared … — trình tự này nghe rất tự nhiên và đúng văn phong công sở.",
    "Câu 3 nên chọn một điểm cụ thể (website) rồi mới nói ý phụ, thay vì liệt kê năm sáu thứ trong 30 giây."
  ],
  tags: ["insurance"]
},
{
  id: "toeic-s3-013",
  part: "s3",
  context: "The city transport authority is asking residents about their daily journey to work. You are answering as a passenger who uses public transport every day.",
  questions: [
    "How do you usually travel to work?",
    "How long does your journey take?",
    "The city plans to add more buses on the main routes next year. What else would you suggest?"
  ],
  samples: [
    "I take the number 8 bus every morning, and then I change to the metro at Central Station. The bus stop is a five-minute walk from my apartment, so it is quite convenient for me.",
    "About forty-five minutes, door to door. The bus is usually on time, but in the winter the traffic on the bridge can add fifteen minutes, so I leave home earlier.",
    "More buses would certainly help, but I would also suggest better information at the stops. The digital boards are often broken or show the wrong time, so passengers cannot plan. I would add real-time updates in the app and a clear map at each station. Finally, the fare for changing buses is expensive, and a cheaper transfer ticket would encourage people to leave their cars at home."
  ],
  tips: [
    "Nói thời gian tự nhiên: About forty-five minutes, door to door hoặc It takes about half an hour; đừng dịch từng chữ từ tiếng Việt.",
    "Câu 3 nên nêu một ý chính rồi một ý phụ: better information at the stops, and a cheaper transfer ticket.",
    "Cụm nên dùng: change to (đổi tuyến), get on/off, platform, real-time information, fare, rush hour, delay."
  ],
  tags: ["transport"]
},
{
  id: "toeic-s3-014",
  part: "s3",
  context: "A hotel is asking recent guests about their stay. You are answering a short questionnaire as a guest who stayed there for three nights.",
  questions: [
    "When did you stay at the hotel, and why?",
    "What did you think of the facilities?",
    "The hotel is planning to add a small gym and a business lounge. Which would be more useful, and why?"
  ],
  samples: [
    "I stayed there for three nights in early September for a training course near the city centre. The hotel was close to the conference centre, so I could walk to the course every morning.",
    "The room was clean and quiet, and the bed was comfortable. The restaurant was good as well, although the breakfast ended quite early, at nine o'clock, so I missed it once. The free wi-fi worked well in every room.",
    "I would choose the business lounge, because most of my colleagues travel for work and need a quiet place to make calls or print a document. A gym is nice, but guests can go for a run outside if the weather is good. If you add the lounge, I would keep it open from six in the morning until ten at night, and include free coffee and a printer. That would attract more business travellers."
  ],
  tips: [
    "Câu 1 hỏi hai thông tin (thời gian và lý do): trả lời đủ cả hai trong một câu, dùng for three nights và in early September.",
    "Câu 2 nêu ưu điểm rồi một nhược điểm nhỏ bằng although — giọng điệu cân bằng và tự nhiên hơn khen hết.",
    "Cụm nên dùng: facilities (cơ sở vật chất), check in / check out, reservation, housekeeping (dọn phòng), wi-fi, business centre."
  ],
  tags: ["hotel", "travel"]
},
{
  id: "toeic-s4-007",
  part: "s4",
  info: `Hybrid Work Policy — Employee Guide
Effective from: Monday, 1 July

Eligibility: employees with at least six months of service
Office days: minimum two days per week (team decides which days)
Remote days: up to three days, must be agreed with manager
Core hours: 10:00 a.m. to 3:00 p.m. (available on chat and email)
Equipment: company provides one monitor, keyboard, and mouse for home office
Request form: submit via HR portal at least five working days before change

Please keep your calendar updated so colleagues know where you are.`,
  questions: [
    "How many days per week must eligible employees work from the office?",
    "What equipment does the company provide for the home office?",
    "Please tell me the core hours, the request process, and who decides the office days."
  ],
  samples: [
    "Eligible employees need to come to the office at least two days each week. The exact days are decided together with the team, so it can be Monday and Wednesday or Tuesday and Thursday depending on what works best.",
    "The company provides one monitor, a keyboard, and a mouse for your home office. If you need anything else, you should talk to your manager and submit a request through the HR portal.",
    "Core hours are from ten in the morning to three in the afternoon, when everyone must be reachable on chat and email. The team decides which days are office days, and if you want to change your schedule you need to fill in the request form on the HR portal at least five working days in advance."
  ],
  tips: [
    "Câu trả lời nên dùng các cụm như at least, up to, agreed with để thể hiện sự linh hoạt của chính sách.",
    "Khi nói về quy trình, hãy dùng must submit, at least five working days before — đây là ngôn ngữ chính sách chuẩn.",
    "Từ vựng hay gặp: eligibility, core hours, remote work, home office setup, HR portal, calendar sync."
  ],
  tags: ["hybrid work", "policy"]
},
{
  id: "toeic-s4-008",
  part: "s4",
  info: `IT Helpdesk — Support Request Form
Service hours: Monday to Friday, 8:00 a.m. to 6:00 p.m.
Emergency line (system down): 555-0199 (24 hours)

How to submit a ticket
1. Open the IT Portal at it-support.company.com
2. Choose category: Hardware, Software, Access, or Network
3. Fill in: device name, error message, and when it started
4. Attach a screenshot if possible
5. Click Submit — you will receive a ticket number by email

Response targets
- Critical (system down): within 1 hour
- High (cannot work): within 4 hours
- Normal (general question): within 1 business day

For password reset, use the self-service link on the login page.`,
  questions: [
    "What is the phone number for system emergencies?",
    "What information must you provide when submitting a ticket?",
    "Please tell me the three priority levels and their response times."
  ],
  samples: [
    "For system emergencies, you should call 555-0199. This line is available twenty-four hours a day, even outside normal service hours.",
    "You need to choose a category, write the device name, describe the error message, and say when the problem started. If you can, attach a screenshot so the team can see exactly what is happening.",
    "There are three levels. Critical issues like a system down get a response within one hour. High priority, when you cannot work, is within four hours. Normal requests such as general questions are answered within one business day."
  ],
  tips: [
    "Luyện đọc số điện thoại theo từng cụm: five five five, zero one nine nine.",
    "Câu ba cần liệt kê đúng ba mức độ và thời gian; hãy dùng within one hour, within four hours, within one business day.",
    "Từ vựng: ticket, category, screenshot, priority, response time, self-service, password reset."
  ],
  tags: ["IT support", "helpdesk"]
},
{
  id: "toeic-s4-009",
  part: "s4",
  info: `Business Travel Expense Reimbursement
Submit within: 30 calendar days after trip ends
Required documents: original receipts, boarding passes, and approved travel request form

Daily limits (per person)
- Meals: breakfast $15, lunch $20, dinner $35
- Local transport: $25 (taxi, bus, train)
- Hotel: up to $180 per night (major cities), $130 (other areas)

Non-reimbursable: alcohol, minibar, personal entertainment, traffic fines
Approval: manager signs, then Finance processes within 10 business days
Payment: direct deposit to salary account

Contact: Finance team at finance@company.com or extension 224.`,
  questions: [
    "What is the deadline for submitting expense claims?",
    "How much can you claim for dinner per day?",
    "Please tell me the daily limits for meals and hotel, and what expenses are not reimbursed."
  ],
  samples: [
    "You must submit your claim within thirty calendar days after the trip ends. Make sure you keep all original receipts and boarding passes, plus the approved travel request form.",
    "The daily limit for dinner is thirty-five dollars. Breakfast is fifteen and lunch is twenty, so the total for meals per day is seventy dollars if you claim all three.",
    "For meals, breakfast is fifteen dollars, lunch twenty, and dinner thirty-five. Hotel is up to one hundred eighty dollars per night in major cities, or one hundred thirty in other areas. Alcohol, minibar items, personal entertainment, and traffic fines are not reimbursed."
  ],
  tips: [
    "Số tiền đọc rõ từng loại: fifteen dollars, twenty dollars, thirty-five dollars, one hundred eighty dollars.",
    "Câu ba cần bao gồm cả meals và hotel, đồng thời nêu rõ non-reimbursable items — đây là thông tin quan trọng trong chính sách chi tiêu.",
    "Từ vựng: reimbursement, calendar days, original receipts, boarding pass, daily limit, non-reimbursable, direct deposit."
  ],
  tags: ["expense", "travel"]
},
{
  id: "toeic-s4-010",
  part: "s4",
  info: `New Employee Onboarding Schedule — Week One
Monday, 12 August
9:00 – 10:00  Welcome and company overview (Main Hall, HR Director)
10:15 – 11:15  Benefits and payroll (Room 101, Benefits Team)
11:30 – 12:30  IT setup: laptop, email, VPN (Computer Lab 1)
1:30 – 2:30 p.m.  Lunch with buddy and team
2:30 – 3:30 p.m.  Office tour and security badge

Tuesday, 13 August
9:00 – 11:00  Product training (Session 1)
11:15 – 12:00  Compliance and data privacy (Room 205)
1:00 – 3:00 p.m.  Product training (Session 2)

Wednesday to Friday: team-specific training and shadowing.
All sessions are mandatory. Please arrive five minutes early.`,
  questions: [
    "Where does the welcome session take place on Monday?",
    "What time is the IT setup session on the first day?",
    "Please tell me the schedule for Monday and Tuesday, including times, topics, and locations."
  ],
  samples: [
    "The welcome session is in the Main Hall, and it is led by the HR Director. It starts at nine and finishes at ten o'clock.",
    "The IT setup session is from eleven thirty to twelve thirty, in Computer Lab 1. You will get your laptop, set up email, and configure the VPN there.",
    "On Monday, the day starts at nine with welcome and company overview in the Main Hall. Then benefits and payroll at ten fifteen in Room 101. IT setup is at eleven thirty in Computer Lab 1. After lunch with your buddy, there is an office tour at two thirty. On Tuesday, product training session one is from nine to eleven, compliance at eleven fifteen in Room 205, and product training session two from one to three in the afternoon."
  ],
  tips: [
    "Khi tóm tắt lịch trình nhiều buổi, hãy nhóm theo ngày: On Monday, On Tuesday — sau đó mới kể giờ, chủ đề, phòng.",
    "Luyện các cụm thời gian: ten fifteen, eleven thirty, one p.m., two thirty; và nối bằng then, after that, followed by.",
    "Từ vựng: onboarding, mandatory, buddy, shadowing, compliance, data privacy, VPN, session."
  ],
  tags: ["onboarding", "training"]
},
{
  id: "toeic-s4-011",
  part: "s4",
  info: `Greenfield Bank — Personal Loan Offer
Loan amount: $5,000 to $50,000
Interest rate: from 6.9% per year (fixed)
Term: 12 to 60 months
No origination fee, no prepayment penalty

Example: $20,000 over 36 months at 7.5% → monthly payment $621.50, total interest $2,374

Eligibility: age 21 to 65, minimum income $30,000 per year, employed at least 6 months
Documents needed: ID, last 3 pay slips, bank statement (3 months)
Apply online at greenfieldbank.com/loan or visit any branch
Decision within 24 hours. Funds transferred next business day after signing.`,
  questions: [
    "What is the minimum annual income required to apply?",
    "How long does it take to get a decision on the application?",
    "Please tell me the loan amount range, interest rate, and an example of monthly payment."
  ],
  samples: [
    "You need a minimum income of thirty thousand dollars per year. You also have to be between twenty-one and sixty-five, and employed for at least six months.",
    "The bank gives a decision within twenty-four hours. After you sign the agreement, the money is transferred on the next business day.",
    "You can borrow from five thousand to fifty thousand dollars. The interest rate starts at six point nine percent per year, fixed. For example, twenty thousand dollars over thirty-six months at seven point five percent gives a monthly payment of six hundred twenty-one dollars fifty cents."
  ],
  tips: [
    "Đọc phần trăm đúng: six point nine percent, seven point five percent — đừng đọc six point nine per cent.",
    "Câu ba cần bao gồm range, rate, và ví dụ cụ thể; đây là thông tin khách hàng quan tâm nhất khi so sánh vay.",
    "Từ vựng: origination fee, prepayment penalty, eligibility, pay slip, bank statement, fixed rate, monthly payment."
  ],
  tags: ["bank", "loan"]
},
{
  id: "toeic-s4-012",
  part: "s4",
  info: `City Hospital — Outpatient Appointment Guide
Booking: call 555-0133 (7:00 a.m. to 7:00 p.m.) or use the patient portal
Walk-in hours: Monday to Friday, 8:00 a.m. to 11:00 a.m. (limited slots)

What to bring: health insurance card, photo ID, referral letter (if any), list of current medicines
Arrival: check in at the kiosk 15 minutes before your appointment
Cancellation: at least 24 hours notice, otherwise a $25 fee applies

Departments and typical wait times
- General Practice: 1 to 2 weeks
- Cardiology: 3 to 4 weeks
- Dermatology: 4 to 6 weeks
- Orthopedics: 2 to 3 weeks

Prescription refill: request via portal or call pharmacy at 555-0144 (48 hours notice).`,
  questions: [
    "What are the walk-in hours for outpatient visits?",
    "How much is the fee if you cancel without 24 hours notice?",
    "Please tell me the typical wait times for Cardiology and Dermatology, and what documents you need to bring."
  ],
  samples: [
    "Walk-in hours are Monday to Friday, from eight to eleven in the morning. However, slots are limited, so it is better to book in advance if you can.",
    "If you cancel without giving at least twenty-four hours notice, there is a twenty-five dollar fee. You can cancel by calling the booking line or using the patient portal.",
    "For Cardiology, the typical wait is three to four weeks. For Dermatology, it is four to six weeks. You should bring your health insurance card, a photo ID, a referral letter if you have one, and a list of any medicines you are currently taking."
  ],
  tips: [
    "Câu trả lời nên đọc rõ tuần: one to two weeks, three to four weeks — không đọc one two weeks.",
    "Khi nói về phí phạt, dùng there is a twenty-five dollar fee hoặc a twenty-five dollar fee applies.",
    "Từ vựng: outpatient, walk-in, referral letter, prescription refill, kiosk, cancellation fee, patient portal."
  ],
  tags: ["hospital", "appointment"]
},
{
  id: "toeic-s4-013",
  part: "s4",
  info: `Metro Transit — Monthly Pass Options
Adult monthly pass: $85 (unlimited rides on bus and subway)
Student monthly pass: $55 (with valid student ID)
Senior monthly pass: $40 (age 65+, with ID)
Single ride: $2.75 (bus), $3.00 (subway)
Day pass: $12.00 (unlimited rides for one calendar day)

Purchase: ticket machines at stations, mobile app, or customer center at Central Station
Auto-renew: available on the app, charged on the 1st of each month
Lost card: $5 replacement fee, balance transferred to new card
Refund: only for unused full months, $5 processing fee applies`,
  questions: [
    "How much does a student monthly pass cost?",
    "Where can you buy a monthly pass?",
    "Please tell me the prices of the adult, student, and senior monthly passes, and the single ride fares."
  ],
  samples: [
    "A student monthly pass costs fifty-five dollars. You need to show a valid student ID when you buy it and when you use it.",
    "You can buy it at ticket machines in any station, on the mobile app, or at the customer center at Central Station.",
    "The adult monthly pass is eighty-five dollars for unlimited bus and subway rides. The student pass is fifty-five dollars with a student ID. The senior pass is forty dollars for people sixty-five and older. A single bus ride is two dollars seventy-five, and a single subway ride is three dollars."
  ],
  tips: [
    "Đọc giá tiền đúng: eighty-five dollars, fifty-five dollars, forty dollars, two dollars seventy-five, three dollars.",
    "Câu ba cần so sánh ba loại monthly pass và cả single ride; dùng unlimited rides để nhấn mạnh lợi ích của pass.",
    "Từ vựng: monthly pass, single ride, day pass, auto-renew, replacement fee, processing fee, valid ID."
  ],
  tags: ["transit", "transport"]
},
{
  id: "toeic-s4-014",
  part: "s4",
  info: `Sunrise Hotel — Conference Package
Silver package: $120 per person (full day)
- Meeting room (up to 20 people), projector, screen, flip chart
- Morning coffee, lunch buffet, afternoon tea
- Free Wi-Fi, parking for 10 cars

Gold package: $160 per person (full day)
- Everything in Silver, plus: dedicated technician, video conferencing kit
- Upgraded lunch with three main courses, premium coffee break
- Parking for 20 cars, welcome drink on arrival

Platinum package: $220 per person (full day)
- Everything in Gold, plus: separate breakout room, live streaming support
- Customized menu, premium open bar (4:00 to 6:00 p.m.)
- Parking for 30 cars, VIP lounge access

All packages include: notepads, pens, bottled water
Booking: contact events@sunrisehotel.com or call 555-0177 (minimum 10 people)
Cancellation: free up to 14 days before, 50% within 7 days, no refund within 48 hours.`,
  questions: [
    "What is included in the Silver package lunch?",
    "How many cars can park for free with the Gold package?",
    "Please tell me the price and the main differences between the three conference packages."
  ],
  samples: [
    "The Silver package includes a lunch buffet. It also has morning coffee and afternoon tea, so you get food and drinks throughout the day.",
    "With the Gold package, parking is free for twenty cars. The Silver package only has ten, and Platinum has thirty.",
    "The Silver package is one hundred twenty dollars per person and includes a meeting room for up to twenty people, a projector, lunch buffet, and parking for ten cars. The Gold package is one hundred sixty dollars and adds a dedicated technician, video conferencing kit, upgraded lunch, and parking for twenty cars. The Platinum package is two hundred twenty dollars and adds a breakout room, live streaming, customized menu, open bar, and parking for thirty cars."
  ],
  tips: [
    "Khi so sánh các gói, hãy dùng Silver includes ..., Gold adds ..., Platinum adds ... — cấu trúc này giúp người nghe thấy rõ sự nâng cấp.",
    "Đọc giá: one hundred twenty, one hundred sixty, two hundred twenty dollars per person.",
    "Từ vựng: conference package, breakout room, video conferencing kit, dedicated technician, open bar, cancellation policy, VIP lounge."
  ],
  tags: ["hotel", "conference"]
},
{
  id: "toeic-w3-007",
  part: "w3",
  prompt: "Some companies now allow employees to work from home several days a week. Do you think this hybrid work arrangement is beneficial for both employees and employers?",
  outline: [
    "Làm việc hybrid tiết kiệm thời gian đi lại và chi phí",
    "Nhân viên cân bằng công việc và cuộc sống tốt hơn",
    "Cần công cụ và quy tắc rõ ràng để hợp tác nhóm hiệu quả",
    "Một số vai trò không phù hợp làm việc từ xa",
    "Kết luận: hybrid tốt nếu được quản lý đúng cách"
  ],
  sample: `I believe a hybrid work arrangement can benefit both employees and employers when it is designed carefully. Giving people the option to work from home part of the week helps them manage personal responsibilities, but the company must also protect teamwork and communication.

First, hybrid schedules reduce commuting time and cost. Employees who travel long distances save several hours each week and spend less on fuel or transit fares. For example, a project manager who lives forty minutes from the office now works from home on Tuesdays and Thursdays. She uses the saved time to prepare for meetings and has more energy for focused tasks. She also feels less rushed in the morning and can start her day earlier when working remotely.

Second, people often concentrate better on complex work in a quiet home environment. An analyst may complete a detailed spreadsheet or write a report with fewer interruptions than in an open office. When the team gathers on office days, they can use that time for brainstorming, quick decisions, and building relationships. This mix of deep work and collaboration can raise overall productivity.

However, hybrid only works if expectations are clear. Managers should agree on core hours when everyone is reachable, choose reliable tools for video calls and file sharing, and track results rather than hours logged. If a team member is unavailable during a critical discussion, the whole group slows down. Companies also need to ensure that remote employees still receive the same opportunities for learning and promotion as those who come to the office more often.

Some roles, such as reception, laboratory work, and equipment maintenance, require physical presence. Hybrid should be offered where the job allows it, with fair guidelines for all departments.

In conclusion, I support hybrid work because it gives employees flexibility while keeping the benefits of in-person interaction. Success depends on clear communication rules, shared tools, and performance measured by outcomes. When these conditions exist, both people and the organization gain.`,

  tips: [
    "Mở bài bằng I believe a hybrid work arrangement can benefit both sides when it is designed carefully; nêu quan điểm rõ ràng và điều kiện thành công.",
    "Dùng First, Second, However, In conclusion để tạo cấu trúc 5 đoạn; mỗi đoạn thân bài có một lý do chính và một ví dụ cụ thể.",
    "Ví dụ nên lấy từ bối cảnh văn phòng: project manager, analyst, core hours — từ vựng TOEIC phổ biến.",
    "Thừa nhận ngoại lệ (reception, lab work) để bài luận cân bằng và thực tế."
  ],
  tags: ["hybrid work", "workplace"]
},

{
  id: "toeic-w3-008",
  part: "w3",
  prompt: "Many companies provide IT helpdesk support to their employees. Some people think this service should be available twenty-four hours a day. Others believe standard business hours are enough. Which view do you agree with?",
  outline: [
    "Hỗ trợ 24/7 cần thiết cho nhân viên ca đêm và sự cố khẩn cấp",
    "Chi phí vận hành liên tục rất cao so với lợi ích thực tế",
    "Hầu hết vấn đề IT không cần giải quyết ngay lập tức",
    "Giải pháp thay thế: tự phục vụ và hỗ trợ ưu tiên cho sự cố nghiêm trọng",
    "Kết luận: giờ làm việc chuẩn là đủ, bổ sung kênh khẩn cấp"
  ],
  sample: `I agree that standard business hours are sufficient for most IT helpdesk services, although companies should provide a clear emergency channel for critical issues. Running a full twenty-four-hour desk adds significant cost while only a small number of requests actually need immediate attention outside normal hours.

To begin with, the majority of IT questions can wait until the next business day. Forgotten passwords, software installation requests, and printer setup issues do not stop the entire organization from functioning. If an employee cannot print a document at ten in the evening, they can usually complete the task the following morning. At my current workplace, the helpdesk analyzed six months of tickets and found that fewer than three percent arrived after six p.m., and most of those were routine.

However, some situations do require faster response. A server outage that affects an e-commerce website or a security alert on a company laptop may need action within minutes. Instead of staffing a full night shift, a company can define a short list of critical incidents and assign an on-call engineer who receives alerts by phone. This approach covers true emergencies without the expense of a round-the-clock desk.

I also think self-service options reduce the need for extended hours. A well-organized knowledge base with step-by-step guides for common tasks lets employees solve simple problems themselves at any time. Many companies also use chatbots that can reset passwords or suggest solutions based on keywords. These tools are available twenty-four hours a day at a fraction of the cost of human operators.

In conclusion, a standard helpdesk schedule meets most needs, especially when combined with self-service resources and an on-call process for critical incidents. Companies should focus their budget on fast response during peak hours and clear escalation paths for the rare events that truly cannot wait.`,

  tips: [
    "Chọn một lập trường rõ ràng: I agree that standard business hours are sufficient…; tránh lưỡng lự.",
    "Dùng To begin with, However, I also think, In conclusion để chuyển ý; mỗi đoạn một lập luận.",
    "Ví dụ nên có số liệu (fewer than three percent) để tăng tính thuyết phục.",
    "Đề xuất giải pháp thực tế (on-call engineer, knowledge base, chatbot) thể hiện tư duy giải quyết vấn đề."
  ],
  tags: ["IT support", "helpdesk"]
},

{
  id: "toeic-w3-009",
  part: "w3",
  prompt: "Banks often charge fees for services such as monthly account maintenance, ATM withdrawals at other banks, and international transfers. Do you think these fees are reasonable, or should basic banking services be free?",
  outline: [
    "Ngân hàng có chi phí vận hành và rủi ro, phí giúp duy trì dịch vụ",
    "Một số phí cơ bản quá cao gây khó khăn cho người thu nhập thấp",
    "Cạnh tranh và ngân hàng số đang ép giảm phí",
    "Khách hàng có thể tránh phí bằng cách chọn tài khoản phù hợp",
    "Kết luận: phí hợp lý nếu minh bạch và có lựa chọn miễn phí"
  ],
  sample: `I believe banking fees are reasonable when they are transparent and customers have genuine alternatives, but basic services should remain accessible to everyone. Banks incur real costs for security, technology, compliance, and staff, and fees help cover those expenses.

First, running a bank is not free. Every transaction requires fraud monitoring, data protection, and regulatory reporting. When a customer uses an ATM from another network, the bank pays an interchange fee to the ATM owner. If a transfer crosses borders, multiple institutions handle the money and check for compliance. Charging a fee for these specific services reflects the actual cost rather than forcing all customers to subsidize them through higher account minimums or lower interest rates.

At the same time, fees for basic access can burden people with limited income. A monthly maintenance fee of ten or fifteen dollars may seem small, but it adds up for someone living paycheck to paycheck. In many countries, regulators now require banks to offer a no-fee basic account with essential features such as deposits, withdrawals, and a debit card. Competition from digital banks has also pushed traditional banks to waive fees when customers set up direct deposit or maintain a modest balance.

Customers can often avoid fees by choosing the right account and using in-network ATMs. Reading the fee schedule before opening an account and setting up alerts for low balances are practical habits. Banks should make fee information easy to find and explain how to qualify for waivers in plain language.

In conclusion, fees for specialized or optional services are fair because they match real costs. Core banking access, however, should not depend on a customer's ability to pay a monthly charge. A transparent fee structure with a genuine free option protects both the bank's sustainability and the public's financial inclusion.`,

  tips: [
    "Nêu quan điểm cân bằng: I believe banking fees are reasonable when they are transparent and customers have genuine alternatives.",
    "Dùng First, At the same time, Customers can often, In conclusion cho cấu trúc 4–5 đoạn.",
    "Ví dụ cụ thể: monthly maintenance fee, interchange fee, direct deposit waiver — từ vựng ngân hàng TOEIC.",
    "Nhắc đến going concern (digital banks, regulators) để bài luận có chiều sâu thực tế."
  ],
  tags: ["banking", "fees"]
},

{
  id: "toeic-w3-010",
  part: "w3",
  prompt: "Patients often wait a long time to see a doctor, even with an appointment. Some people think hospitals should guarantee a maximum waiting time. Others say this is unrealistic due to emergencies. What is your opinion?",
  outline: [
    "Thời gian chờ quá lâu gây căng thẳng và ảnh hưởng điều trị",
    "Bệnh viện không thể kiểm soát được ca cấp cứu và biến chứng",
    "Có thể cải thiện bằng quản trị lịch hẹn tốt hơn và phân luồng",
    "Cam kết thời gian chờ tối đa có thể ép bác sĩ vội vã",
    "Kết luận: nên giảm chờ thực tế thay vì cam kết cứng nhắc"
  ],
  sample: `I believe hospitals should work to reduce actual waiting times rather than promise a strict maximum. Long waits frustrate patients and can delay treatment, but a rigid guarantee may create unintended pressure on medical staff and reduce the quality of care.

To begin with, excessive waiting is a real problem. Patients who arrive on time for a scheduled appointment may sit for an hour or more while earlier visits run long. This wastes their time, increases anxiety, and can discourage people from seeking follow-up care. At a clinic I visited, the receptionist showed a screen with current wait times, which helped patients decide whether to stay or reschedule. Transparency alone does not shorten the wait, but it respects the patient's time.

However, emergencies are unpredictable. A doctor who is seeing a routine patient may need to leave immediately for a trauma case or a complicated delivery. If the hospital must meet a fixed wait-time target, the physician might rush the current appointment or refer the patient elsewhere to avoid a penalty. Neither outcome serves the patient well. Flexibility is essential in clinical settings.

Practical improvements can make a difference without rigid rules. Staggering appointment slots, grouping similar visit types, and using a triage nurse to handle simple questions before the doctor enters the room can smooth the flow. Some hospitals also send text updates when the schedule shifts, so patients can adjust their arrival. These steps address the root cause instead of imposing a number.

In conclusion, I support efforts to minimize waiting through better scheduling, clear communication, and adequate staffing. A guaranteed maximum wait time sounds appealing but risks compromising clinical judgment. The goal should be a system where most patients are seen promptly, and unexpected delays are explained honestly.`,

  tips: [
    "Chọn lập trường: I believe hospitals should work to reduce actual waiting times rather than promise a strict maximum.",
    "Dùng To begin with, However, Practical improvements, In conclusion; thừa nhận thực tế y tế (emergencies are unpredictable).",
    "Ví dụ thực tế: receptionist showing wait times, triage nurse, text updates — từ vựng y tế, hành chính.",
    "Tránh tuyệt đối hóa: không nói eliminate all waits, mà nói minimize waiting through better scheduling."
  ],
  tags: ["healthcare", "waiting time"]
},

{
  id: "toeic-w3-011",
  part: "w3",
  prompt: "Public transportation in many cities is crowded, unreliable, or expensive. Some people think the government should make it completely free for everyone. Others believe users should pay a fair share. Which view do you agree with?",
  outline: [
    "Miễn phí khuyến khích dùng xe buýt/tàu, giảm kẹt xe và ô nhiễm",
    "Chi phí vận hành lớn, tiền thuế phải bao phủ nếu miễn phí hoàn toàn",
    "Vé rẻ cho người thu nhập thấp, giá đầy đủ cho người có điều kiện",
    "Đầu tư cải thiện chất lượng quan trọng hơn là miễn phí",
    "Kết luận: không nên miễn phí hoàn toàn; nên giá phân cấp và đầu tư dịch vụ"
  ],
  sample: `I believe public transportation should not be completely free, but fares should be affordable for low-income riders and the system should be funded through a mix of user fees and public investment. Making transit free for everyone sounds generous, yet it shifts the full cost to taxpayers without guaranteeing better service.

First, fares cover part of the daily operating cost. Buses and trains need fuel, maintenance, driver salaries, and cleaning. If every ride is free, the city must pay the entire bill from general taxes. That money competes with schools, hospitals, and housing. In a mid-sized city I know, the transit agency estimated that eliminating fares would require an additional forty million dollars per year, which would mean a property tax increase or cuts elsewhere.

Second, a small price helps manage demand. When something is free, people may use it for very short trips they could walk, crowding vehicles and slowing service for commuters who have no alternative. A modest fare encourages riders to combine trips or choose the most efficient route. Many cities already offer discounted passes for students, seniors, and people receiving assistance, so cost is not a barrier for those who need help most.

I think the priority should be reliability and coverage. A bus that comes every ten minutes and reaches employment centers is more valuable than a free bus that runs once an hour. Investing in dedicated lanes, real-time tracking, and weekend service attracts more riders and reduces car dependence. Revenue from fares can be reinvested in these improvements.

In conclusion, I support a balanced approach: keep fares reasonable, provide targeted discounts, and use both fare revenue and public funding to build a transit system that people actually want to use. Free rides alone do not solve crowding or unreliability.`,

  tips: [
    "Nêu quan điểm: I believe public transportation should not be completely free, but fares should be affordable…; nêu cả hai khía cạnh.",
    "Dùng First, Second, I think, In conclusion; ví dụ có số liệu (forty million dollars per year) tăng sức nặng.",
    "Phân biệt free for everyone vs. targeted discounts — thể hiện tư duy chính sách.",
    "Nhấn mạnh reliability and coverage quan trọng hơn miễn phí; đây là lập luận thực tế TOEIC hay gặp."
  ],
  tags: ["public transport", "policy"]
},

{
  id: "toeic-w3-012",
  part: "w3",
  prompt: "Local governments often organize community events such as festivals, markets, and sports tournaments. Some people think these events are a good use of public money. Others believe the funds should go to essential services instead. What is your opinion?",
  outline: [
    "Sự kiện cộng đồng tạo sự gắn kết, hỗ trợ kinh tế địa phương",
    "Chi phí tổ chức có thể cao, cần minh bạch ngân sách",
    "Dịch vụ thiết yếu (y tế, giáo dục, an ninh) phải ưu tiên",
    "Có thể tìm tài trợ tư nhân và phí tham gia để giảm gánh ngân sách",
    "Kết luận: tổ chức sự kiện hợp lý nếu cân đối ngân sách và có lợi ích rõ ràng"
  ],
  sample: `I believe community events are a worthwhile use of public funds when they are well planned and balanced with essential services. Festivals and markets bring people together, support local businesses, and improve quality of life, but they should not crowd out spending on health, safety, or education.

To begin with, public gatherings create social connections that are hard to measure but easy to feel. A summer street fair gives neighbors a reason to talk, lets children play in a safe space, and showcases local artisans. Vendors often report their highest sales of the year during these events. In one town I know, a weekend food festival attracted visitors from nearby cities, and the increased foot traffic helped several new cafes stay open through a slow season.

However, organizing events costs money. Permits, security, sanitation, stage rental, and promotion can add up quickly. If a city spends a large portion of its discretionary budget on a single celebration while roads need repair or a community center needs renovation, residents may question the priority. Transparency about the budget and expected benefits helps maintain trust.

Many communities reduce the public share by seeking sponsorships, charging vendor fees, or applying for cultural grants. A local business might sponsor a stage in exchange for signage, and a nonprofit could run a volunteer crew. These partnerships stretch the budget and give more stakeholders a reason to make the event succeed.

In conclusion, I support funding community events as part of a balanced municipal budget. They strengthen civic life and the local economy, but they must be sized appropriately and supplemented with non-tax revenue. When officials show how each dollar serves the public, both essential services and shared celebrations can coexist.`,

  tips: [
    "Mở bài: I believe community events are a worthwhile use of public funds when they are well planned and balanced with essential services.",
    "Dùng To begin with, However, Many communities, In conclusion; ví dụ cụ thể: summer street fair, food festival, vendor fees.",
    "Từ vựng: discretionary budget, sponsorships, civic life, foot traffic — phù hợp chủ đề public administration.",
    "Thừa nhận trade-off (events vs. roads, community center) để bài luận thực tế, không lý tưởng hóa."
  ],
  tags: ["community", "public spending"]
},

{
  id: "toeic-w3-013",
  part: "w3",
  prompt: "When booking a hotel, some travelers prefer to pay a higher rate that includes free cancellation. Others choose a cheaper non-refundable rate. Which option do you think is better for most travelers?",
  outline: [
    "Free cancellation giảm rủi ro khi kế hoạch thay đổi",
    "Non-refundable tiết kiệm chi phí nếu chắc chắn lịch trình",
    "Khác biệt giá thường từ 10–20%, cần cân nhắc xác suất huỷ",
    "Bảo hiểm du lịch hoặc thẻ tín dụng có thể bảo vệ khoản non-refundable",
    "Kết luận: free cancellation an toàn hơn cho đa số; non-refundable phù hợp người có lịch cố định"
  ],
  sample: `I believe a refundable rate with free cancellation is the better choice for most travelers because it protects against unexpected changes, and the price difference is often modest. Non-refundable rates save money only when the trip goes exactly as planned, which is not guaranteed.

First, travel plans change for many reasons. A family emergency, a flight cancellation, a sudden illness, or a work deadline can force someone to cancel or reschedule. With a free-cancellation booking, the traveler receives a full refund, usually up to twenty-four or forty-eight hours before check-in. Without that flexibility, the entire prepaid amount is lost. In my experience, the refundable option typically costs ten to twenty percent more per night, which on a three-night stay might be an extra thirty to sixty dollars — a reasonable price for peace of mind.

Second, many people book hotels months in advance when details are still uncertain. A conference date might shift, a visa could be delayed, or a traveling companion might drop out. Locking in a non-refundable rate early adds risk that grows as the stay approaches. Some booking platforms now show a clear comparison: "Pay $180 now, non-refundable" versus "Pay $210, free cancellation until 6 p.m. the day before." Seeing the numbers side by side helps travelers decide.

That said, non-refundable rates make sense when the schedule is firm. A business traveler with a confirmed meeting, a couple attending a destination wedding with fixed dates, or someone using a limited-time promotion may accept the restriction. Travel insurance or a credit card with trip cancellation coverage can also reduce the risk of a non-refundable booking.

In conclusion, I recommend free cancellation for most leisure and business trips because plans change more often than people expect. The extra cost is usually small compared to the potential loss. Travelers should read the cancellation policy carefully, compare the total price, and choose the option that matches their certainty about the dates.`,

  tips: [
    "Chọn lập trường: I believe a refundable rate with free cancellation is the better choice for most travelers; nêu lý do chính ngay.",
    "Dùng First, Second, That said, In conclusion; ví dụ có con số: ten to twenty percent more, thirty to sixty dollars.",
    "Nhắc đến travel insurance, credit card coverage — thể hiện kiến thức thực tế du lịch.",
    "So sánh rõ ràng hai lựa chọn; tránh nói non-refundable luôn tồi, phải nói when the schedule is firm."
  ],
  tags: ["hotel booking", "travel"]
},

{
  id: "toeic-w3-014",
  part: "w3",
  prompt: "Companies often set a daily allowance for meals and transportation during business trips. Some employees think this amount should be based on actual receipts. Others prefer a fixed per diem that does not require receipts. Which system do you think is fairer?",
  outline: [
    "Thực chi (receipts) công bằng với người chi tiêu ít, nhưng rườm rà",
    "Per diem cố định đơn giản, tiết kiệm thời gian xử lý hồ sơ",
    "Per diem cho phép nhân viên tự quyết định chi tiêu, nhưng có thể lạm dụng",
    "Kết hợp: per diem cho ăn/uống, thực chi cho khách sạn và vé máy bay",
    "Kết luận: per diem hợp lý cho chi phí ngày, thực chi cho khoản lớn"
  ],
  sample: `I believe a fixed per diem for daily meals and local transport is fairer and more practical for most business trips, while large expenses such as hotels and flights should be reimbursed based on actual receipts. This hybrid approach balances simplicity with accountability.

First, a per diem eliminates the hassle of collecting and submitting receipts for every coffee, taxi, or lunch. An employee on a three-day trip might generate twenty small receipts, each of which must be photographed, categorized, and approved. The finance team then spends hours verifying them. With a per diem, the traveler receives a set amount — for example, seventy-five dollars per day — and decides how to allocate it. If they eat a modest breakfast and save the difference for a nicer dinner, that is their choice.

Second, per diem rates can be adjusted by city to reflect local costs. A standard table published by the government or the company ensures that travelers to expensive cities receive more than those visiting smaller towns. This is simpler than auditing every restaurant bill. The U.S. General Services Administration, for instance, publishes per diem rates by location, and many private firms adopt similar schedules.

However, per diem should not apply to major costs. Hotel rooms and airfare vary widely, and a fixed amount might overpay or underpay significantly. Requiring receipts for these items protects both the company and the employee. It also creates a clear record for tax purposes.

In conclusion, I support a per diem for meals and incidental expenses because it reduces paperwork, trusts employees to manage their daily budget, and adapts to local prices. For hotels and transportation, receipt-based reimbursement remains the fairer method. A clear policy that separates the two categories avoids confusion and disputes.`,

  tips: [
    "Nêu quan điểm hybrid: I believe a fixed per diem for daily meals and local transport is fairer… while large expenses… should be reimbursed based on actual receipts.",
    "Dùng First, Second, However, In conclusion; ví dụ cụ thể: seventy-five dollars per day, GSA per diem rates.",
    "Từ vựng: per diem, incidental expenses, reimburse, accountability, tax purposes — chính sách công ty TOEIC.",
    "Phân biệt rõ daily expenses vs. major costs; không áp dụng một quy tắc cho tất cả."
  ],
  tags: ["business travel", "expenses"]
},
{
  id: "toeic-w2-015",
  part: "w2",
  email: `From: Mr. Samuel Price, Property Manager
To: Residents of Greenview Apartments
Subject: Elevator Maintenance Notice

Dear Residents,

Please note that the main elevator in Building B will be unavailable for maintenance on Saturday, May 2, from 9:00 a.m. to 1:00 p.m.

If you have any concerns or special needs during this time, please reply to this message by Thursday, April 30.

Sincerely,
Samuel Price
Property Manager`,
  task: "Respond to the email. In your response, describe one concern and ask two questions.",
  sample: `Dear Mr. Price,

Thank you for informing us about the elevator maintenance in Building B on Saturday, May 2, from 9:00 a.m. to 1:00 p.m.

I am concerned because I live on the fifth floor and I will be receiving a large furniture delivery that morning. It may be difficult to carry the items up the stairs without elevator access.

Could you please let me know if the service elevator will still be available during that time? Also, would it be possible to schedule my delivery after 1:00 p.m. if the maintenance is delayed?

Sincerely,
Laura Kim`,
  tips: [
    "Đề này yêu cầu 'describe one concern and ask two questions' — hãy dành 1-2 câu mô tả lo ngại cụ thể, sau đó đặt 2 câu hỏi riêng biệt.",
    "Mô tả tình huống đời sống (nhận đồ giao, người lớn tuổi, đi lại khó khăn) giúp câu trả lời phù hợp với bối cảnh thông báo bảo trì chung cư.",
    "Khi hỏi 2 câu, có thể dùng 'Could you please let me know...?' và 'Also, would it be possible to...?' để tránh lặp cấu trúc và giữ giọng lịch sự."
  ],
  tags: ["housing", "maintenance", "notice"]
},
{
  id: "toeic-w2-016",
  part: "w2",
  email: `From: Ms. Karen Diaz, Front Desk Supervisor
To: Hotel Guest
Subject: Your Upcoming Stay at Lakeside Hotel

Dear Guest,

We are pleased to confirm your reservation at Lakeside Hotel for two nights, arriving on Friday, June 12. We would like to make sure your stay is comfortable.

Please reply if you have any preferences or questions before your arrival.

Best wishes,
Karen Diaz
Front Desk Supervisor`,
  task: "Respond to the email. In your response, state two preferences and make one request.",
  sample: `Dear Ms. Diaz,

Thank you for confirming my reservation at Lakeside Hotel for two nights, arriving on Friday, June 12.

I would prefer a quiet room on a higher floor, and I would also prefer a room with two single beds instead of one double bed. These options would make my stay more comfortable because I am traveling with a colleague.

Could you please arrange an early check-in at around 11:00 a.m. if a room is available? We plan to arrive in the city before noon.

Best wishes,
Michael Turner`,
  tips: [
    "Trong email khách sạn/du lịch, nêu rõ ngày nhận phòng và số đêm để thể hiện bạn đang trả lời đúng đặt chỗ; điều này cũng giúp thông tin khớp nhau.",
    "Hai preferences nên cụ thể (tầng cao, yên tĩnh, loại giường, view); tránh viết 'a good room' vì quá chung và không cho thấy khả năng diễn đạt.",
    "Request khác với question: 'Could you please arrange...' là yêu cầu; nếu đề muốn request, đừng chỉ hỏi 'Is early check-in possible?' mà hãy nhờ sắp xếp rõ ràng."
  ],
  tags: ["travel", "hotel", "reservation"]
},
{
  id: "toeic-w2-017",
  part: "w2",
  email: `From: Mr. David Lin, Tour Operations Manager
To: Registered Participants
Subject: City Walking Tour on Saturday

Dear Participants,

Thank you for registering for the Riverside City Walking Tour on Saturday, May 23, at 9:00 a.m. We will meet at the main entrance of Central Park.

Please reply by Thursday, May 21, if you need any information before the tour.

Best regards,
David Lin
Tour Operations Manager`,
  task: "Respond to the email. In your response, ask two questions and give one piece of information.",
  sample: `Dear Mr. Lin,

Thank you for the details about the Riverside City Walking Tour on Saturday, May 23, at 9:00 a.m. I am looking forward to joining the group at the main entrance of Central Park.

I will be bringing my ten-year-old son with me on the tour. Could you please let me know whether the route is suitable for children? Also, will the tour still take place if it rains that morning?

Thank you for your time and assistance.

Best regards,
Sophie Martin`,
  tips: [
    "Task này đảo thứ tự quen thuộc: 'ask two questions and give one piece of information'. Hãy kiểm tra lại trước khi gửi để chắc bạn không viết thiếu thông tin.",
    "Thông tin bạn cung cấp nên liên quan đến tour (mang trẻ em, cần hỗ trợ di chuyển, ăn chay, đến trễ 5 phút...) để email tự nhiên và có mục đích.",
    "Hai câu hỏi có thể về thời tiết, độ dài quãng đường, trang phục, hoặc điểm kết thúc; dùng 'Also,...?' để thêm câu hỏi thứ hai mạch lạc."
  ],
  tags: ["travel", "tour", "event"]
},
{
  id: "toeic-w2-018",
  part: "w2",
  email: `From: Ms. Emily Foster, Community Center Coordinator
To: Local Residents
Subject: Volunteers Needed for Spring Festival

Dear Residents,

The Riverside Community Center is organizing a Spring Festival on Sunday, April 26, from 10:00 a.m. to 3:00 p.m. We are looking for volunteers to help during the event.

Please reply by Friday, April 17, if you are interested.

Warm regards,
Emily Foster
Community Center Coordinator`,
  task: "Respond to the email. In your response, express interest, give one piece of information, and ask one question.",
  sample: `Dear Ms. Foster,

Thank you for your email about the Spring Festival at the Riverside Community Center on Sunday, April 26. I am interested in volunteering at the event.

I have experience helping at local events because I assisted with registration at last year's charity run. I am available from 10:00 a.m. to 1:00 p.m. on that day and would be happy to support the team during those hours.

Could you please let me know what tasks volunteers will be responsible for?

Warm regards,
James Wilson`,
  tips: [
    "Đề yêu cầu 'express interest, give one piece of information, and ask one question': mở đầu nên nói rõ bạn quan tâm (I am interested in volunteering) để đáp ứng phần đầu tiên.",
    "Thông tin đưa ra có thể là kinh nghiệm, thời gian rảnh, hoặc kỹ năng liên quan; nêu cụ thể giúp người tổ chức sắp xếp công việc phù hợp.",
    "Trong email cộng đồng/sự kiện, giọng điệu thân thiện nhưng vẫn lịch sự là phù hợp; tránh dùng tiếng lóng và nhớ cảm ơn ở đầu hoặc cuối thư."
  ],
  tags: ["community", "event", "volunteer"]
},
{
  id: "toeic-w2-019",
  part: "w2",
  email: `From: Mr. Brian Taylor, Operations Manager
To: Office Staff
Subject: Delivery Schedule Change

Dear Office Staff,

Starting Monday, May 4, all office supply deliveries will arrive between 8:00 a.m. and 10:00 a.m. instead of the afternoon. This change is intended to reduce disruptions during meetings.

Please reply by Wednesday, April 29, if this affects your work.

Best regards,
Brian Taylor
Operations Manager`,
  task: "Respond to the email. In your response, explain one concern and suggest one solution.",
  sample: `Dear Mr. Taylor,

Thank you for informing us that office supply deliveries will arrive between 8:00 a.m. and 10:00 a.m. starting Monday, May 4.

I am concerned because our reception desk is not always staffed before 9:00 a.m., so there may be no one available to receive and sign for the packages. This could cause delays or missed deliveries.

To solve this problem, I suggest creating a rotating morning schedule so that one staff member is at the reception desk by 8:00 a.m. each day. I believe this simple change would help the new delivery schedule work smoothly.

Best regards,
Natalie Green
Administrative Assistant`,
  tips: [
    "Task yêu cầu 'explain one concern and suggest one solution': nêu rõ vấn đề (ai, khi nào, vì sao ảnh hưởng) rồi đề xuất giải pháp khả thi.",
    "Giải pháp nên cụ thể và liên quan trực tiếp đến lo ngại; ví dụ nếu lo không có người nhận hàng, hãy đề xuất lịch trực hoặc điểm nhận hàng thay thế.",
    "Người Việt hay chỉ nêu vấn đề mà quên đề xuất; hãy dùng 'To solve this problem, I suggest...' để chuyển ý rõ ràng và đáp ứng đủ yêu cầu."
  ],
  tags: ["workplace", "delivery", "operations"]
},
{
  id: "toeic-w2-020",
  part: "w2",
  email: `From: Ms. Angela Morris, Clinic Administrator
To: Patients
Subject: Reminder: Annual Health Check Appointment

Dear Patient,

This is a reminder that our clinic is offering annual health check appointments next month. Appointments are available on weekdays between 9:00 a.m. and 4:00 p.m.

Please reply to this message to schedule your visit or to request more information.

Sincerely,
Angela Morris
Clinic Administrator`,
  task: "Respond to the email. In your response, give two pieces of information and ask one question.",
  sample: `Dear Ms. Morris,

Thank you for reminding me about the annual health check appointments available next month.

I would like to schedule my visit on Tuesday, May 12, at 10:00 a.m., if that time is available. My full name is Thomas Nguyen, and my date of birth is March 3, 1992, so you can confirm my patient record.

Could you please let me know whether I need to fast before the appointment?

Thank you for your help.

Sincerely,
Thomas Nguyen`,
  tips: [
    "Email đặt lịch hẹn (bệnh viện, sửa chữa, dịch vụ) nên nêu thông tin nhận dạng và thời gian mong muốn rõ ràng để người nhận xử lý nhanh.",
    "Câu hỏi về chuẩn bị trước hẹn (nhịn ăn, mang giấy tờ, thời gian kiểm tra) là phù hợp và thể hiện bạn hiểu tình huống thực tế.",
    "Kiểm tra tính nhất quán: nếu bạn chọn 10:00 a.m. thì phải nằm trong khung giờ phòng khám cho phép (9:00 a.m. to 4:00 p.m.) như trong email gốc."
  ],
  tags: ["service", "health", "appointment"]
},
{
  id: "toeic-s5-017",
  part: "s5",
  prompt: "Some companies let employees work from home a few days a week and come to the office on other days. Do you think this hybrid arrangement is a good idea? Give reasons and examples to support your opinion.",
  sample: "I think a hybrid work arrangement is a good idea for most office employees. First, working from home a few days a week saves time and money. For example, an employee who avoids a one hour commute twice a week can use that time for rest or family, and spends less on transportation and lunch. Second, coming to the office on other days helps teams collaborate. People can meet face to face, brainstorm together, and build stronger relationships than they can through video calls only. Of course, hybrid work requires clear rules, such as fixed office days and good communication tools, so everyone knows when colleagues are available. Overall, when managed well, hybrid work gives employees flexibility while keeping teamwork and company culture strong.",
  tips: [
    "Mở bài bằng I think và nêu rõ quan điểm; dùng First, Second để trình bày hai lý do riêng biệt.",
    "Dùng ví dụ cụ thể có số liệu như one hour commute hoặc twice a week để câu trả lời dễ tin cậy và sinh động.",
    "Thừa nhận nhược điểm bằng Of course, nhưng nhấn mạnh rằng các quy tắc rõ ràng khắc phục được vấn đề.",
    "Kết thúc bằng Overall để tổng quan lại quan điểm và tạo kết luận rõ ràng."
  ],
  tags: ["workplace", "hybrid work"]
},
{
  id: "toeic-s5-018",
  part: "s5",
  prompt: "Some companies require employees to get approval before spending money on business trips, while others give them more freedom. Which approach do you think is better? Use reasons and examples to support your answer.",
  sample: "I think companies should require approval for major expenses but give employees freedom for small daily costs. First, an approval process prevents waste and fraud. For example, if an employee must get manager approval before booking a four hundred dollar hotel room, the company can check whether a cheaper option is available. This protects the travel budget and keeps spending under control. Second, small expenses such as meals, local transportation, or coffee with a client should not require approval. Requiring approval for every ten dollar lunch slows people down and creates unnecessary paperwork. Employees feel trusted when they can handle small costs themselves. Overall, a balanced policy—approval for large amounts, freedom for small ones—helps companies save money while keeping employees efficient and satisfied.",
  tips: [
    "Nêu quan điểm cân bằng: phê duyệt chi lớn, tự do chi nhỏ, thay vì chọn một phía tuyệt đối.",
    "Dùng số tiền cụ thể như four hundred dollar hoặc ten dollar lunch để minh họa rõ ràng.",
    "Cụm such as và for example giúp đưa ra ví dụ tự nhiên, không bị cứng nhắc.",
    "Kết thúc bằng Overall để khẳng định chính sách hai mức mang lại lợi ích cho cả hai bên."
  ],
  tags: ["business travel", "expenses"]
},
{
  id: "toeic-s5-019",
  part: "s5",
  prompt: "Do you think companies should have a formal onboarding program for new employees? Explain your opinion with reasons and examples.",
  sample: "I believe every company should have a formal onboarding program for new employees. First, onboarding helps newcomers learn their role quickly. For example, a new marketing assistant who receives a clear schedule for the first two weeks—meetings with the team, training on company tools, and a small project—can start contributing sooner than someone who is left to figure things out alone. Second, a good program makes new employees feel welcome and supported. Meeting the manager, receiving a welcome kit, and having a colleague to answer questions reduce stress in the first days. Without onboarding, new hires may feel lost, make avoidable mistakes, or even decide to leave early. Overall, a structured onboarding program helps employees adapt faster, work better, and stay with the company longer.",
  tips: [
    "Mở bằng I believe và nêu lập luận rõ ràng: công ty nên có chương trình onboard chính thức cho nhân viên mới.",
    "Dùng ví dụ cụ thể như new marketing assistant và first two weeks để người nghe dễ hình dung.",
    "Từ vựng hữu ích: welcome kit, figure things out, feel lost, onboarding.",
    "Kết thúc bằng Overall để tóm tắt lợi ích: adapt faster, work better, stay longer."
  ],
  tags: ["onboarding", "workplace"]
},
{
  id: "toeic-s5-020",
  part: "s5",
  prompt: "Some people think companies should have an internal IT helpdesk to fix computer problems, while others prefer to hire outside support. Which do you think is better? Give reasons and examples to support your opinion.",
  sample: "I think an internal IT helpdesk is better for most companies. First, internal staff understand the company's systems and can solve problems faster. For example, if an employee cannot access the payroll software on payday, an internal technician who knows the network can fix it within an hour, while an outside vendor may need a day or more to respond. Second, internal support builds trust and saves money over time. Employees feel comfortable asking questions, and the company avoids paying high fees for every small repair. Of course, outside support is useful for specialized projects or very large problems, but daily technical issues are better handled by an in-house team. Overall, an internal IT helpdesk keeps work running smoothly and reduces downtime.",
  tips: [
    "Chọn một phía rõ ràng ngay từ đầu: internal IT helpdesk tốt hơn outside support.",
    "Dùng ví dụ với thời gian cụ thể như within an hour so với a day or more để so sánh thuyết phục.",
    "Từ vựng hay: downtime, in-house team, access the software, payroll software.",
    "Thừa nhận ngoại lệ bằng Of course, nhưng kết luận vẫn ưu tiên đội ngũ nội bộ."
  ],
  tags: ["IT helpdesk", "workplace"]
},
{
  id: "toeic-s5-021",
  part: "s5",
  prompt: "Do you agree or disagree that companies should have fewer and shorter meetings? Support your answer with reasons and examples.",
  sample: "I agree that companies should have fewer and shorter meetings. First, long meetings waste time and reduce productivity. For example, a weekly status meeting that lasts ninety minutes often includes topics that only two or three people need to discuss. If the meeting were thirty minutes, the other employees could return to their tasks sooner. Second, short meetings help people stay focused. When a meeting has a clear agenda and ends on time, participants are more likely to pay attention and make decisions quickly. Too many meetings leave employees with little time for deep work, which can delay important projects. Of course, some meetings are necessary for team alignment, but they should be planned well and kept brief. Overall, fewer and shorter meetings help employees work more efficiently.",
  tips: [
    "Nêu quan điểm đồng ý rõ ràng: fewer and shorter meetings.",
    "Dùng ví dụ số liệu như ninety minutes và thirty minutes để làm rõ sự khác biệt.",
    "Cụm deep work, status meeting, clear agenda rất hữu ích cho chủ đề làm việc văn phòng.",
    "Dùng Of course để thừa nhận một số cuộc họp vẫn cần thiết, giữ bài cân bằng."
  ],
  tags: ["meetings", "workplace"]
},
{
  id: "toeic-s5-022",
  part: "s5",
  prompt: "Some people prefer to order food delivery, while others prefer to cook at home or eat at a restaurant. Which do you think is better? Use reasons and examples to support your answer.",
  sample: "I think cooking at home is better for most everyday meals. First, home cooking is cheaper and healthier. For example, a family that cooks dinner at home three times a week can save a significant amount of money compared with ordering delivery every day, and they can control the amount of oil, salt, and sugar in their food. Second, cooking can be relaxing and enjoyable. Many people find that preparing a meal after work helps them unwind, and eating together strengthens family relationships. Of course, food delivery is convenient when someone is very tired or short on time, and restaurants are good for special occasions. But for daily meals, cooking at home saves money, supports better health, and brings families closer.",
  tips: [
    "Chọn một phía rõ ràng: cooking at home tốt hơn food delivery cho bữa ăn hàng ngày.",
    "Dùng ví dụ số tần suất như three times a week và every day để so sánh rõ ràng.",
    "Từ vựng hay: home cooking, food delivery, unwind, special occasions, strengthen relationships.",
    "Thừa nhận lợi ích của delivery bằng Of course, nhưng kết luận quay lại cooking at home."
  ],
  tags: ["food delivery", "daily life"]
},
{
  id: "toeic-s5-023",
  part: "s5",
  prompt: "Do you agree or disagree that companies should provide a gym or fitness classes for employees? Explain your opinion with reasons and examples.",
  sample: "I agree that companies should provide a gym or fitness classes for employees. First, regular exercise improves health and energy. For example, an employee who uses the office gym for thirty minutes during lunch can return to work feeling refreshed and more focused, which helps prevent tiredness in the afternoon. Second, fitness programs show that the company cares about employee well-being. When workers feel supported, they are usually happier, more motivated, and less likely to take sick leave. This can improve team spirit and reduce turnover over time. Of course, building a gym requires space and budget, so smaller companies can start with low cost options such as online fitness classes or discounts at a local gym. Overall, supporting employee fitness benefits both workers and the company.",
  tips: [
    "Nêu quan điểm đồng ý: companies should provide a gym or fitness classes.",
    "Dùng ví dụ cụ thể như thirty minutes during lunch để minh họa lợi ích của thể dục.",
    "Từ vựng hữu ích: well-being, sick leave, turnover, low cost options, local gym.",
    "Thừa nhận khó khăn như space và budget bằng Of course, rồi đưa ra giải pháp linh hoạt hơn."
  ],
  tags: ["exercise", "workplace"]
},
{
  id: "toeic-s5-024",
  part: "s5",
  prompt: "Some people prefer to use public transportation, while others prefer to drive their own car. Which do you think is better? Use reasons and examples to support your answer.",
  sample: "I think public transportation is better for most people living in a city. First, it is cheaper than owning a car. For example, a monthly bus or train pass costs much less than car payments, insurance, fuel, and parking fees combined. This can save a commuter hundreds of dollars every month. Second, public transportation is better for the environment. Fewer cars on the road means less traffic and lower air pollution, which benefits everyone in the community. Of course, driving offers more flexibility and privacy, especially for people who live far from bus or train stations. But for daily travel within a city, public transportation saves money, reduces stress, and helps protect the environment.",
  tips: [
    "Chọn một phía rõ ràng: public transportation tốt hơn driving cho người sống thành phố.",
    "Dùng chi phí cụ thể như monthly bus or train pass so với car payments, insurance, fuel.",
    "Từ vựng hữu ích: commuter, air pollution, traffic, flexibility and privacy.",
    "Thừa nhận lợi ích của xe hơi bằng Of course, nhưng kết luận ưu tiên giao thông công cộng."
  ],
  tags: ["public transportation", "daily life"]
},
{
  id: "toeic-s5-025",
  part: "s5",
  prompt: "Some people prefer to stay at a hotel when they travel, while others prefer to rent an apartment or stay with friends. Which do you think is better? Give reasons and examples to support your opinion.",
  sample: "I think staying at a hotel is better for short trips. First, hotels offer convenience and service. For example, a business traveler who stays at a hotel near the conference center can use room service, daily cleaning, and a front desk that is open twenty four hours a day. This saves time and makes the trip less stressful. Second, hotels are usually located in central areas with easy access to restaurants, shops, and public transportation. A traveler can walk to meetings or attractions without needing a car. Of course, renting an apartment may be cheaper for long stays, and staying with friends is more personal. But for trips of a few days, a hotel provides comfort, safety, and professional service that make travel easier.",
  tips: [
    "Chọn một phía rõ ràng: staying at a hotel tốt hơn cho short trips.",
    "Dùng ví dụ cụ thể như business traveler, conference center, front desk twenty four hours a day.",
    "Từ vựng hay: room service, daily cleaning, front desk, central area, short trips.",
    "Thừa nhận apartment và friends bằng Of course, nhưng kết luận lại hotel cho các chuyến đi vài ngày."
  ],
  tags: ["hotel", "travel"]
},
{
  id: "toeic-s5-026",
  part: "s5",
  prompt: "Do you think guided tours are a good way to visit a new city? Explain your opinion with reasons and examples.",
  sample: "I think guided tours are a good way to visit a new city, especially for first time visitors. First, a professional guide knows the city well and can share interesting history and facts. For example, a tourist who joins a walking tour of the old district can learn about famous buildings, local food, and cultural traditions that they might miss when exploring alone. Second, guided tours save time and reduce stress. The guide handles transportation, tickets, and the schedule, so visitors do not need to worry about getting lost or missing important sights. This is especially helpful for travelers who have only a few days in the city. Of course, some people prefer to explore independently for more freedom, but a guided tour offers a safe and informative introduction to a new place. Overall, guided tours help visitors see and understand a city more efficiently.",
  tips: [
    "Nêu quan điểm đồng ý: guided tours are a good way to visit a new city.",
    "Dùng ví dụ cụ thể như walking tour of the old district và famous buildings, local food.",
    "Từ vựng hữu ích: professional guide, cultural traditions, getting lost, informative introduction.",
    "Thừa nhận explore independently bằng Of course, nhưng kết luận ưu tiên guided tour cho người mới đến thành phố."
  ],
  tags: ["tour", "travel"]
},
{
  id: "toeic-s1-015",
  part: "s1",
  text: "Attention all new hires: Welcome to Apex Solutions! Your onboarding session begins at nine a.m. tomorrow in Conference Room B on the third floor. Please bring a government-issued ID and your signed offer letter. Our IT team will help you set up your laptop, email, and access badges during the first hour. Lunch will be provided at twelve thirty in the cafeteria. If you have any questions before tomorrow, contact Sarah in Human Resources at extension 3200.",
  stress: ["Welcome to Apex Solutions", "nine a.m. tomorrow", "Conference Room B", "third floor", "government-issued ID", "signed offer letter", "twelve thirty", "extension 3200"],
  tips: ["Thông báo onboarding cần giọng chào đón, nhiệt tình; nhấn các mốc giờ và địa điểm cụ thể.", "Government-issued ID đọc từng từ rõ ràng; extension 3200 phát âm từng số riêng biệt."]
},
{
  id: "toeic-s1-016",
  part: "s1",
  text: "This is a reminder for all employees enrolled in the hybrid work program. Starting Monday, June 3, you are required to be in the office at least three days per week. Team leads will collect preferred schedules by this Friday. Desk reservations can be made through the Workspace app up to two weeks in advance. For questions about the new policy, attend the town hall on Thursday at four p.m. or email hybrid@company.com.",
  stress: ["hybrid work program", "Monday, June 3", "three days per week", "Team leads", "this Friday", "Workspace app", "two weeks in advance", "town hall on Thursday"],
  tips: ["Nhắc nhở chính sách hybrid giọng trung lập, rõ ràng; nhấn ba ngày mỗi tuần và deadline đăng ký.", "Workspace app đọc như một cụm; up to two weeks in advance nhấn vào two weeks; hybrid@company.com đọc từng ký tự."]
},
{
  id: "toeic-s1-017",
  part: "s1",
  text: "Hello, this is Michael from the IT Help Desk regarding ticket number 44872. We have resolved the VPN connection issue you reported yesterday. Please restart your computer and try connecting again. If the problem persists, reply to this voicemail or call us back at 555-0134 before five p.m. today. We will follow up with an email confirmation once you verify the fix. Thank you for your patience.",
  stress: ["Michael from the IT Help Desk", "ticket number 44872", "VPN connection issue", "restart your computer", "problem persists", "555-0134", "before five p.m. today", "email confirmation"],
  tips: ["Voicemail kỹ thuật giọng chuyên nghiệp, an ủi; nhấn số ticket và hành động cần làm (restart).", "VPN phát âm là V-P-N; persists phát âm là per-sists; reply to this voicemail đọc liền mạch."]
},
{
  id: "toeic-s1-018",
  part: "s1",
  text: "The Finance Department announces updated travel expense guidelines effective July 1. Daily meal allowance is now sixty-five dollars, with receipts required for amounts over twenty-five dollars. Mileage reimbursement increased to sixty-two cents per mile. Hotel bookings must be made through the corporate portal to receive the negotiated rate. Submit expense reports within ten business days of return. Contact the Finance team at finance@corp.com for details.",
  stress: ["Finance Department", "effective July 1", "sixty-five dollars", "twenty-five dollars", "sixty-two cents per mile", "corporate portal", "ten business days", "finance@corp.com"],
  tips: ["Quy định chi phí công tác giọng trang trọng; nhấn các con số tiền tệ và ngày hiệu lực.", "Mileage reimbursement phát âm là mile-age re-im-burse-ment; negotiated rate nhấn vào negotiated; business days đọc rõ hai từ."]
},
{
  id: "toeic-s1-019",
  part: "s1",
  text: "Good morning, valued customer. Thank you for choosing Summit Bank for your mortgage needs. Your application for the three hundred thousand dollar fixed-rate loan has been pre-approved. The next step is a property appraisal, which we will schedule within five business days. Please have your recent pay stubs and tax returns ready for the underwriter. A loan officer will contact you by Wednesday to discuss closing costs. Congratulations on your new home.",
  stress: ["Summit Bank", "three hundred thousand dollar", "fixed-rate loan", "pre-approved", "property appraisal", "five business days", "pay stubs and tax returns", "closing costs"],
  tips: ["Thông báo ngân hàng giọng chuyên nghiệp, tự tin; nhấn số tiền vay và loại lãi suất.", "Fixed-rate phát âm là fixed-rate (ghép); pre-approved nhấn pre-; underwriter là người thẩm định; closing costs nhấn closing."]
},
{
  id: "toeic-s1-020",
  part: "s1",
  text: "This is an automated message from Meridian Insurance regarding your claim number CL-2024-0891. An adjuster has been assigned and will contact you by phone within two business days to schedule a vehicle inspection. Please do not repair the vehicle until the inspection is complete. If you have questions, call our claims hotline at 1-800-555-0177 and reference your claim number. Thank you for choosing Meridian Insurance.",
  stress: ["Meridian Insurance", "claim number CL-2024-0891", "adjuster has been assigned", "two business days", "vehicle inspection", "do not repair", "1-800-555-0177", "reference your claim number"],
  tips: ["Tin nhắn tự động bảo hiểm giọng trung tính, rõ ràng; nhấn số claim và cảnh báo không sửa xe trước kiểm tra.", "Adjuster phát âm là ad-just-er; reference your claim number nhấn reference; hotline đọc từng cụm số."]
},
{
  id: "toeic-s1-021",
  part: "s1",
  text: "Attention patients: Riverside Medical Center is expanding evening hours starting September 15. The walk-in clinic will now be open until eight p.m. on weekdays and until four p.m. on Saturdays. No appointment is needed for minor illnesses such as colds, flu, or minor injuries. Please bring your insurance card and photo ID. For emergencies, always call nine-one-one or go to the nearest emergency room. We are here to serve you.",
  stress: ["Riverside Medical Center", "expanding evening hours", "September 15", "eight p.m. on weekdays", "four p.m. on Saturdays", "no appointment needed", "insurance card and photo ID", "nine-one-one"],
  tips: ["Thông báo bệnh viện giọng ấm áp, an tâm; nhấn giờ mở cửa mới và không cần hẹn trước.", "Walk-in clinic phát âm là walk-in; minor illnesses nhấn minor; nine-one-one đọc từng số 9-1-1."]
},
{
  id: "toeic-s1-022",
  part: "s1",
  text: "Dear resident, this is a notice from the City Water Department. Scheduled maintenance on the main water line will occur on Tuesday, October 22, from ten p.m. to six a.m. the following morning. Water service may be interrupted or experience low pressure during this time. We recommend storing water for essential use beforehand. Normal service will resume by seven a.m. on Wednesday. For urgent concerns, call 555-0112. Thank you for your understanding.",
  stress: ["City Water Department", "Tuesday, October 22", "ten p.m. to six a.m.", "main water line", "water service", "low pressure", "storing water", "555-0112"],
  tips: ["Thông báo cơ sở hạ tầng giọng thông cảm; nhấn khung giờ và ảnh hưởng (giảm áp suất).", "Main water line nhấn main; interrupted phát âm là in-ter-rupt-ed; beforehand đọc be-fore-hand; urgent concerns nhấn urgent."]
},
{
  id: "toeic-s2-015",
  part: "s2",
  scene: `Một phòng họp hiện đại vào giữa buổi sáng. Một người phụ nữ đứng ở cuối bàn dài, tay cầm điều khiển slide (clicker), đang thuyết trình trước một màn hình lớn chiếu biểu đồ tăng trưởng. Khoảng mười người ngồi quanh bàn, mỗi người có máy tính xách tay và cốc nước trước mặt. Một vài người đang ghi chép, người khác nghe tập trung. Phía sau là tường kính nhìn ra thành phố, có cửa sổ che bằng rèm cuộn. Trần nhà có đèn LED huỳnh quang và hệ thống âm thanh.`,
  sample: "This picture shows a modern conference room during a morning meeting. A woman is standing at the end of a long table, holding a clicker and presenting a growth chart on a large screen. About ten people are seated around the table, each with a laptop and a water glass. Some are taking notes while others are listening attentively. Through the glass wall, you can see the city skyline. The room has recessed LED lighting and a sound system.",
  tips: ["Mô tả người thuyết trình trước, sau đó đến khán giả; dùng presenting a growth chart cho việc trình bày biểu đồ.", "Clicker là điều khiển slide; recessed LED lighting cho đèn LED chìm trần; city skyline cho đường viễn thành phố."]
},
{
  id: "toeic-s2-016",
  part: "s2",
  scene: `Một quầy thu ngân (checkout counter) tại siêu thị vào giờ cao điểm. Một nhân viên nữ mặc đồng phục đang quét mã vạch hàng hóa cho một khách hàng. Khách hàng, một người đàn ông cầm giỏ đựng đầy rau củ và hộp sữa, đang nhìn màn hình hiển thị giá. Bên cạnh là băng tải (conveyor belt) đang chuyển thêm hàng hóa. Phía sau quầy có kệ kẹo, kẹo mềm và pin. Một nhân viên khác đang xếp hàng hóa lên kệ ở góc xa. Đèn huỳnh quang sáng rực rỡ.`,
  sample: "This photo shows a busy supermarket checkout counter. A female cashier in a uniform is scanning items for a male customer. The customer has a basket full of vegetables and milk cartons and is looking at the price display. A conveyor belt is moving more groceries forward. Behind the counter, there are shelves with candy, gum, and batteries. Another employee is restocking shelves in the far corner. The fluorescent lights are very bright.",
  tips: ["Cashier là thu ngân; scanning items cho quét mã; conveyor belt là băng tải; price display cho màn hình giá.", "Restocking shelves cho việc xếp hàng hóa; fluorescent lights cho đèn huỳnh quang; gum cho kẹo mềm."]
},
{
  id: "toeic-s2-017",
  part: "s2",
  scene: `Một phòng khám bệnh viện nhộn nhịp. Ở tiền cảnh, một bác sĩ nữ mặc áo blouse trắng đang nghe tim cho một bệnh nhân nam ngồi trên giường khám. Bác sĩ cầm ống nghe (stethoscope) đặt ngực bệnh nhân. Bên cạnh là một y tá đang ghi chép trên máy tính bảng. Phía sau là bàn khám có đèn kiểm tra, gương khám tai mũi họng và các dụng cụ y tế. Tường có poster giải phẫu cơ thể người. Một bệnh nhân khác đang chờ ở ghế phía xa.`,
  sample: "This image shows a busy hospital examination room. A female doctor in a white coat is listening to a male patient's heart with a stethoscope while he sits on the exam table. A nurse is standing nearby, taking notes on a tablet. The examination table has an exam light, an otoscope, and medical instruments. There is an anatomy poster on the wall. Another patient is waiting in a chair in the background.",
  tips: ["Examination room là phòng khám; stethoscope là ống nghe; listening to heart cho nghe tim.", "Otoscope là dụng cụ khám tai mũi họng; anatomy poster cho poster giải phẫu; taking notes on a tablet cho ghi chép trên máy tính bảng."]
},
{
  id: "toeic-s2-018",
  part: "s2",
  scene: `Một bến xe buýt hiện đại vào buổi sáng sớm. Nhiều người đang xếp hàng chờ lên xe, một số cầm vali nhỏ, một số đeo balo. Một chiếc xe buýt xanh lá đang dừng ở làn đường dành riêng, cửa xe mở, người đi lên xe thẻ (tap their cards) trên máy đọc. Bàn thông tin điện tử hiển thị giờ'arrivée của các tuyến. Có mái che (shelter) có kính cường lực, ghế ngồi và đèn LED. Phía sau là đường phố đông xe cộ.`,
  sample: "This picture shows a modern bus terminal early in the morning. Many people are queuing to board, some carrying small suitcases and others wearing backpacks. A green bus is stopped at the dedicated lane with its doors open, and passengers are tapping their cards on the reader. An electronic display shows arrival times for different routes. The shelter has tempered glass, benches, and LED lighting. A busy street with traffic is visible behind it.",
  tips: ["Bus terminal là bến xe buýt; dedicated lane là làn đường dành riêng; tapping their cards cho thẻ xe.", "Electronic display cho màn hình điện tử; arrival times cho giờ đến; tempered glass cho kính cường lực; queuing to board cho xếp hàng lên xe."]
},
{
  id: "toeic-s2-019",
  part: "s2",
  scene: `Một khu vui chơi cộng đồng (community park) vào cuối tuần nắng đẹp. Ở giữa là sân chơi trẻ em với cầu trượt, xích đu và hố cát. Một nhóm trẻ em đang chơi, phụ huynh ngồi trên ghế đá bên cạnh theo dõi. Phía sau là mặt hồ nhỏ có vịt bơi, một cặp đôi đang đi bộ dọc đường đi bộ quanh hồ. Có bàn picnic và nướng (BBQ grill) ở khu vực rợp cây. Trời xanh, mây trắng bay nhẹ.`,
  sample: "This photo shows a community park on a sunny weekend. In the center, there is a playground with a slide, swings, and a sandbox where children are playing. Parents are sitting on stone benches nearby, watching them. Behind the playground, there is a small pond with ducks, and a couple is walking along the path around it. There are picnic tables and a BBQ grill in the shaded area. The sky is blue with white clouds.",
  tips: ["Community park là công viên cộng đồng; playground cho sân chơi; sandbox cho hố cát; stone benches cho ghế đá.", "Pond cho hồ; walking along the path cho đi dọc đường đi; BBQ grill cho lò nướng; shaded area cho khu vực rợp cây/mát mẻ."]
},
{
  id: "toeic-s2-020",
  part: "s2",
  scene: `Một khách sạn sang trọng (luxury hotel) sảnh chính (lobby). Sàn đá marble sáng bóng, trần nhà cao với đèn chùm pha lê. Quầy lễ tân (reception desk) làm bằng gỗ sồi và đá, một nhân viên nữ đang check-in cho một cặp khách. Hai nhân viên bellboy mặc đồng phục đứng cạnh xe đẩy vali (luggage cart). Khu vực ngồi có sofa da, bàn trà thấp và hoa tươi lớn. Cửa xoay (revolving door) ở phía sau, nhìn ra đường phố.`,
  sample: "This picture shows the grand lobby of a luxury hotel. The polished marble floor and high ceiling with a crystal chandelier create an elegant atmosphere. At the reception desk made of oak and stone, a female clerk is checking in a couple. Two bellboys in uniforms stand beside a luggage cart. The seating area has leather sofas, low coffee tables, and a large floral arrangement. A revolving door at the back opens to the street.",
  tips: ["Lobby là sảnh chính; marble floor cho sàn đá marble; crystal chandelier cho đèn chùm pha lê.", "Reception desk cho quầy lễ tân; bellboy cho nhân viên khiêng vali; luggage cart cho xe đẩy vali; revolving door cho cửa xoay; floral arrangement cho bó hoa trang trí."]
},
{
  id: "toeic-s2-021",
  part: "s2",
  scene: `Mộtterminal hành khách (airport terminal) tại khu check-in. Nhiều du khách đang xếp hàng với vali và balo. Ba quầy check-in đang mở, nhân viên hàng không đang cân vali và in thẻ lên máy bay (boarding pass). Màn hình thông tin chuyến bay (flight information display) hiển thị giờ khởi hành, cổng (gate) và trạng thái. Dấu hiệu bảo 안 (security checkpoint) ở phía xa với máy quét X-quang và khung khử trộm. Trần nhà cao, đèn tự nhiên từ cửa kính lớn.`,
  sample: "This image shows an airport terminal check-in area. Many travelers are queuing with suitcases and backpacks. Three check-in counters are open, and airline staff are weighing luggage and printing boarding passes. A flight information display shows departure times, gates, and statuses. In the distance, there is a security checkpoint with X-ray scanners and metal detectors. The high ceiling has natural light from large glass windows.",
  tips: ["Airport terminal là terminal sân bay; check-in counters cho quầy làm thủ tục; weighing luggage cho cân vali.", "Boarding pass cho thẻ lên máy bay; flight information display cho màn hình thông tin chuyến bay; security checkpoint cho điểm kiểm tra an ninh; metal detectors cho khung khử trộm."]
},
{
  id: "toeic-s2-022",
  part: "s2",
  scene: `Một tour du lịch (guided tour) tại một di tích lịch sử cổ kính. Một hướng dẫn viên (tour guide) nữ cầm cờ nhỏ và 마이 (microphone), đang giải thích cho một nhóm mười hai du khách nghe. Nhóm du khách đa dạng độ tuổi, một số chụp ảnh bằng máy ảnh và điện thoại. Di tích là một ngôi đền (temple) đá cổ với cột trụ khắc nổi và mái ngói. Cây cổ thụ lớn che mát khu vực tiền sảnh. Trời nắng, bóng cây đổ l utara trên nền đá.`,
  sample: "This picture shows a guided tour at a historic temple site. A female tour guide is holding a small flag and a microphone, explaining the history to a group of twelve tourists. The visitors are of various ages, and some are taking photos with cameras and smartphones. The temple is an ancient stone structure with carved pillars and a tiled roof. A large old tree provides shade in the front courtyard. It is a sunny day, and tree shadows fall on the stone pavement.",
  tips: ["Guided tour là tour có hướng dẫn viên; tour guide cầm flag (cờ) và microphone để nhóm dễ nhận ra.", "Historic temple cho di tích đền cổ; carved pillars cho cột trụ khắc nổi; tiled roof cho mái ngói; front courtyard cho tiền sảnh; stone pavement cho nền đá."]
},
{
  id: "toeic-w1-031",
  part: "w1",
  scene: `Trong văn phòng mở hiện đại, một nhân viên mới đang ngồi nghe hướng dẫn onboarding từ quản lý. Trên màn hình máy tính hiển thị tài liệu chính sách công ty, và nhân viên đang ghi chép vào sổ tay.`,
  words: [
    "take",
    "notes"
  ],
  sample: "A new employee is taking notes during the onboarding session.",
  tips: [
    "Take notes (ghi chép) là cụm cố định; ở đây dùng is taking notes vì hành động đang xảy ra.",
    "During the onboarding session (trong buổi onboarding) chỉ khung thời gian; onboarding là quá trình hòa nhập nhân viên mới."
  ],
  tags: [
    "workplace"
  ]
},
{
  id: "toeic-w1-032",
  part: "w1",
  scene: `Tại quầy hỗ trợ IT, một kỹ sư đang cầm tay cầm điện thoại và nhập thông tin vào hệ thống ticket. Màn hình hiển thị biểu mẫu lỗi phần mềm, và nhân viên văn phòng đứng cạnh đang chờ trợ giúp.`,
  words: [
    "fix",
    "issue"
  ],
  sample: "The IT specialist is fixing the software issue for the office worker.",
  tips: [
    "Fix an issue (khắc phục sự cố) là cụm thường dùng trong IT; dùng is fixing cho hành động đang thực hiện.",
    "Software issue (lỗi phần mềm) tự nhiên hơn software problem trong bối cảnh helpdesk."
  ],
  tags: [
    "workplace"
  ]
},
{
  id: "toeic-w1-033",
  part: "w1",
  scene: `Một nhóm nhân viên đang tham gia cuộc họp trực tuyến hybrid: một số ngồi trong phòng họp, một số xuất hiện trên màn hình lớn qua video call. Người chủ trì đang chỉ vào biểu đồ trên màn hình chia sẻ.`,
  words: [
    "join",
    "meeting"
  ],
  sample: "Several remote employees are joining the meeting via video conference.",
  tips: [
    "Join a meeting (tham gia cuộc họp) — dùng are joining vì nhiều người đang vào cuộc họp.",
    "Via video conference (qua hội nghị video) chỉ phương tiện; hybrid meeting là họp kết hợp trực tiếp và trực tuyến."
  ],
  tags: [
    "workplace"
  ]
},
{
  id: "toeic-w1-034",
  part: "w1",
  scene: `Một nhân viên đang điền báo cáo chi phí công tác trên máy tính tại quán cà phê. Màn hình hiển thị bảng tính có các mục: vé máy bay, khách sạn, ăn uống, taxi. Anh ấy đang gắn hóa đơn điện tử vào hệ thống.`,
  words: [
    "submit",
    "expense"
  ],
  sample: "The business traveler is submitting his travel expenses with digital receipts.",
  tips: [
    "Submit an expense (nộp chi phí) — is submitting cho hành động đang làm; expense thường dùng số nhiều expenses khi nói chung.",
    "Digital receipts (hóa đơn điện tử) phổ biến trong quy trình báo chi phí hiện nay; travel expenses là chi phí đi công tác."
  ],
  tags: [
    "workplace"
  ]
},
{
  id: "toeic-w1-035",
  part: "w1",
  scene: `Tại ngân hàng, một khách hàng đang ngồi đối diện viên tư vấn, ký tên trên bản hợp đồng vay mua nhà. Trên bàn có máy tính, thiết bị quét vân tay và tệp hồ sơ vay.`,
  words: [
    "sign",
    "contract"
  ],
  sample: "The customer is signing the mortgage contract with the loan officer.",
  tips: [
    "Sign a contract (ký hợp đồng) — is signing cho hành động diễn ra; mortgage contract là hợp đồng vay thế chấp (mua nhà).",
    "Loan officer (viên tín dụng) là nhân viên ngân hàng phụ trách hồ sơ vay; with chỉ người cùng thực hiện."
  ],
  tags: [
    "services"
  ]
},
{
  id: "toeic-w1-036",
  part: "w1",
  scene: `Trong phòng khám bệnh viện, một bác sĩ đang nghe tim cho bệnh nhân nhi khoa bằng ống nghe. Mẹ ngồi cạnh an ủi con, và trên bàn khám có sổ bệnh án cùng thiết bị đo huyết áp.`,
  words: [
    "check",
    "heart"
  ],
  sample: "The pediatrician is checking the child's heart with a stethoscope.",
  tips: [
    "Check the heart (khám tim) — is checking; stethoscope (ống nghe) là dụng cụ bắt buộc khi khám tim.",
    "Pediatrician (bác sĩ nhi khoa) chuyên khám cho trẻ em; child's heart dùng tính từ sở hữu cho cơ quan của trẻ."
  ],
  tags: [
    "services"
  ]
},
{
  id: "toeic-w1-037",
  part: "w1",
  scene: `Một thợ sửa chữa đang thay lốp xe cho khách tại gara. Xe được nâng lên bằng kích thủy lực, thợ đang vặn bu lông bằng cờ lê. Bên cạnh có lốp mới đã sẵn sàng lắp.`,
  words: [
    "replace",
    "tire"
  ],
  sample: "The mechanic is replacing a flat tire with a new one at the garage.",
  tips: [
    "Replace A with B (thay A bằng B) — is replacing; flat tire là lốp bị xịt, new one thay thế cho tire để tránh lặp từ.",
    "At the garage (tại gara) chỉ địa điểm; mechanic (thợ sửa xe) là người làm việc này."
  ],
  tags: [
    "services"
  ]
},
{
  id: "toeic-w1-038",
  part: "w1",
  scene: `Một nhân viên giao hàng mặc đồng phục đang bật hộp đồ điện tử trước cửa căn hộ. Khách hàng đang kiểm tra sản phẩm và ký xác nhận trên thiết bị cầm tay của shipper.`,
  words: [
    "deliver",
    "package"
  ],
  sample: "The courier is delivering the package and asking for a signature.",
  tips: [
    "Deliver a package (giao hàng) — is delivering; courier (nhân viên giao hàng) chuyên nghiệp hơn delivery man.",
    "Ask for a signature (yêu cầu chữ ký) là bước xác nhận đã nhận hàng; package (bưu kiện) dùng cho cả hộp lớn và nhỏ."
  ],
  tags: [
    "services"
  ]
},
{
  id: "toeic-w1-039",
  part: "w1",
  scene: `Trong căn hộ chung cư, một người đang lau cửa sổ bằng khăn và bình xịt. Bàn chải lau kính đặt trên thảm, và qua cửa sổ nhìn thấy tòa nhà lân cận và cây xanh.`,
  words: [
    "clean",
    "window"
  ],
  sample: "The resident is cleaning the apartment windows with a spray bottle.",
  tips: [
    "Clean the window (lau cửa sổ) — is cleaning; apartment windows (cửa sổ chung cư) thường dùng số nhiều vì một căn có nhiều cửa.",
    "With a spray bottle (với bình xịt) chỉ dụng cụ; resident (cư dân) là người ở trong căn hộ."
  ],
  tags: [
    "daily life"
  ]
},
{
  id: "toeic-w1-040",
  part: "w1",
  scene: `Tại công viên thành phố, một nhóm người đang tập thể dục buổi sáng. Một người đang chạy bộ trên đường đi, hai người làm căng cơ ở bãi cỏ, và một huấn luyện viên đang hướng dẫn động tác yoga.`,
  words: [
    "exercise",
    "park"
  ],
  sample: "Several people are exercising in the city park early in the morning.",
  tips: [
    "Exercise (tập thể dục) là động từ không tách; are exercising cho nhiều người đang tập; in the park chỉ địa điểm.",
    "Early in the morning (sáng sớm) là khung giờ phổ biến cho tập thể dục; city park (công viên thành phố) phân biệt với national park."
  ],
  tags: [
    "daily life"
  ]
},
{
  id: "toeic-w1-041",
  part: "w1",
  scene: `Một du khách đang nhận chìa khóa phòng từ lễ tân tại quầy check-in khách sạn. Hành lý được đặt cạnh bàn, và trên màn hình hiển thị số phòng 502 cùng thông tin khách sạn.`,
  words: [
    "check",
    "in"
  ],
  sample: "The guest is checking in at the hotel reception desk.",
  tips: [
    "Check in (nhận phòng) là động từ frasal; is checking in — tách in ra sau chủ ngữ khi chia thì tiếp diễn.",
    "At the hotel reception desk (tại quầy lễ tân khách sạn) chỉ địa điểm chính xác; guest (khách) dùng trong ngành khách sạn."
  ],
  tags: [
    "travel"
  ]
},
{
  id: "toeic-w1-042",
  part: "w1",
  scene: `Tại sân bay, một hành khách đang đặt vali lên dây chuyền X-quang để kiểm tra an ninh. Nhân viên an ninh đang nhìn màn hình hiển thị hình ảnh bên trong vali, và người khác đang xếp khay đồ cá nhân.`,
  words: [
    "pass",
    "security"
  ],
  sample: "The passenger is passing his luggage through the security scanner.",
  tips: [
    "Pass through (qua, đi qua) — is passing through; security scanner (máy quét an ninh) là thiết bị X-quang tại sân bay.",
    "Luggage (hành lý) là danh từ không đếm được, dùng his luggage thay vì his luggages; passenger (hành khách) là từ chuẩn hàng không."
  ],
  tags: [
    "travel"
  ]
},
{
  id: "toeic-s3-015",
  part: "s3",
  context: "A property management company is asking people who are looking for a new apartment about their search process. You are answering as someone who is currently searching.",
  questions: [
    "What is the most important factor when you choose an apartment?",
    "How do you usually find apartments that are available for rent?",
    "Some landlords now offer virtual tours instead of in-person viewings. What is your opinion of this option?"
  ],
  samples: [
    "For me, the location is the most important. I need to be close to a metro station so that my commute to work is under thirty minutes, and I also want a supermarket and a pharmacy within walking distance.",
    "I usually check two or three rental websites every evening, and I also follow a couple of local Facebook groups where landlords post directly. When I see something that matches my budget, I contact the agent immediately because good apartments go very fast.",
    "I think virtual tours are useful for a first look, especially if you live in another city and cannot travel easily. However, I would never sign a lease without visiting in person, because photos and videos do not show the real noise level, the water pressure, or the smell of the building. I would use a virtual tour to make a shortlist, and then book real viewings for my top two or three choices."
  ],
  tips: [
    "Câu 1 cần nêu tiêu chí cụ thể: location, budget, layout, natural light, pet-friendly — rồi thêm một lý do thực tế như commute time.",
    "Câu 2 hỏi cách tìm kiếm: dùng hiện tại đơn I check, I follow, I contact — hành động lặp lại.",
    "Câu 3 là câu cân bằng: I think it is useful for …, but I would never … without … — cấu trúc này rất an toàn cho phần opinion."
  ],
  tags: [
    "housing",
    "rental"
  ]
},
{
  id: "toeic-s3-016",
  part: "s3",
  context: "A fitness centre is collecting feedback from people who have recently joined a gym. You are answering as a member who signed up two months ago.",
  questions: [
    "What made you decide to join this fitness centre?",
    "How often do you go to the gym each week?",
    "The centre is planning to add more group classes in the early morning. What would you suggest to make the classes popular?"
  ],
  samples: [
    "I chose this gym because it is right next to my office, so I can go during my lunch break or straight after work. The membership fee was also reasonable, and they had a free trial week that let me try the equipment before I committed.",
    "I go three times a week, usually on Monday, Wednesday, and Friday. On the other days I am either too busy or I do some light stretching at home instead.",
    "I would suggest three things. First, offer a variety of class types, such as yoga, HIIT, and cycling, so people can choose what fits their goal. Second, keep the class size small, around ten to twelve people, so the instructor can correct everyone's form. Finally, make it easy to book through the app and send a reminder fifteen minutes before the class starts, because busy members often forget."
  ],
  tips: [
    "Câu 1 dùng cấu trúc I chose … because …, so I can … — giải thích lý do và lợi ích cụ thể.",
    "Câu 2 trả lời số lượng và ngày cụ thể: three times a week, usually on Monday, Wednesday, and Friday.",
    "Câu 3 dùng First, Second, Finally để chia rõ ý; cụm hay dùng: variety of class types, keep the class size small, book through the app, send a reminder."
  ],
  tags: [
    "fitness",
    "gym"
  ]
},
{
  id: "toeic-s3-017",
  part: "s3",
  context: "A food delivery platform is asking its users about their ordering habits. You are answering as a customer who orders several times a week.",
  questions: [
    "How often do you order food for delivery?",
    "What do you look for when you choose a restaurant on the app?",
    "The platform is thinking of adding a subscription that gives free delivery for a monthly fee. Would you sign up, and why?"
  ],
  samples: [
    "About four times a week, mostly for dinner on weekdays when I finish work late. On weekends I usually cook at home or go out with friends, so I rarely order then.",
    "I check the delivery time first — if it says more than forty minutes I usually skip it. Then I look at the rating and the number of recent reviews, and I also check whether they have a minimum order amount for free delivery.",
    "I would probably sign up, because I order often enough that the monthly fee would pay for itself. For example, if the fee is ten dollars a month and delivery normally costs three dollars, I only need four orders to break even. However, I would want the subscription to work with all restaurants on the app, not just a selected list, and I would want to cancel anytime without a penalty."
  ],
  tips: [
    "Câu 1: dùng tần suất cụ thể about four times a week, kèm bối cảnh mostly for dinner on weekdays.",
    "Câu 2: liệt kê tiêu chí theo thứ tự quan trọng — delivery time, rating, reviews, minimum order.",
    "Câu 3: tính toán nhanh break even để trả lời có số liệu; thêm điều kiện I would want … to work with all restaurants, not just a selected list."
  ],
  tags: [
    "food delivery",
    "app"
  ]
},
{
  id: "toeic-s3-018",
  part: "s3",
  context: "A community centre is asking local residents about events and activities in the neighbourhood. You are answering as someone who has lived in the area for several years.",
  questions: [
    "What kind of community events do you usually attend?",
    "How do you find out about events happening nearby?",
    "The centre wants to organise more events for young professionals. What would you suggest?"
  ],
  samples: [
    "I usually go to the weekend farmers market and the summer street festival. I also joined a neighbourhood cleanup last spring, which was a good way to meet people who live on my street.",
    "Mostly through the community Facebook group and the notice board at the library. Sometimes I see posters at the local coffee shop, and a few neighbours share events in our building's chat group.",
    "I would suggest evening workshops after work hours, such as a cooking class, a basic home repair session, or a wine tasting with a local shop. Young professionals are busy during the day, so a two-hour event starting at seven in the evening works best. I would also keep the price low, around ten to fifteen dollars, and offer a small discount if someone brings a friend, because people are more likely to come when they know someone else there."
  ],
  tips: [
    "Câu 1: nêu sự kiện cụ thể farmers market, street festival, neighbourhood cleanup — tên riêng giúp câu trả lời thật.",
    "Câu 2: kênh thông tin Facebook group, notice board, posters, chat group — dùng mostly through, sometimes, a few neighbours share.",
    "Câu 3: đề xuất cụ thể evening workshops, cooking class, home repair session; nêu giờ 7 p.m., giá 10–15 dollars, discount for bringing a friend."
  ],
  tags: [
    "community",
    "events"
  ]
},
{
  id: "toeic-s3-019",
  part: "s3",
  context: "A home repair service is asking customers about their experience with maintenance and repairs. You are answering as a homeowner who recently had a plumbing issue fixed.",
  questions: [
    "What kind of repair do you most often need at home?",
    "How do you choose a repair person or company?",
    "Some companies now offer a yearly maintenance plan for a fixed fee. What would you consider before signing up?"
  ],
  samples: [
    "Plumbing problems, mainly. Our building is quite old, so we often have a leaking tap or a blocked drain. Last month the kitchen sink stopped draining completely, and we had to call someone the same day.",
    "I usually ask a neighbour for a recommendation, because I trust their experience more than online reviews. If nobody knows anyone, I check the ratings on a local services app and look for someone who offers a clear price before they start the work.",
    "I would look at three things. First, what is actually included — does it cover emergency calls, parts, and labour, or only the annual inspection? Second, how does the fixed fee compare to paying per visit over a normal year? And third, is there a contract lock-in, or can I cancel if the service is not good? I would only sign up if the plan covers emergencies and the price is lower than two normal repair visits."
  ],
  tips: [
    "Câu 1: nêu vấn đề phổ biến plumbing problems, leaking tap, blocked drain; thêm bối cảnh building is quite old.",
    "Câu 2: cách chọn ask a neighbour for a recommendation, check ratings on a local services app, look for clear price upfront.",
    "Câu 3: phân tích ba yếu tố what is included, compare to paying per visit, contract lock-in — đây là cách suy nghĩ thực tế khi xem gói dịch vụ."
  ],
  tags: [
    "home repair",
    "maintenance"
  ]
},
{
  id: "toeic-s3-020",
  part: "s3",
  context: "A courier company is surveying people who send and receive packages regularly. You are answering as someone who shops online frequently and sometimes sends parcels to family.",
  questions: [
    "How often do you receive a package at home?",
    "What do you do when you are not home to accept a delivery?",
    "The company is testing a locker system where you can pick up parcels at any time. Would you use it, and what would you want to know first?"
  ],
  samples: [
    "Two or three times a week, mostly things I order online. I also send a box to my parents about once a month, usually with books or clothes that do not fit anymore.",
    "If I know the courier is coming, I ask a neighbour to take it for me. Otherwise, the driver usually leaves a note and I reschedule for the next day or go to the depot myself, which takes about twenty minutes by bus.",
    "Yes, I would use it, especially for packages that do not fit in the mailbox. Before I decide, I would want to know three things: where the nearest locker is and whether it is on my way home, how many days the package stays in the locker before it is returned, and whether there is a size limit for large boxes. If the locker is convenient and keeps the parcel for at least three days, I would definitely switch to it."
  ],
  tips: [
    "Câu 1: tần suất two or three times a week, phân loại mostly things I order online, also send … once a month.",
    "Câu 2: giải pháp thực tế ask a neighbour, reschedule, go to the depot — dùng driver usually leaves a note.",
    "Câu 3: nêu điều kiện trước when I decide, I would want to know three things; liệt kê location, storage days, size limit — rất tự nhiên khi cân nhắc dịch vụ mới."
  ],
  tags: [
    "courier",
    "delivery"
  ]
},
{
  id: "toeic-s3-021",
  part: "s3",
  context: "An airport is asking travellers about their experience at the terminal. You are answering as someone who flew internationally last month.",
  questions: [
    "How early do you usually arrive at the airport before an international flight?",
    "What do you do while waiting for your flight?",
    "The airport is planning to add more self-service kiosks for check-in and bag drop. What is your opinion?"
  ],
  samples: [
    "I usually arrive three hours before departure. The airline recommends two hours, but I prefer to have extra time in case the security line is long, and I also like to have a coffee before I board.",
    "After security, I usually walk around the duty-free shops to see if there is anything interesting, and then I find a seat near my gate and read a book or listen to a podcast until boarding starts.",
    "I think more kiosks are a good idea because they reduce the queue at the counters. However, the machines must be easy to use for people who are not comfortable with technology, and there should still be staff available to help with special cases, such as oversized luggage or a name mismatch on the ticket. If the kiosk prints the bag tag clearly and tells you exactly where to drop the bag, it saves a lot of time."
  ],
  tips: [
    "Câu 1: three hours before departure, thêm lý do extra time in case the security line is long.",
    "Câu 2: hoạt động sau security — walk around duty-free shops, find a seat, read a book, listen to a podcast.",
    "Câu 3: I think … are a good idea because …; however, the machines must be easy to use … and there should still be staff available … — cân bằng lợi ích và rủi ro."
  ],
  tags: [
    "airport",
    "travel"
  ]
},
{
  id: "toeic-s3-022",
  part: "s3",
  context: "A car-sharing service is asking users about their experience with short-term rentals. You are answering as someone who uses the service for weekend trips.",
  questions: [
    "How often do you use a car-sharing service?",
    "What do you check before you start a trip?",
    "The company is thinking of offering a monthly subscription with a discount on hourly rates. Would this change how often you use the service?"
  ],
  samples: [
    "About twice a month, usually on weekends when I need to go somewhere that is not convenient by train. Last month I used it to visit a friend in the countryside and to pick up a large piece of furniture.",
    "I always check the fuel level or battery charge, and I take a quick photo of any scratch or dent on the car before I drive away. I also make sure the insurance details are in the glove compartment, just in case.",
    "It would not change my frequency much, because I only need a car for specific trips, not on a regular schedule. A subscription makes sense for someone who drives every week, but for me the pay-per-hour model is already cheaper. I would consider it only if the subscription included free cancellation and worked across different cities, so I could use it when I travel for work."
  ],
  tips: [
    "Câu 1: tần suất about twice a month, bối cảnh usually on weekends, ví dụ cụ thể visit a friend, pick up furniture.",
    "Câu 2: quy trình kiểm tra check the fuel level or battery charge, take a photo of any scratch, insurance details in the glove compartment.",
    "Câu 3: so sánh pay-per-hour vs subscription, nêu điều kiện would consider it only if … included free cancellation and worked across different cities."
  ],
  tags: [
    "car sharing",
    "transport"
  ]
},
{
  id: "toeic-s4-015",
  part: "s4",
  info: "Apartment Lease Terms — Oakwood Residences\n\nMonthly rent: $1,450 (one bedroom), $1,850 (two bedrooms)\nSecurity deposit: one month's rent\nLease length: 12 months minimum\n\nIncluded in rent: water, trash collection, building Wi-Fi\nTenant pays: electricity, gas, internet upgrade\n\nMove-in fees: $150 administration fee, $50 key deposit (refundable)\nParking: $75 per month (one assigned space, first come first served)\nPet policy: cats allowed, dogs under 15 kg with $200 pet deposit\n\nMaintenance requests: submit via resident portal, response within 24 hours\nLease renewal: 60 days notice required, rent increase up to 3%\n\nContact: leasing@oakwoodresidences.com or call 555-0188",
  questions: [
    "How much is the monthly rent for a two-bedroom apartment?",
    "What is the pet policy for dogs?",
    "Please tell me the move-in fees, the parking cost, and what utilities are included in the rent."
  ],
  samples: [
    "A two-bedroom apartment costs one thousand eight hundred fifty dollars per month. The one-bedroom is one thousand four hundred fifty dollars.",
    "Dogs are allowed if they weigh under fifteen kilograms, and there is a two hundred dollar pet deposit. Cats are allowed with no weight limit and no extra deposit.",
    "The move-in fees are one hundred fifty dollars for administration and fifty dollars for the key deposit, which is refundable when you return the key. Parking is seventy-five dollars per month for one assigned space. Utilities included in the rent are water, trash collection, and building Wi-Fi. You pay for electricity, gas, and any internet upgrade yourself."
  ],
  tips: [
    "Đọc giá tiền rõ: one thousand four hundred fifty, one thousand eight hundred fifty, seventy-five dollars.",
    "Câu 3 cần bao gồm move-in fees (admin + key deposit), parking cost, và utilities included — nhóm theo loại chi phí.",
    "Từ vựng: security deposit, lease length, move-in fees, assigned space, pet deposit, maintenance request, lease renewal."
  ],
  tags: [
    "housing",
    "lease"
  ]
},
{
  id: "toeic-s4-016",
  part: "s4",
  info: "FitLife Gym — Membership Options\n\nBasic: $35 per month\n- Access to cardio and weight area, 6:00 a.m. to 10:00 p.m.\n- Locker rental: $5 extra per month\n\nStandard: $55 per month\n- Everything in Basic, plus: all group classes, sauna, and steam room\n- One free personal training session per month\n- Locker included\n\nPremium: $85 per month\n- Everything in Standard, plus: 24/7 access, swimming pool, and tennis courts\n- Two free personal training sessions per month\n- Priority booking for popular classes\n- Guest pass: two free guest visits per month\n\nAll plans: $50 joining fee (waived for annual payment)\nAnnual payment: 10% discount\nCorporate discount: 15% off for companies with 5+ employees\n\nSign up at the front desk or fitlifegym.com\nFree trial: one week, no commitment",
  questions: [
    "What does the Standard membership include that the Basic does not?",
    "How much is the joining fee, and when is it waived?",
    "Please tell me the price and the main differences between the three membership levels."
  ],
  samples: [
    "The Standard membership includes all group classes, the sauna, and the steam room, which the Basic does not have. It also comes with one free personal training session per month and a locker, while the Basic charges five dollars extra for the locker.",
    "The joining fee is fifty dollars, and it is waived if you pay for the whole year upfront. You also get a ten percent discount with annual payment.",
    "The Basic plan is thirty-five dollars per month and gives you access to the cardio and weight area from six a.m. to ten p.m. The Standard is fifty-five dollars and adds group classes, sauna, steam room, one free training session, and a locker. The Premium is eighty-five dollars and adds twenty-four-hour access, the swimming pool, tennis courts, two free training sessions, priority booking, and two guest passes per month."
  ],
  tips: [
    "Khi so sánh các gói, dùng Basic gives …, Standard adds …, Premium adds … — cấu trúc này giúp người nghe thấy rõ sự nâng cấp.",
    "Đọc giá: thirty-five dollars, fifty-five dollars, eighty-five dollars per month; fifty dollars joining fee.",
    "Từ vựng: group classes, sauna, steam room, personal training session, locker rental, priority booking, guest pass, annual payment, corporate discount."
  ],
  tags: [
    "fitness",
    "gym membership"
  ]
},
{
  id: "toeic-s4-017",
  part: "s4",
  info: "QuickBite Food Delivery — Monthly Pass\n\nPrice: $9.99 per month (first month free for new users)\nBenefits:\n- Free delivery on orders over $15 from any restaurant\n- Exclusive discounts: 10% off at partner restaurants (marked with a gold badge)\n- Priority support: dedicated chat line, average response under 2 minutes\n- No surge pricing during peak hours (normally +$2 to +$5)\n\nTerms:\n- Auto-renews monthly, cancel anytime in the app\n- One pass per account, not transferable\n- Minimum order $15 for free delivery still applies\n- Partner restaurant list updated weekly\n\nCurrent promotion: sign up by June 30 and get a $10 credit for your next order\nCustomer support: help@quickbite.com or in-app chat",
  questions: [
    "How much does the monthly pass cost, and is there a free trial?",
    "What is the minimum order amount for free delivery with the pass?",
    "Please tell me the main benefits of the pass, and the current promotion for new users."
  ],
  samples: [
    "The pass costs nine dollars ninety-nine cents per month, and new users get the first month free. After that it auto-renews unless you cancel in the app.",
    "The minimum order for free delivery is still fifteen dollars, even with the pass. The pass removes the delivery fee, but the restaurant's minimum does not change.",
    "The main benefits are free delivery on orders over fifteen dollars from any restaurant, ten percent off at partner restaurants with the gold badge, priority support with a dedicated chat line, and no surge pricing during peak hours. The current promotion for new users who sign up by June thirtieth is a ten dollar credit for your next order."
  ],
  tips: [
    "Đọc giá chính xác: nine dollars ninety-nine cents per month, ten dollar credit, fifteen dollars minimum order.",
    "Câu 3 cần liệt kê đủ bốn lợi ích: free delivery, exclusive discounts, priority support, no surge pricing — và kèm promotion hiện tại.",
    "Từ vựng: monthly pass, auto-renew, surge pricing, peak hours, partner restaurant, exclusive discount, priority support, credit."
  ],
  tags: [
    "food delivery",
    "subscription"
  ]
},
{
  id: "toeic-s4-018",
  part: "s4",
  info: "SkyLink Airport Express — Train Schedule\n\nRoute: Airport Terminal 1 <-> City Central Station\nTravel time: 28 minutes\n\nFrequency:\n- Peak hours (6:00–9:00, 17:00–20:00): every 10 minutes\n- Off-peak: every 15 minutes\n- First train from airport: 4:45 a.m.\n- Last train from airport: 12:30 a.m.\n\nFares:\n- One way: $12.00 (adult), $6.00 (child 6–12), free (child under 6)\n- Round trip: $20.00 (adult), $10.00 (child)\n- Monthly pass: $180 (unlimited rides)\n- Group discount: 15% off for 4+ tickets bought together\n\nTickets: mobile app, ticket machines, or contactless card at gates\nFacilities: free Wi-Fi on board, luggage racks, priority seating\n\nService alerts: check skylinkexpress.com/alerts or follow @SkyLinkAlerts",
  questions: [
    "How long does the trip from the airport to the city centre take?",
    "What is the price of a round-trip ticket for an adult?",
    "Please tell me the train frequency during peak and off-peak hours, and the first and last train times from the airport."
  ],
  samples: [
    "The trip takes twenty-eight minutes from Airport Terminal One to City Central Station. The train is direct, so you do not need to change.",
    "A round-trip ticket for an adult costs twenty dollars. A one-way ticket is twelve dollars, so the round trip saves you four dollars.",
    "During peak hours, which are six to nine in the morning and five to eight in the evening, trains run every ten minutes. Off-peak, they run every fifteen minutes. The first train from the airport leaves at four forty-five a.m., and the last one leaves at twelve thirty a.m., so there is service for almost the whole day."
  ],
  tips: [
    "Đọc giờ rõ: four forty-five a.m., twelve thirty a.m., six to nine, five to eight.",
    "Câu 3 cần bao gồm frequency peak/off-peak, first train, last train — nhóm theo frequency trước, giờ tàu sau.",
    "Từ vựng: peak hours, off-peak, frequency, round trip, monthly pass, group discount, contactless card, luggage racks, service alerts."
  ],
  tags: [
    "airport",
    "train schedule"
  ]
},
{
  id: "toeic-s4-019",
  part: "s4",
  info: "HomeFix Appliance Repair — Service Information\n\nService hours: Monday to Saturday, 8:00 a.m. to 6:00 p.m.\nEmergency service: 24/7 for refrigerator, heating, and water heater breakdowns\n\nBooking: call 555-0166 or book online at homefixrepair.com\nOnline booking: choose appliance type, describe the problem, pick a time slot\nConfirmation: SMS and email within 15 minutes\n\nPricing:\n- Diagnostic fee: $49 (waived if you approve the repair)\n- Labour: $89 per hour (minimum one hour)\n- Parts: charged at cost plus 15%\n- Emergency surcharge: +$75 (nights, weekends, holidays)\n\nWarranty: 90 days on labour, 1 year on parts installed by HomeFix\nPayment: cash, card, or bank transfer\n\nWhat to have ready: appliance brand, model number, and a clear description of the issue",
  questions: [
    "What is the diagnostic fee, and when is it waived?",
    "How much is the emergency surcharge, and when does it apply?",
    "Please tell me the service hours, the pricing structure, and the warranty terms."
  ],
  samples: [
    "The diagnostic fee is forty-nine dollars, and it is waived if you approve the repair. If you decide not to fix it, you only pay the forty-nine dollars for the visit.",
    "The emergency surcharge is seventy-five dollars, and it applies to nights, weekends, and holidays. Normal service hours are Monday to Saturday, eight a.m. to six p.m., so anything outside that time counts as emergency.",
    "Service hours are Monday to Saturday, eight a.m. to six p.m., with twenty-four-seven emergency service for refrigerators, heating, and water heaters. The diagnostic fee is forty-nine dollars, waived if you approve the repair. Labour is eighty-nine dollars per hour with a one-hour minimum. Parts are charged at cost plus fifteen percent. Emergency calls have a seventy-five dollar surcharge. The warranty is ninety days on labour and one year on parts installed by HomeFix."
  ],
  tips: [
    "Đọc giá: forty-nine dollars, eighty-nine dollars per hour, fifteen percent, seventy-five dollars.",
    "Câu 3 cần tổng hợp service hours, pricing (diagnostic, labour, parts, emergency), và warranty — nhóm rõ ràng từng nhóm thông tin.",
    "Từ vựng: diagnostic fee, waived, labour, minimum one hour, at cost plus, surcharge, warranty, appliance, model number."
  ],
  tags: [
    "home repair",
    "appliance"
  ]
},
{
  id: "toeic-s4-020",
  part: "s4",
  info: "Riverside Community Centre — Autumn Class Schedule\n\nRegistration opens: Monday, 2 September, 9:00 a.m.\nClasses run: 16 September to 7 December (12 weeks)\n\nWeekly Classes:\n- Monday 7:00–8:30 p.m.  Beginner Yoga (Room A, $120 for 12 sessions)\n- Tuesday 6:30–8:00 p.m.  Cooking Basics (Kitchen Studio, $150 including ingredients)\n- Wednesday 7:00–8:30 p.m.  Digital Photography (Computer Lab, $130)\n- Thursday 7:00–8:30 p.m.  Creative Writing (Room B, $110)\n- Saturday 10:00–11:30 a.m.  Woodworking Basics (Workshop, $180 including materials)\n\nWeekend Workshops (single session, register separately):\n- 5 October, 1:00–4:00 p.m.  Home Repair Essentials ($45)\n- 19 October, 10:00 a.m.–1:00 p.m.  Autumn Baking ($55 including ingredients)\n- 2 November, 1:00–4:00 p.m.  Basic Car Maintenance ($40)\n\nDiscounts: 10% for seniors (65+), 15% for members\nRefund policy: full refund before second class, 50% before fourth class, no refund after\n\nContact: programs@riversidecc.org or 555-0155",
  questions: [
    "When does registration open for the autumn classes?",
    "How much does the Saturday woodworking class cost, and what is included?",
    "Please tell me the weekly class schedule, the prices, and the refund policy."
  ],
  samples: [
    "Registration opens on Monday, the second of September, at nine a.m. Classes run for twelve weeks, from the sixteenth of September to the seventh of December.",
    "The Saturday woodworking class costs one hundred eighty dollars for twelve sessions, and the price includes all materials. It runs from ten to eleven thirty in the morning.",
    "There are five weekly classes. Monday at seven p.m. is Beginner Yoga for one hundred twenty dollars. Tuesday at six thirty is Cooking Basics for one hundred fifty dollars including ingredients. Wednesday at seven is Digital Photography for one hundred thirty dollars. Thursday at seven is Creative Writing for one hundred ten dollars. Saturday at ten is Woodworking Basics for one hundred eighty dollars including materials. The refund policy gives a full refund before the second class, fifty percent before the fourth class, and no refund after that."
  ],
  tips: [
    "Đọc ngày tháng: second of September, sixteenth of September, seventh of December.",
    "Câu 3 cần liệt kê 5 lớp theo thứ tự ngày, kèm giá và ghi chú included ingredients/materials, sau đó đọc refund policy theo mốc: before second class, before fourth class, after that.",
    "Từ vựng: registration, weekly classes, weekend workshop, single session, including ingredients/materials, discount, refund policy, senior, member."
  ],
  tags: [
    "community centre",
    "classes"
  ]
},
{
  id: "toeic-w3-015",
  part: "w3",
  prompt: "Some companies require employees to attend regular team-building activities outside of work hours. Do you think this is a good policy? Give reasons and examples to support your answer.",
  outline: [
    "Hoạt động ngoài giờ có thể tăng gắn kết nhưng xâm phạm thời gian cá nhân",
    "Nhân viên có trách nhiệm gia đình khó tham gia đều đặn",
    "Nên tổ chức trong giờ làm hoặc tự nguyện, không bắt buộc",
    "Kết luận: tốt khi tự nguyện và trong giờ làm, xấu khi ép buộc ngoài giờ"
  ],
  sample: "I do not think it is a good policy to require employees to attend team-building activities outside of regular work hours. While building strong relationships among colleagues is valuable, mandatory events after hours can create resentment and exclude people with personal commitments.\n\nFirst, employees have lives beyond the office. Many have childcare responsibilities, elderly relatives to care for, or second jobs that make evening or weekend events impossible to attend. A single parent, for example, may need to pick up a child from daycare by six o'clock and cannot stay for a three-hour workshop or dinner. When attendance is required, that person faces an unfair choice between work and family. This pressure disproportionately affects women and caregivers, who already carry a heavier domestic burden in many societies.\n\nSecond, mandatory participation often backfires. People who feel pressured to attend are less likely to engage genuinely. They may show up physically but remain disengaged, which defeats the purpose of team building. Voluntary activities, by contrast, attract those who are genuinely interested and willing to contribute, leading to more authentic connections. Research on workplace motivation consistently shows that autonomy drives engagement; compulsory fun is an oxymoron.\n\nA better approach is to schedule team-building during work hours. A two-hour session on a Friday afternoon, a shared lunch, or a short workshop between meetings can achieve the same goal without intruding on personal time. Companies can also offer a variety of optional activities — such as a walking group, a book club, or a skill-sharing session — so employees can choose what fits their interests. When participation is a choice, the energy in the room is fundamentally different.\n\nIn conclusion, team cohesion matters, but it should not come at the cost of work-life balance. Voluntary, in-hours activities respect employees' boundaries and often produce better results than compulsory after-hours events. A culture that values rest as much as collaboration will ultimately build stronger teams.",
  tips: [
    "Mở bài nêu quan điểm rõ: I do not think it is a good policy…; tránh lẳng lóng.",
    "Dùng First, Second, A better approach, In conclusion để chia cấu trúc; mỗi đoạn một ý.",
    "Đưa ví dụ cụ thể: single parent, childcare, elderly care — giúp người chấm thấy bạn hiểu bối cảnh thực tế.",
    "Từ vựng hay dùng: work-life balance, mandatory vs. voluntary, backfire, resent, engage genuinely, intrude on personal time."
  ],
  tags: ["workplace", "team building", "work-life balance"]
},
{
  id: "toeic-w3-016",
  part: "w3",
  prompt: "In many cities, public transportation is becoming more expensive while service quality remains the same. Some people argue that the government should subsidize fares to keep them affordable. What is your opinion?",
  outline: [
    "Giá vé đắt khiến người nghèo khó tiếp cận, tăng xe cá nhân và ùn tắc",
    "Trợ cấp giúp công bằng xã hội và khuyến khích dùng xe buýt/tàu",
    "Nhưng ngân sách nhà nước có hạn, cần hiệu quả chi tiêu",
    "Kết luận: nên trợ cấp có mục tiêu (sinh viên, người cao tuổi, thu nhập thấp) thay vì giảm giá cho tất cả"
  ],
  sample: "I believe the government should provide targeted subsidies to keep public transportation affordable for those who need it most, rather than lowering fares for everyone. Affordable transit is essential for equity and for reducing traffic congestion, but blanked fare cuts can strain public budgets without solving the root problems.\n\nTo begin with, rising fares disproportionately affect low-income commuters, students, and seniors. When bus or train tickets become too expensive, people may switch to motorbikes or cars, which worsens traffic and air pollution. A student who commutes daily from the suburbs may spend a large share of a part-time income on transport. Subsidized passes for these groups ensure they can reach school, work, and medical appointments without hardship. In many European cities, youth and senior discounts are standard, and ridership among these groups remains high as a result.\n\nHowever, across-the-board fare reductions are costly and may not improve service quality. If the transit agency loses revenue, it might cut routes or delay maintenance, making the system less reliable for everyone. A better use of public funds is to invest in frequency, punctuality, and capacity — so that people choose transit because it is convenient, not just because it is cheap. Cities like Zurich and Singapore demonstrate that reliable service attracts riders even at higher prices.\n\nSome cities have adopted means-tested fare programs. In one example, residents earning below a certain threshold receive a fifty-percent discount on monthly passes, funded by a small congestion charge on private vehicles entering the city center. This approach supports equity while encouraging a shift away from cars. London's congestion charge, for instance, generates revenue that directly funds bus improvements.\n\nIn conclusion, I support government action to keep transit affordable, but the help should be focused on vulnerable groups. Combined with service improvements, targeted subsidies can make public transportation a realistic choice for more people without overburdening the budget. The goal is a system that works for everyone, not just those who can afford to drive.",
  tips: [
    "Chọn lập trường cân bằng: I believe the government should provide targeted subsidies… rather than lowering fares for everyone.",
    "Dùng To begin with, However, Some cities have adopted, In conclusion.",
    "Từ vựng chủ đề: subsidize, fare, means-tested, congestion charge, low-income commuters, equity, strain public budgets.",
    "Tránh nói government should pay for everything; hãy nêu giải pháp cụ thể (targeted subsidies, congestion charge)."
  ],
  tags: ["public transport", "government policy", "urban life"]
},
{
  id: "toeic-w3-017",
  part: "w3",
  prompt: "Some people think that hotels should allow guests to check in early or check out late without extra charge. Others believe these services should be paid. What is your opinion?",
  outline: [
    "Khách du lịch thường đến sớm/về muộn do giờ bay, thêm phí gây bất mãn",
    "Nhà khách cần thời gian dọn phòng, nhân viên làm thêm giờ — chi phí thực",
    "Có thể miễn phí trong khoảng giới hạn (ví dụ 1-2 giờ) hoặc tùy tình trạng phòng",
    "Kết luận: linh hoạt hợp lý hơn cứng nhắc; miễn phí một chút xây dựng thiện cảm"
  ],
  sample: "I think hotels should offer a reasonable grace period for early check-in and late check-out at no extra charge, rather than applying a strict fee for every minute. Flexibility in these situations costs the hotel little when rooms are available and builds significant goodwill with guests.\n\nFirst, travelers often have no control over flight or train schedules. A guest arriving on a 6 a.m. flight may reach the hotel by 7:30 a.m., hours before the standard 3 p.m. check-in. Charging a full night's rate for a few hours of rest feels punitive, especially when the room sat empty the previous night. Similarly, a late departure at 2 p.m. instead of 11 a.m. may not conflict with the next guest's arrival. A family with a late flight, for instance, would gladly pay for a day-use room if the price were reasonable, but a full-night charge is excessive.\n\nSecond, housekeeping schedules do require planning. If a room must be turned over quickly for the next guest, the hotel incurs real costs — overtime for staff or a delayed check-in for the incoming traveler. However, many days have gaps between departures and arrivals. A simple policy could allow free late check-out until 2 p.m. when the room is not needed immediately, and charge only when a conflict exists. Smart hotels use property management systems to track real-time occupancy and offer flexibility automatically.\n\nSome hotel chains already do this. One major brand offers complimentary late check-out to loyalty members and extends it to all guests when occupancy is below eighty percent. This approach rewards frequent customers and fills otherwise empty time without revenue loss. Another chain provides a courtesy hold on luggage and access to lobby amenities for early arrivals, which costs almost nothing but dramatically improves the guest experience.\n\nIn conclusion, a rigid fee for every early arrival or late departure ignores the reality of travel and the variability of hotel occupancy. A flexible, conditions-based policy — free within a reasonable window when operationally feasible — costs little and differentiates a hotel in a competitive market. Guests remember how they were treated when their plans didn't fit the standard schedule.",
  tips: [
    "Lập trường: I think hotels should offer a reasonable grace period… rather than applying a strict fee.",
    "Dùng First, Second, Some hotel chains already do this, In conclusion.",
    "Từ vựng: grace period, check-in/check-out, housekeeping, turnover, occupancy rate, loyalty members, punitive, goodwill.",
    "Ví dụ thực tế: loyalty program, occupancy below 80% — làm bài luận cụ thể và thuyết phục."
  ],
  tags: ["travel", "hotel", "customer service"]
},
{
  id: "toeic-w3-018",
  part: "w3",
  prompt: "Many banks now charge fees for basic services that used to be free, such as paper statements or in-branch withdrawals. Some argue this is fair because digital alternatives exist. Others say it penalizes people who cannot use digital banking. What is your view?",
  outline: [
    "Dịch vụ kỹ thuật số rẻ hơn cho ngân hàng, chuyển dịch hợp lý",
    "Nhưng người cao tuổi, vùng nông thôn, người khuyết tật khó dùng app/web",
    "Phí dịch vụ cơ bản là gánh nặng cho nhóm yếu thế tài chính",
    "Kết luận: nên giữ miễn phí cho nhóm yếu thế, hoặc cung cấp hỗ trợ chuyển đổi kỹ thuật số"
  ],
  sample: "I believe banks should not charge fees for basic services like paper statements or in-branch withdrawals without providing free alternatives for customers who cannot use digital channels. While digital banking reduces costs, penalizing vulnerable groups for the bank's efficiency gains is unfair and may violate principles of financial inclusion.\n\nTo begin with, many customers rely on traditional services out of necessity, not preference. An elderly person with limited vision may struggle to navigate a smartphone app. A rural resident may have unreliable internet. A low-income worker may not own a smartphone at all. For these individuals, a paper statement or a teller visit is not a luxury — it is the only way to manage their money. In the United Kingdom, the Financial Conduct Authority has warned that branch closures and digital-only services risk leaving vulnerable consumers behind.\n\nSecond, fees for basic services disproportionately affect those least able to pay. A five-dollar monthly charge for a paper statement may seem small to a bank, but it represents a meaningful share of a fixed pension or minimum wage. When banks remove free access to essential services, they effectively push the unbanked further from the financial system. Studies show that unbanked households pay significantly more for basic financial transactions like check cashing and money orders.\n\nSome banks have addressed this by waiving fees for seniors, students, or customers who receive government benefits. Others offer free digital literacy workshops at branches. A major Australian bank, for example, employs \"digital champions\" in branches to help older customers learn mobile banking at their own pace. These approaches reduce digital exclusion without forcing every customer onto a platform they cannot use.\n\nIn conclusion, the shift to digital should not come at the expense of those who cannot follow. Banks can maintain free basic services for vulnerable groups while encouraging digital adoption through incentives — not penalties — for those who are able to switch. Financial inclusion means meeting customers where they are, not where the bank wishes they were.",
  tips: [
    "Lập trường rõ ràng: I believe banks should not charge fees… without providing free alternatives.",
    "Dùng To begin with, Second, Some banks have addressed this, In conclusion.",
    "Từ vựng: financial inclusion, digital literacy, vulnerable groups, unbanked, waive fees, disproportionately affect, fixed income.",
    "Đừng quên nêu giải pháp cân bằng: waive fees for seniors/students, digital literacy workshops."
  ],
  tags: ["banking", "digital divide", "financial inclusion"]
},
{
  id: "toeic-w3-019",
  part: "w3",
  prompt: "Some companies provide free meals and snacks in the office. Do you think this is a good use of company resources? Give reasons and examples.",
  outline: [
    "Ăn uống miễn phí tiết kiệm thời gian, tăng năng suất, giữ chân nhân tài",
    "Chi phí thấp so với lương/thưởng, tạo văn hóa tích cực",
    "Nhưng cần quản lý rác thải thực phẩm, đáp ứng chế độ ăn đặc biệt",
    "Kết luận: đầu tư xứng đáng nếu làm đúng cách, không phải lãng phí"
  ],
  sample: "I believe providing free meals and snacks in the office is a good use of company resources when managed well. The cost is modest compared to salaries and recruitment expenses, yet the benefits for productivity, retention, and culture can be significant.\n\nFirst, free food saves employees time. Without an on-site option, a worker may spend forty-five minutes leaving the building, queuing, eating, and returning. Over a year, that adds up to hundreds of lost hours. A catered lunch or a stocked pantry lets people eat quickly and return to focused work. One tech company estimated that its free lunch program saved each engineer about ninety minutes per week, which translated into an extra project completed per quarter. Even at a conservative valuation, the return on investment far exceeds the per-meal cost.\n\nSecond, meals create informal collaboration. When people from different teams sit together, they exchange ideas that would not arise in scheduled meetings. A designer might overhear a developer discussing a constraint and suggest a simpler approach. These spontaneous interactions are hard to engineer but easy to enable with a shared dining space. Google's famous cafeterias were designed specifically to maximize cross-team encounters, and many startups now copy this model on a smaller scale.\n\nHowever, companies must address food waste and dietary needs. Ordering too much leads to waste; offering only standard options excludes vegetarians, halal, or gluten-free employees. A survey beforehand and a feedback loop can keep the program efficient and inclusive. Some firms partner with apps that let employees pre-order meals, reducing waste to near zero while accommodating every dietary requirement.\n\nIn conclusion, free office meals are not a perk for its own sake — they are a practical investment in time, collaboration, and employee satisfaction. With thoughtful planning, the return far exceeds the cost. The best programs treat food as infrastructure, not indulgence, and measure their impact on the metrics that matter: retention, engagement, and output.",
  tips: [
    "Lập trường: I believe providing free meals… is a good use of company resources when managed well.",
    "Dùng First, Second, However, In conclusion; dẫn số liệu cụ thể (ninety minutes per week, extra project per quarter).",
    "Từ vựng: productivity, retention, catered, pantry, spontaneous interactions, dietary needs, food waste, inclusive.",
    "Tránh nói free food solves everything; thừa nhận cần quản lý rác thải và chế độ ăn đặc biệt."
  ],
  tags: ["workplace", "perks", "productivity"]
},
{
  id: "toeic-w3-020",
  part: "w3",
  prompt: "Some people prefer to shop at large supermarkets, while others prefer small local shops. Which do you prefer, and why?",
  outline: [
    "Siêu thị lớn: giá rẻ, đa dạng, tiện lợi một chỗ, nhưng xa, đông đúc",
    "Cửa hàng nhỏ: gần nhà, thân thiện, hỗ trợ kinh tế địa phương, nhưng ít loại, giá cao hơn",
    "Tùy nhu cầu: mua hàng tuần thì siêu thị, mua gấp/đời sống thì cửa hàng nhỏ",
    "Kết luận: kết hợp cả hai tùy mục đích, không chỉ chọn một"
  ],
  sample: "I prefer to use both large supermarkets and small local shops depending on what I need, because each serves a different purpose. For a weekly stock-up, the supermarket is more practical; for daily essentials or last-minute items, the corner store is more convenient.\n\nLarge supermarkets offer lower prices, a wider selection, and the ability to buy everything in one trip. A family doing a weekly grocery run can get fresh produce, household cleaners, and pantry staples without visiting multiple stores. Loyalty programs and bulk discounts add further savings. However, supermarkets are often located farther from residential areas, require a car or a long bus ride, and can be crowded on weekends. The sheer size can also be overwhelming — finding a single item may take ten minutes in a warehouse-style layout.\n\nSmall local shops, on the other hand, are within walking distance for most residents. They open early and close late, and the staff often know regular customers by name. Buying from them keeps money in the neighborhood and supports local jobs. The trade-off is higher prices and limited variety — you may not find specialized ingredients or large pack sizes. But for a loaf of fresh bread, a carton of milk, or a quick snack, the convenience of a two-minute walk outweighs the price difference.\n\nMy own routine reflects this balance. I go to the supermarket every Saturday for the heavy weekly shop, but I stop at the bakery and the convenience store near my apartment during the week for bread, milk, or a quick snack. This combination gives me the best of both worlds. On weekends when I have time, I also visit the farmers' market for seasonal produce, which supports local agriculture directly.\n\nIn conclusion, neither option is universally better. The smart approach is to match the store to the task: supermarkets for planned, high-volume trips; local shops for speed, proximity, and community connection. A vibrant retail ecosystem needs both, and consumers benefit most when they use each for what it does best.",
  tips: [
    "Lập trường cân bằng: I prefer to use both… depending on what I need.",
    "Dùng Large supermarkets offer…, Small local shops…, on the other hand, My own routine…, In conclusion.",
    "Từ vựng: stock-up, loyalty programs, bulk discounts, walking distance, specialized ingredients, support local jobs, best of both worlds.",
    "Cá nhân hóa ví dụ (My own routine…) giúp bài luận tự nhiên và dễ tin."
  ],
  tags: ["shopping", "daily life", "local economy"]
},
{
  id: "toeic-w3-021",
  part: "w3",
  prompt: "Many employees now work in hybrid arrangements, splitting time between the office and home. Some managers worry this reduces team cohesion. Do you think hybrid work harms teamwork? Give reasons.",
  outline: [
    "Làm việc lai có thể giảm tương tác ngẫu nhiên, khó xây dựng niềm tin",
    "Nhưng công cụ số (video call, chat, shared docs) bù đắp được nếu dùng tốt",
    "Cần thiết kế: ngày ở văn phòng cho họp nhóm, ngày tại nhà cho tập trung",
    "Kết luận: không tự hại đội nhóm nếu quản trị có chủ đích; quan trọng là cách tổ chức, không phải địa điểm"
  ],
  sample: "I do not think hybrid work inherently harms teamwork. The quality of collaboration depends on how the arrangement is designed, not on whether people share a physical space every day. With intentional practices, hybrid teams can be just as cohesive — sometimes more so — than fully in-office teams.\n\nThe concern about lost spontaneous interaction is real. In a traditional office, a quick hallway conversation or a shared lunch can resolve a misunderstanding or spark an idea. When half the team is remote, those moments disappear unless they are recreated deliberately. A team that relies only on scheduled meetings may become transactional and lose the social glue that builds trust. Research from Microsoft's Work Trend Index found that remote workers often report fewer serendipitous connections, which can weaken innovation over time.\n\nHowever, digital tools can bridge the gap when used with purpose. A daily fifteen-minute stand-up on video, a persistent chat channel for informal updates, and a shared document for meeting notes keep everyone aligned. One team I know reserves Tuesdays and Thursdays as in-office days for collaborative work — whiteboarding, pair programming, retrospectives — while Mondays and Fridays are focus-from-home days. This rhythm preserves both deep work and human connection. The key is making office days intentional, not mandatory for the sake of visibility.\n\nManagers also play a critical role. They must ensure remote members are not excluded from decisions made in the room, and that career opportunities are not tied to physical presence. When hybrid is treated as a first-class model rather than an exception, cohesion follows. Companies like GitLab and Automattic have built entirely remote cultures with strong cohesion by investing heavily in documentation, async communication, and regular virtual social events.\n\nIn conclusion, hybrid work does not harm teamwork by default. Poorly managed hybrid work does. With structured overlap days, inclusive communication norms, and leadership that values outcomes over visibility, teams can thrive across locations. The future of work is not about where we sit, but how we connect.",
  tips: [
    "Lập trường: I do not think hybrid work inherently harms teamwork.",
    "Dùng The concern… is real, However, Managers also play a critical role, In conclusion.",
    "Từ vựng: hybrid arrangement, spontaneous interaction, transactional, social glue, stand-up, persistent chat channel, focus-from-home, inclusive communication norms, outcomes over visibility.",
    "Ví dụ cụ thể: Tuesdays/Thursdays in-office, Mondays/Fridays remote — mô hình thực tế dễ hình dung."
  ],
  tags: ["workplace", "hybrid work", "teamwork"]
},
{
  id: "toeic-w3-022",
  part: "w3",
  prompt: "Some cities have introduced congestion charges for drivers entering the city center during peak hours. Do you think this is an effective way to reduce traffic? Give reasons and examples.",
  outline: [
    "Phí ùn tắc giảm xe cá nhân, khuyến khích dùng xe buýt/tàu, giảm ô nhiễm",
    "Doanh thu có thể tái đầu tư cho giao thông công cộng",
    "Nhưng ảnh hưởng người nghèo phải lái xe do không có lựa chọn khác",
    "Kết luận: hiệu quả nếu kèm cải thiện giao thông công cộng và miễn giảm cho nhóm yếu thế"
  ],
  sample: "I believe congestion charges can be effective at reducing traffic, but only when paired with reliable public transit alternatives and protections for low-income drivers. A fee alone pushes some cars off the road, but without better options, it simply penalizes people who have no choice but to drive.\n\nEvidence from cities that have implemented such charges supports this view. After London introduced its congestion charge in 2003, traffic entering the zone fell by about fifteen percent, and bus ridership rose. The revenue — hundreds of millions of pounds per year — was reinvested in bus services, cycling lanes, and road maintenance. Stockholm saw a similar drop in vehicles and a measurable improvement in air quality after its trial became permanent. In Milan, the Area C charge reduced traffic by nearly thirty percent and cut particulate matter concentrations significantly.\n\nHowever, the burden falls unevenly. A nurse working a night shift may have no transit option at 5 a.m. and must drive. A small business owner delivering goods cannot easily switch to a cargo bike. If the charge applies equally to all, it becomes a regressive tax. Exemptions or discounts for essential workers, residents within the zone, and low-income households are necessary for fairness. London, for instance, offers a ninety-percent discount for residents and exemptions for disabled drivers.\n\nThe most successful schemes use a holistic approach: charge the fee, improve the alternatives, and protect the vulnerable. When people can choose a fast, frequent bus or train instead of driving, the charge becomes a nudge rather than a penalty. Singapore's Electronic Road Pricing system adjusts rates in real time based on actual traffic speeds, ensuring the price matches the congestion level.\n\nIn conclusion, congestion pricing works as part of a system, not as a standalone tool. Reduce traffic by making the better choice — public transit — genuinely attractive, and ensure the cost does not fall hardest on those with the least flexibility. Cities that treat the revenue as a transit fund, not a general budget supplement, see the most lasting benefits.",
  tips: [
    "Lập trường: I believe congestion charges can be effective… but only when paired with reliable public transit alternatives.",
    "Dùng Evidence from cities…, However, The most successful schemes…, In conclusion.",
    "Từ vựng: congestion charge, congestion pricing, zone, ridership, reinvest, air quality, regressive tax, essential workers, holistic approach, nudge vs. penalty.",
    "Dẫn số liệu thực tế (London 15%, Stockholm air quality) làm bài luận uy tín."
  ],
  tags: ["urban planning", "traffic", "environment"]
},
{
  id: "toeic-w2-021",
  part: "w2",
  email: "From: Ms. Aisha Rahman, IT Helpdesk\nTo: All Employees\nSubject: Scheduled Network Maintenance This Weekend\n\nDear Team,\n\nPlease be advised that the company network will undergo scheduled maintenance this Saturday, March 15, from 8:00 a.m. to 2:00 p.m. During this window, VPN access, internal file shares, and the intranet portal will be unavailable.\n\nIf you need to access any critical systems during this time, please contact the IT helpdesk by Friday at noon so we can arrange temporary alternatives.\n\nThank you for your cooperation.\n\nBest regards,\nAisha Rahman\nIT Helpdesk Manager",
  task: "Respond to the email. In your response, describe one concern and ask two questions.",
  sample: "Dear Ms. Rahman,\n\nThank you for the advance notice about the network maintenance on Saturday, March 15, from 8:00 a.m. to 2:00 p.m.\n\nI am concerned because I have a client deliverable due on Monday morning, and I was planning to work on the shared project files this weekend. Without VPN access, I will not be able to reach the files I need to complete the final review.\n\nCould you please let me know if there is a way to download the necessary files to my laptop before the maintenance window begins? Also, would it be possible to extend VPN access for a few hours on Sunday if the maintenance finishes ahead of schedule?\n\nI appreciate your help in finding a solution.\n\nBest regards,\nDavid Park\nSenior Analyst",
  tips: [
    "Đề yêu cầu 'describe one concern and ask two questions' — hãy nêu lo ngại cụ thể (deadline, file cần thiết) trước khi đặt câu hỏi.",
    "Hai câu hỏi nên khác mục đích: một hỏi về giải pháp trước (download file), một hỏi về giải pháp sau (extend access).",
    "Dùng Could you please let me know if… và Also, would it be possible to… để giữ giọng lịch sự, chuyên nghiệp."
  ],
  tags: ["IT", "maintenance", "workplace"]
},
{
  id: "toeic-w2-022",
  part: "w2",
  email: "From: Mr. Carlos Mendez, Branch Manager\nTo: Loan Applicants\nSubject: Additional Documents Required for Your Application\n\nDear Applicant,\n\nThank you for submitting your personal loan application. After an initial review, we require the following additional documents to proceed:\n\n1. Your most recent two months of bank statements (all pages).\n2. A letter from your employer confirming your position and monthly salary, dated within the last 30 days.\n\nPlease provide these by Friday, April 18. You may upload them through our secure portal or bring originals to any branch.\n\nIf you have questions, reply to this email or call 555-0199.\n\nSincerely,\nCarlos Mendez\nBranch Manager\nSummit Bank",
  task: "Respond to the email. In your response, provide the requested information and ask one question.",
  sample: "Dear Mr. Mendez,\n\nThank you for your email. I am writing to provide the additional documents for my loan application.\n\nI have uploaded my bank statements for February and March (all pages) to the secure portal today. Regarding the employer verification letter, I have requested it from my HR department, and they have confirmed it will be ready by Wednesday, April 16. I will upload it as soon as I receive it, well before the Friday deadline.\n\nCould you please confirm whether a digital copy of the employer letter is acceptable, or do you require the original with a wet signature?\n\nPlease let me know if anything else is needed.\n\nSincerely,\nElena Rodriguez",
  tips: [
    "Đề yêu cầu 'provide the requested information and ask one question' — hãy xác nhận từng mục tài liệu (đã nộp, sẽ nộp khi nào).",
    "Câu hỏi nên tập trung vào yêu cầu kỹ thuật (digital copy vs. original) để thể hiện sự chú ý chi tiết.",
    "Dùng I have uploaded…, I have requested…, Could you please confirm whether… — cấu trúc rõ ràng, chuyên nghiệp."
  ],
  tags: ["banking", "loan", "documents"]
},
{
  id: "toeic-w2-023",
  part: "w2",
  email: "From: Dr. Patricia Liu, Clinic Director\nTo: Patients of Greenfield Family Clinic\nSubject: New Online Appointment System Launching May 1\n\nDear Patients,\n\nStarting May 1, Greenfield Family Clinic will launch a new online appointment system. You will be able to book, reschedule, or cancel appointments through our website or mobile app. The current phone line for appointments will remain open but with reduced hours.\n\nTo use the new system, you must create an account using your patient ID and date of birth. A step-by-step guide is available at greenfieldclinic dot com slash guide.\n\nWe welcome your feedback during the transition.\n\nBest regards,\nDr. Patricia Liu\nClinic Director",
  task: "Respond to the email. In your response, give two pieces of information and ask one question.",
  sample: "Dear Dr. Liu,\n\nThank you for informing us about the new online appointment system launching on May 1.\n\nI would like to share two points. First, my elderly mother is a patient at your clinic, and she is not comfortable using a website or mobile app. Second, I have been a patient for over five years, and I would like to know if my past medical records will be accessible in the new system.\n\nCould you please let me know if the phone line will still be available for patients who prefer to book by phone after May 1, and what the new hours will be?\n\nI look forward to your reply.\n\nBest regards,\nMichael Chen",
  tips: [
    "Đề yêu cầu 'give two pieces of information and ask one question' — hai thông tin có thể là: một chia sẻ cá nhân (người thân không dùng được app), một thông tin về bản thân (lịch sử bệnh án).",
    "Câu hỏi tập trung vào lộ trình chuyển đổi (phone line hours) — thực tế và hữu ích.",
    "Dùng I would like to share two points. First…, Second… Could you please let me know if… để cấu trúc rõ ràng."
  ],
  tags: ["healthcare", "technology", "appointment"]
},
{
  id: "toeic-w2-024",
  part: "w2",
  email: "From: Ms. Keiko Tanaka, HR Coordinator\nTo: New Hires Starting June 2\nSubject: Onboarding Schedule and Required Items\n\nDear New Team Members,\n\nWelcome to Meridian Solutions! Your first day is Monday, June 2. Please arrive at the main reception by 8:30 a.m. with the following:\n\n- A government-issued photo ID\n- Your signed offer letter\n- Bank account details for payroll setup\n\nThe morning will include orientation, IT setup, and a team lunch. The afternoon is reserved for department introductions. A detailed schedule is attached.\n\nIf you have any questions before your start date, please reply to this email.\n\nWe look forward to meeting you!\n\nBest regards,\nKeiko Tanaka\nHR Coordinator",
  task: "Respond to the email. In your response, confirm two details and ask one question.",
  sample: "Dear Ms. Tanaka,\n\nThank you for the warm welcome and the detailed onboarding information.\n\nI would like to confirm two details. First, I will arrive at the main reception by 8:30 a.m. on Monday, June 2, with my passport, signed offer letter, and bank account details as requested. Second, I have a dietary restriction — I do not eat shellfish — and I wanted to let the team know in advance for the team lunch.\n\nCould you please let me know if there is a dress code for the first day, or is business casual acceptable?\n\nI am excited to join the team and look forward to Monday.\n\nBest regards,\nJames Wilson",
  tips: [
    "Đề yêu cầu 'confirm two details and ask one question' — xác nhận giờ đến/mang gì, và thêm một chi tiết cá nhân (dị ứng, chế độ ăn).",
    "Câu hỏi về dress code thực tế và phổ biến cho ngày đầu tiên.",
    "Dùng I would like to confirm two details. First…, Second… Could you please let me know if…; giọng nhiệt huyết, chuyên nghiệp."
  ],
  tags: ["workplace", "onboarding", "HR"]
},
{
  id: "toeic-w2-025",
  part: "w2",
  email: "From: Mr. Robert Clarke, Claims Department\nTo: Policyholder\nSubject: Claim Reference CL-2026-04451 — Additional Information Needed\n\nDear Policyholder,\n\nWe have received your claim for water damage to your apartment following the pipe burst on March 10. To process your claim, we need the following:\n\n1. A written estimate from a licensed contractor for the repair costs.\n2. Photographs of the damage taken before any cleanup began.\n3. A copy of the plumber's invoice showing the emergency repair.\n\nPlease submit these documents by May 5. You may email them to claims at summitinsure dot com or upload them to your online account.\n\nIf you have questions, call our claims hotline at 555-0177.\n\nSincerely,\nRobert Clarke\nSenior Claims Adjuster\nSummit Insurance",
  task: "Respond to the email. In your response, provide one piece of information, explain one difficulty, and ask one question.",
  sample: "Dear Mr. Clarke,\n\nThank you for your email regarding claim CL-2026-04451.\n\nI have attached the plumber's invoice for the emergency repair completed on March 10. However, I am unable to provide photographs taken before cleanup began, as the water had already spread to the hallway and posed a safety risk, so I had to start removing water immediately. I do have photos taken within two hours of the incident, which I can share.\n\nCould you please confirm if photos taken within two hours will be acceptable, or do you strictly require images from before any cleanup?\n\nI will obtain the contractor's written estimate this week and submit it before the May 5 deadline.\n\nSincerely,\nSarah Mitchell",
  tips: [
    "Đề yêu cầu 'provide one piece of information, explain one difficulty, and ask one question' — ba phần rõ rệt.",
    "Thông tin: đã có hóa đơn thợ ống nước. Khó khăn: không chụp được trước khi dọn do an toàn. Câu hỏi: hỏi về chấp nhận ảnh sau 2 giờ.",
    "Dùng I have attached…, However, I am unable to…, Could you please confirm if… — giọng hợp tác, không đối đầu."
  ],
  tags: ["insurance", "claim", "documents"]
},
{
  id: "toeic-w2-026",
  part: "w2",
  email: "From: Ms. Fatima Al-Sayed, Event Coordinator\nTo: Registered Attendees\nSubject: Tech Innovators Conference — Schedule Change\n\nDear Attendees,\n\nDue to a speaker cancellation, the keynote on \"AI in Healthcare\" scheduled for June 12 at 10:00 a.m. has been replaced with a panel discussion on \"Ethical AI Development\" at the same time. The original speaker's workshop on Friday afternoon has also been cancelled.\n\nYour registration remains valid for all other sessions. A revised agenda is attached.\n\nIf this change affects your travel plans, please let us know by May 20 so we can discuss options.\n\nBest regards,\nFatima Al-Sayed\nEvent Coordinator\nTech Innovators Conference",
  task: "Respond to the email. In your response, express one concern, provide one piece of information, and ask one question.",
  sample: "Dear Ms. Al-Sayed,\n\nThank you for the update on the schedule change for the Tech Innovators Conference.\n\nI am concerned because I specifically registered for the conference to attend the \"AI in Healthcare\" keynote, as it is directly relevant to my current research project. The replacement panel on \"Ethical AI Development\" is interesting but does not cover the clinical applications I was hoping to learn about.\n\nFor your information, I have already booked a non-refundable flight arriving on June 11 and departing on June 13.\n\nCould you please let me know if the original keynote materials or a recording will be made available to registered attendees after the conference?\n\nI appreciate your assistance.\n\nBest regards,\nDr. Priya Sharma",
  tips: [
    "Đề yêu cầu 'express one concern, provide one piece of information, and ask one question' — lo ngại: keynote bị hủy liên quan đến nghiên cứu; thông tin: đã book vé máy bay không hoàn tiền; câu hỏi: xin tài liệu/recording.",
    "Dùng I am concerned because…, For your information…, Could you please let me know if… — cấu trúc ba phần rõ ràng.",
    "Giọng chuyên nghiệp, nhẹ nhàng; không phàn nàn mà nêu lý do cụ thể."
  ],
  tags: ["event", "conference", "schedule change"]
},
{
  id: "toeic-w2-027",
  part: "w2",
  email: "From: Mr. David Ortiz, Building Management\nTo: Tenants of Riverside Tower\nSubject: Package Delivery Policy Update\n\nDear Residents,\n\nEffective June 1, the front desk will no longer accept package deliveries on behalf of residents. All packages must be delivered directly to your unit. If you are not home, the courier will leave a notice and attempt re-delivery the next business day.\n\nThis change is due to the high volume of packages and limited storage space at the front desk.\n\nIf you have concerns, please contact the management office at 555-0133.\n\nSincerely,\nDavid Ortiz\nBuilding Manager",
  task: "Respond to the email. In your response, describe one concern and ask two questions.",
  sample: "Dear Mr. Ortiz,\n\nThank you for notifying us about the package delivery policy change effective June 1.\n\nI am concerned because I work long hours and am rarely home during business hours when couriers typically attempt delivery. With the front desk no longer accepting packages, I risk missing multiple delivery attempts, which could result in packages being returned to the sender.\n\nCould you please let me know if there is a secure package locker system planned for the building? Also, would it be possible to authorize a specific neighbor or the concierge to sign for packages on my behalf?\n\nI would appreciate your guidance on this matter.\n\nSincerely,\nLisa Nguyen",
  tips: [
    "Đề yêu cầu 'describe one concern and ask two questions' — lo ngại: làm việc lâu, không ở nhà nhận hàng; hai câu hỏi: có locker không, có ủy quyền người khác ký hộ không.",
    "Dùng I am concerned because…, Could you please let me know if…, Also, would it be possible to… — giọng hợp tác, tìm giải pháp.",
    "Đề xuất giải pháp (locker, authorize neighbor) thể hiện tư duy chủ động."
  ],
  tags: ["housing", "delivery", "policy"]
},
{
  id: "toeic-w2-028",
  part: "w2",
  email: "From: Ms. Chloe Bennett, Training Department\nTo: All Staff\nSubject: Mandatory Data Privacy Training — Deadline June 30\n\nDear Colleagues,\n\nAs part of our annual compliance program, all employees must complete the Data Privacy Training module by June 30. The course takes approximately 90 minutes and is available on the learning portal. You may complete it in multiple sessions; your progress is saved automatically.\n\nUpon completion, you will receive a certificate. Managers will receive weekly completion reports for their teams.\n\nIf you experience technical issues, contact the training helpdesk at training at company dot com.\n\nThank you for your attention to this important requirement.\n\nBest regards,\nChloe Bennett\nTraining Manager",
  task: "Respond to the email. In your response, confirm one detail, describe one concern, and ask one question.",
  sample: "Dear Ms. Bennett,\n\nThank you for the reminder about the mandatory Data Privacy Training due by June 30.\n\nI confirm that I have accessed the learning portal and started the module today. However, I am concerned because the training videos do not have closed captions, and I have a hearing impairment that makes it difficult to follow audio-only content.\n\nCould you please let me know if a transcript or captioned version of the training is available, or if there is an alternative format I can use to meet the requirement?\n\nI want to complete this on time and appreciate your help.\n\nBest regards,\nMark Thompson",
  tips: [
    "Đề yêu cầu 'confirm one detail, describe one concern, and ask one question' — xác nhận: đã bắt đầu học; lo ngại: không có phụ đề, khuyết tật thính giác; câu hỏi: xin bản transcript hoặc phiên bản có caption.",
    "Dùng I confirm that…, However, I am concerned because…, Could you please let me know if… — chuyên nghiệp, nêu rõ nhu cầu hỗ trợ.",
    "Văn hóa inclusivity: hỏi về alternative format thể hiện ý thức quyền lợi ngang bằng."
  ],
  tags: ["workplace", "training", "accessibility"]
},
);
