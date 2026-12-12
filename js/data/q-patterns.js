/*
 * Interview questions — topic 'patterns' (Design Patterns & Clean Code). Schema: AGENTS.md section 4 (+ refs, section 13).
 */
(window.QUESTIONS = window.QUESTIONS || []).push(
{
  id: 'patterns-001',
  topic: 'patterns',
  level: 'mid',
  q: 'Khi code review, bạn nhìn vào đâu để nói một đoạn code "không clean"? Nêu 5 code smell cụ thể và ưu tiên xử lý cái nào trước.',
  a: `**Tóm tắt:** "Clean" (sạch, dễ đọc) không có nghĩa là đẹp hoàn hảo, mà là người đọc tốn ít công sức nhất để hiểu đúng, sửa đúng và test (kiểm thử tự động) được. Khi review (đọc code chéo trước khi merge), tôi tìm các **code smell** — dấu hiệu bề mặt cho thấy thiết kế bên trong có vấn đề, giống mùi khét trong bếp báo món ăn cháy trước khi nhìn thấy lửa. Năm smell tôi hay gặp nhất: **Long Method**, **Duplicate Code**, **Large Class**, **Primitive Obsession** và **Feature Envy**. Tôi ưu tiên xử lý smell khiến việc **test khó** hoặc **mỗi lần sửa phải sửa nhiều chỗ** trước, vì đó là lúc smell bắt đầu gây lỗi thật trên production.

### Các khái niệm nền cần nói rõ trước

- **Code review:** một người khác (hoặc nhiều người) đọc kỹ code của bạn trước khi đưa vào hệ thống chung, để bắt lỗi logic, rủi ro và chỗ khó hiểu. Đây là lưới an toàn rẻ nhất của team.
- **Refactoring (tái cấu trúc):** sửa cấu trúc bên trong của code để dễ đọc, dễ sửa hơn, nhưng **không đổi hành vi bên ngoài**. Ví dụ đời thường: xếp lại tủ quần áo cho gọn mà quần áo vẫn dùng được như cũ. Nếu vừa refactor vừa thêm tính năng, khi có lỗi sẽ không biết lỗi do phần nào.
- **Code smell:** không phải là bug (bug là code chạy sai), smell là dấu hiệu cho thấy code **sắp** sai hoặc sửa sẽ rất đau. Ví dụ một method dài 120 dòng chạy đúng hôm nay, nhưng tháng sau thêm yêu cầu nhỏ phải động vào 5 chỗ khác nhau trong đó.

### 5 code smell và cách sửa

| Smell | Dấu hiệu nhận biết khi nhìn code | Hại gì | Cách sửa (refactoring) |
|---|---|---|---|
| **Long Method** (method quá dài) | Một method trên 30-50 dòng, có nhiều khối việc nối tiếp, phải đọc từ đầu đến cuối mới hiểu | Khó test từng phần, sửa một khối dễ vỡ khối khác | **Extract Method:** tách từng khối thành method riêng có tên nói lên mục đích |
| **Duplicate Code** (trùng lặp) | Cùng một đoạn logic tính toán hoặc kiểm tra xuất hiện ở 2 chỗ trở lên, chỉ khác tên biến | Sửa lỗi ở một chỗ, quên chỗ còn lại, thành hai "phiên bản sự thật" khác nhau | Gộp thành một method hoặc một class dùng chung |
| **Large Class** (class quá to) | Class vài trăm dòng, nhiều field và method phục vụ nhiều việc không liên quan (vừa lưu DB, vừa gửi mail, vừa tính phí) | Vi phạm ý tưởng mỗi class một trách nhiệm; test phải dựng nhiều thứ giả không cần thiết | Tách theo trách nhiệm: phần tính toán ra class riêng, phần gửi thông báo ra class riêng |
| **Primitive Obsession** (ám ảnh kiểu thô) | Dùng {{String}}, {{int}}, {{double}} trần cho các khái niệm nghiệp vụ như tiền, email, mã đơn, trạng thái | Đặt nhầm giá trị mà trình biên dịch không cảnh báo; việc kiểm tra hợp lệ rải rác khắp nơi | Tạo **Value Object** (đối tượng giá trị): class nhỏ bất biến (không sửa sau khi tạo) đóng gói cả giá trị và quy tắc kiểm tra |
| **Feature Envy** (đố kỵ tính năng) | Một method chủ yếu đọc dữ liệu của class khác qua nhiều getter, còn dữ liệu của chính nó thì ít dùng (ví dụ method trong {{Order}} toàn gọi {{customer.getAddress().getCity()}}) | Logic bị đặt sai nhà, phải sửa nhiều class khi cấu trúc đổi | **Move Method:** chuyển method sang class sở hữu dữ liệu đó |

### Ví dụ code trước và sau: Long Method

~~~java
// TRƯỚC: một method làm 3 việc — kiểm tra, tính tiền, lưu và gửi xác nhận
public void processOrder(Order order) {
    if (order.getItems().isEmpty()) {
        throw new IllegalArgumentException("Đơn không có món nào");
    }
    double subtotal = 0;
    for (Item item : order.getItems()) {
        subtotal += item.getQty() * item.getPrice();
    }
    double discount = order.getCustomer().isVip() ? subtotal * 0.10 : 0;
    double total = subtotal - discount;   // tiền dùng double: dễ sai số lẻ
    order.setTotal(total);
    orderRepository.save(order);
    emailService.sendConfirmation(order.getCustomer().getEmail(), total);
}

// SAU: method gốc chỉ còn điều phối 3 bước, mỗi bước test độc lập được
public void processOrder(Order order) {
    validateOrder(order);                  // kiểm tra hợp lệ
    Money total = calculateTotal(order);   // tính tiền, trả về Value Object
    completeOrder(order, total);           // lưu đơn và gửi xác nhận
}
~~~

Chú ý hai điểm hay bị hỏi thêm: thứ nhất, tên method con tự nó đã là tài liệu — {{validateOrder}} đọc là hiểu, không cần comment giải thích dài dòng. Thứ hai, ở bản "sau" tiền được đóng trong {{Money}} thay vì {{double}}: {{double}} là số thực nhị phân nên 0.1 + 0.2 không chính xác bằng 0.3, với tiền thật điều này tích lũy thành sai lệch đối soát. Cách sửa chuẩn là lưu tiền theo số nguyên nhỏ nhất (xu, đồng) hoặc dùng {{BigDecimal}}.

### Cách ưu tiên khi nhiều smell cùng xuất hiện

~~~flow
title: Ưu tiên xử lý khi review
dir: TB
start[Đọc code trong PR]
smell{Thấy dấu hiệu smell?}
impact{Khó test hoặc khó sửa?}
high[Ưu tiên cao: tách và gộp]
mid[Ưu tiên vừa: tách class]
low[Để sau: đặt tên, định dạng]
fix[Refactor kèm test xanh]
start -> smell
smell -> impact: Có
smell -> low: Không rõ
impact -> high: Có
impact -> mid: Không
high -> fix
mid -> fix
low -> fix
~~~

Câu hỏi tôi tự đặt để xếp hạng: **"Nếu mai đổi yêu cầu ở chỗ này, sẽ phải sửa bao nhiêu chỗ?"** Trả lời được con số đó là đo được mức độ nghiêm trọng, thay vì cãi nhau cảm tính. Smell chỉ gây khó chịu về thẩm mỹ (tên biến chưa hay, thiếu một dòng trống) thì ghi chú nhẹ và để sau; smell làm test không viết được thì xử lý ngay trong chính PR đó, bằng các bước refactor nhỏ có test bảo vệ.

### Ví dụ đời thực

Một team thương mại điện tử có method {{processPayment()}} dài khoảng 120 dòng, làm cùng lúc: kiểm tra đơn, gọi cổng thanh toán, ghi sổ tiền, gửi email xác nhận. Triệu chứng: thêm một cổng thanh toán mới phải sửa 3 chỗ trong method, và trong nửa năm có 2 lần tính phí sai làm ảnh hưởng khoảng 5.000 đơn hàng. Điều tra: nguyên nhân không phải tay nghề viết từng dòng, mà là method ôm 4 trách nhiệm nên người sửa không thấy hết các nhánh. Xử lý: tách thành các method nhỏ theo đúng 4 trách nhiệm, mỗi method có test riêng cho đường đúng và đường lỗi. Kết quả đo được: thêm cổng mới từ khoảng 2 ngày xuống còn 4 giờ, và 6 tháng tiếp theo không có sự cố tính phí nào từ method này.

### Trả lời mẫu khi phỏng vấn

"Khi review, tôi không tìm lỗi 'xấu' theo cảm tính. Tôi tìm 5 smell: Long Method thì tách bằng Extract Method; Duplicate Code thì gộp về một chỗ; Large Class thì tách theo trách nhiệm; Primitive Obsession thì đóng gói thành Value Object như Money hay Email; Feature Envy thì chuyển method sang class chứa dữ liệu. Tôi xếp ưu tiên bằng một câu hỏi: nếu ngày mai đổi yêu cầu, bao nhiêu chỗ phải sửa? Smell nào khiến test khó viết hoặc sửa phải động nhiều file thì xử lý trước, có test bảo vệ. Tôi cũng không bắt tác giả sửa hết mọi smell trong một PR, vì refactor lớn trộn với thay đổi tính năng sẽ khó review và dễ gây lỗi."

> Senior tip: Đừng biến review thành cuộc tranh luận về sở thích đặt tên. Hãy hỏi tác giả một câu đo được: "Chỗ này mai đổi nghiệp vụ thì sửa mấy chỗ?" Nếu câu trả lời là 1 chỗ, code sạch hơn mọi checklist. Ngược lại, nếu refactor sạch quá mức biến một tính năng nhỏ thành 20 class, đó cũng là một dạng smell ngược — code sạch giả tạo nhưng khó hiểu.

### Lỗi hay gặp khi trả lời câu này

- Chỉ nêu định nghĩa 5 smell mà không nói dấu hiệu nhìn thấy bằng mắt và cách sửa.
- Nói "method trên 20 dòng là xấu" một cách máy móc: độ dài chỉ là dấu hiệu, điều quan trọng là method có làm nhiều việc và khó test hay không.
- Đề xuất refactor toàn bộ một file lớn trong một PR — reviewer không kiểm chứng nổi, rủi ro production cao.
`,
  follow: [
    'Method 40 dòng nhưng chỉ làm một việc đơn giản thì có nên tách không? Bạn lấy ngưỡng nào?',
    'Team bạn xử lý thế nào khi người viết code không đồng ý rằng đoạn đó có smell?',
    'Value Object khác với một class thường ở điểm gì? Cho ví dụ bằng Java record.',
  ],
  tags: ['code smell', 'refactoring', 'code review', 'clean code', 'long method'],
  refs: [
    { type: 'video', title: 'Martin Fowler @ OOP2014 "Workflows of Refactoring"', url: 'https://www.youtube.com/watch?v=vqEg37e4Mkw', note: 'Phần đầu nói về hai chế độ làm việc: thêm tính năng và refactor không trộn lẫn' },
    { type: 'book', title: 'Refactoring: Improving the Design of Existing Code (Martin Fowler)', url: 'https://martinfowler.com/books/refactoring.html' },
    { type: 'article', title: 'Code Smells Catalog (Refactoring.Guru)', url: 'https://refactoring.guru/refactoring/smells' },
  ],
},
{
  id: 'patterns-002',
  topic: 'patterns',
  level: 'senior',
  q: 'Dự án legacy có method 300 dòng không có test. Bạn refactor an toàn thế nào? Trình bày các bước: characterization test, extract method, strangler fig pattern.',
  a: `**Tóm tắt:** Refactor code cũ mà không có kiểm thử giống đi trên dây không có lưới. Quy trình an toàn gồm ba lớp bảo hiểm tăng dần: (1) viết **characterization test** — bộ test ghi lại hành vi **hiện tại** của code (đúng hay sai chưa xét, nhiệm vụ là phát hiện thay đổi); (2) **Extract Method** từng khối nhỏ, mỗi lần tách xong chạy lại bộ test đó; (3) nếu logic vẫn rối rắm, dùng **Strangler Fig** — viết bản mới chạy song song sau một lớp điều hướng, chuyển lưu lượng dần rồi mới xóa bản cũ. Tuyệt đối không refactor và thêm tính năng trong cùng một đợt sửa.

### Giải thích thuật ngữ cho người mới

- **Legacy code (code cũ lâu năm):** code đã chạy thật nhiều năm nhưng documentation (tài liệu) ít, người viết đầu tiên có thể đã nghỉ, và không ai dám chắc sửa chỗ này có vỡ chỗ kia không. Đặc điểm nguy hiểm nhất của legacy không phải là "xấu", mà là **không có lưới bảo hiểm**.
- **Characterization test (test đặc trưng):** khác với test thông thường viết theo ý "đáng lẽ code phải cho kết quả X", characterization test ghi lại "code **đang** cho kết quả Y cho đầu vào này" — kể cả khi Y là một bug đã tồn tại lâu nay. Ví dụ đời thường: trước khi sửa một chiếc đồng hồ cũ, ta ghi lại kim giờ đang chỉ lệch bao nhiêu; sau khi sửa phải biết mình đã làm lệch thêm hay đã sửa đúng chỗ.
- **Seam (điểm nối):** chỗ trong code nơi bạn có thể thay thế một phần bằng phần khác mà không cần sửa phần còn lại. Ví dụ ổ cắm điện là seam: mọi phích cắm chuẩn đều thay được cho nhau. Không có seam thì không thay được từng phần, buộc phải thay cả hệ thống.
- **Feature flag (cờ tính năng):** công tắc bật tắt một chức năng từ xa bằng cấu hình, không cần deploy (triển khai bản mới) lại. Nó cho phép bật bản mới cho 10% người dùng trước và tắt ngay trong vài giây nếu có lỗi.

### Bước 1: Characterization test trước khi chạm vào code

Nguyên tắc vàng: **chưa có test xanh cho hành vi hiện tại thì chưa được sửa cấu trúc.** Tôi viết test bằng cách chạy method cũ với nhiều bộ đầu vào đại diện (khách VIP và thường, đơn rỗng, đơn có voucher hết hạn...) rồi ghi lại kết quả nó trả ra làm "mốc". Các mốc này cố tình không phán xét đúng sai nghiệp vụ; chúng chỉ trả lời câu hỏi "sau refactor, kết quả có đổi không?".

~~~java
// Method cũ 300 dòng, giờ chưa có test nào. Ví dụ: tính hóa đơn cho khách hàng
// Đầu vào: khách VIP, hai đơn 100 và 200, ngày lập hóa đơn 15/01/2024
// Hành vi HIỆN TẠI ghi lại được: tổng hàng 300, giảm 10% = 30, thuế VAT 10% trên 270 = 27
// Tổng cuối = 300 - 30 + 27 = 297. Test này khóa kết quả đó, dù chưa xét đúng sai nghiệp vụ
@Test
void characterize_vipHaiDon() {
    Customer vip = new Customer("C001", true);
    List<Order> orders = List.of(
        new Order("O1", Money.ofVnd(100_000), "SHIP"),
        new Order("O2", Money.ofVnd(200_000), "PICKUP"));
    Invoice inv = service.calculateInvoice(vip, orders, LocalDate.of(2024, 1, 15));
    assertEquals(Money.ofVnd(300_000), inv.getSubtotal());
    assertEquals(Money.ofVnd(30_000), inv.getDiscount());
    assertEquals(Money.ofVnd(27_000), inv.getTax());
    assertEquals(Money.ofVnd(297_000), inv.getTotal());
}
~~~

Số lượng hợp lý cho bước này là khoảng 20-30 test phủ các đường chạy chính, không phải mọi trường hợp biên. Nếu method cũ khó gọi trực tiếp trong test (phụ thuộc DB thật, gọi API ngoài), điểm nối đầu tiên thường phải tạo bằng tay: tách phần thuần tính toán ra khỏi phần đọc ghi dữ liệu, để phần tính toán test được bằng dữ liệu mẫu trong bộ nhớ.

### Bước 2: Extract Method từng nhịp nhỏ

~~~flow
title: Vòng lặp refactor an toàn
dir: TB
start[Bắt đầu: test cũ xanh]
pick[Tách một khối nhỏ]
run[Chạy toàn bộ test]
ok{Test vẫn xanh?}
fix[Sửa lại nhịp vừa tách]
done[Hoàn tất, dọn code cũ]
start -> pick
pick -> run
run -> ok
ok -> fix: Không
fix -> run
ok -> pick: Còn khối
ok -> done: Hết khối
~~~

Mỗi nhịp chỉ tách **một** khối logic có tên gọi rõ ràng, chạy test ngay, xanh mới đi tiếp. Đỏ thì quay lại nhịp vừa tách — tức là phạm vi nghi phạm chỉ nằm trong vài dòng vừa động vào, sửa rất nhanh. Đây là lý do refactor theo nhịp nhỏ rẻ hơn nhiều so với sửa một lượt lớn: chi phí phát hiện lỗi nằm ở chỗ sai bị khoanh vùng sẵn.

~~~java
// SAU tách: method gốc ngắn lại thành danh sách các bước theo đúng thứ tự nghiệp vụ
public Invoice calculateInvoice(Customer customer, List<Order> orders, LocalDate date) {
    validateInput(customer, orders, date);                 // kiểm tra đầu vào
    Money subtotal = calculateSubtotal(orders);            // cộng tiền hàng
    Money discount = applyDiscounts(customer, subtotal, date); // giảm giá
    Money tax = calculateTax(subtotal.minus(discount));    // thuế trên phần còn lại
    Money shipping = calculateShipping(orders, customer);  // phí giao, lấy hàng = 0
    Money total = subtotal.minus(discount).plus(tax).plus(shipping);
    return new Invoice(customer.getId(), date, subtotal, discount, tax, shipping, total);
}
// Mỗi method con dưới 20 dòng, viết test riêng cho từng cái thay vì test cả cục 300 dòng
~~~

### Bước 3: Strangler Fig khi logic vẫn quá rối

Strangler Fig (cây sung bóp nghẹn) là hình ảnh cây mới mọc quanh cây cũ rồi dần thay thế hẳn. Trong phần mềm: giữ nguyên code cũ, viết implementation (bản hiện thực) mới implement cùng một interface (giao diện hợp đồng), đặt một lớp điều hướng (router) ở trước để chọn bản nào xử lý theo feature flag. Ban đầu 100% lưu lượng đi bản cũ. Sau khi bản mới khớp kết quả với bản cũ trên dữ liệu thật, tăng dần tỉ lệ 10% rồi 50% rồi 100%, cuối cùng xóa bản cũ và lớp điều hướng.

~~~seq
title: Strangler chuyển dần lưu lượng
actors: Caller | Router | Legacy | NewImpl
Caller -> Router: tính hóa đơn
Router -> Legacy: flag tắt, gọi bản cũ
Legacy --> Router: kết quả bản cũ
Router --> Caller: trả kết quả cũ
Router -> NewImpl: flag bật cho 10 phần trăm
NewImpl --> Router: kết quả bản mới
note Router..NewImpl: so khớp kết quả hai bản
~~~

Ở quy mô một method trong monolith (ứng dụng nguyên khối), router chỉ là một bean chọn implementation theo flag. Ở quy mô hệ thống, router có thể là API gateway (cổng điều hướng lưu lượng ở cửa hệ thống) chuyển từng đường dẫn sang service mới. Điểm chung: **luôn thu hồi được trong vài giây** bằng cách tắt flag, không cần gỡ deploy.

### Ví dụ đời thực

Hệ thống tính phí của một ngân hàng có method {{calculateFee()}} khoảng 400 dòng và không test nào. Triệu chứng: thêm một loại phí mới mất khoảng 3 ngày, nửa năm có 2 sự cố tính sai phí trên production. Xử lý theo đúng ba bước: (1) viết 25 characterization test khóa kết quả hiện tại; (2) tách 6 method nhỏ, mỗi lần tách chạy lại 25 test; (3) viết bản tính phí mới có test theo TDD (test-driven development — viết test trước, code sau), chạy so sánh với bản cũ trên 10.000 trường hợp thật lấy từ DB sản xuất, khớp thì bật flag cho 10% lưu lượng trong một tuần rồi mới lên 100%. Kết quả đo được: thêm loại phí từ 3 ngày xuống 2 giờ, 12 tháng sau không còn sự cố tính phí.

### Trả lời mẫu khi phỏng vấn

"Với method legacy 300 dòng không test, tôi không sửa cấu trúc ngay. Bước một, tôi viết characterization test: chạy method cũ với 20 đến 30 bộ đầu vào đại diện, ghi lại kết quả hiện tại làm mốc, kể cả khi kết quả đó trông như bug. Bước hai, tôi Extract Method từng khối — kiểm tra đầu vào, tính tổng, tính giảm giá — mỗi nhịp tách xong chạy lại toàn bộ test, đỏ thì chỉ sửa nhịp vừa rồi. Bước ba, nếu logic nền tảng vẫn rối, tôi dùng Strangler Fig: viết bản mới implement cùng interface, đặt router chọn theo feature flag, so sánh kết quả hai bản trên dữ liệu thật rồi tăng dần tỉ lệ. Nguyên tắc xuyên suốt là không bao giờ refactor và thêm tính năng cùng một lúc, vì khi lỗi xuất hiện sẽ không biết nó đến từ phía nào."

> Senior tip: Characterization test không cần đẹp, chỉ cần chạy nhanh (vài giây) và đỏ đúng chỗ khi hành vi đổi. Cách sinh test rẻ nhất là lấy dữ liệu thật đã ghi log trên production: chạy method cũ với 10.000 đầu vào thật, lưu kết quả ra file, test đọc file đó để đối chiếu. Và nếu trong lúc refactor bạn phát hiện một bug cũ, hãy dừng tay: ghi lại thành issue riêng, sửa bug trong một đợt khác có test riêng — trộn hai việc là cách phổ biến nhất để tạo sự cố.

### Lỗi hay gặp khi trả lời câu này

- Đề xuất "viết lại toàn bộ từ đầu" (rewrite): bản mới thường mất nhiều tháng, trong lúc đó nghiệp vụ vẫn đổi, và các trường hợp biên ngầm trong code cũ bị mất hết.
- Tách method hàng loạt trong một commit lớn rồi mới chạy test: đỏ hàng loạt, không khoanh vùng được chỗ sai.
- Quên bước đo khớp kết quả hai bản trên dữ liệu thật trước khi tăng tỉ lệ lưu lượng của bản mới.
`,
  follow: [
    'Characterization test ghi lại cả bug cũ — vậy khi nào bạn mới sửa bug đó, và sửa ở bước nào?',
    'Method cũ gọi DB và API ngoài trực tiếp, không gọi được trong test thì bạn tạo điểm nối thế nào?',
    'Strangler Fig ở quy mô method khác gì ở quy mô hệ thống qua API gateway?',
  ],
  tags: ['legacy code', 'characterization test', 'extract method', 'strangler fig', 'refactoring'],
  refs: [
    { type: 'video', title: 'Strangler Things: How to De-risk Legacy Code Migrations', url: 'https://www.youtube.com/watch?v=293LfsszI_o', note: 'Giải thích facade điều hướng và cách chuyển lưu lượng dần sang hệ thống mới' },
    { type: 'doc', title: 'Strangler Fig Pattern (Microsoft Azure Architecture)', url: 'https://learn.microsoft.com/en-us/azure/architecture/patterns/strangler-fig' },
    { type: 'article', title: 'StranglerFigApplication (Martin Fowler)', url: 'https://martinfowler.com/bliki/StranglerFigApplication.html' },
  ],
},
{
  id: 'patterns-003',
  topic: 'patterns',
  level: 'senior',
  q: 'Cho ví dụ vi phạm Open/Closed Principle và Dependency Inversion Principle trong service Spring. Giải thích hậu quả và cách refactor.',
  a: `**Tóm tắt:** Hai nguyên lý này trả lời hai câu hỏi khác nhau khi đọc code. **Open/Closed (mở để mở rộng, đóng để sửa):** thêm một loại mới có sửa code cũ không? Vi phạm kinh điển là chuỗi {{switch}} hoặc {{if-else}} trên từng loại, cứ thêm loại mới là phải mở bụng class cũ ra sửa. **Dependency Inversion (đảo ngược phụ thuộc):** code cấp cao (nghiệp vụ) có bị trói vào chi tiết cấp thấp (DB cụ thể, thư viện HTTP) không? Vi phạm là service tự tạo và dùng thẳng class cụ thể, khiến muốn thay DB hay thay thư viện gọi mạng đều phải sửa service, và test trở nên nặng nề. Sửa OCP bằng Strategy với các bean đăng ký riêng lẻ; sửa DIP bằng cách khai báo interface tùy biến rồi tiêm (inject) qua constructor.

### Giải thích thuật ngữ lần đầu

- **Interface (giao diện):** một bản hợp đồng chỉ liệt kê "làm được những việc gì" (tên method và tham số), không nói làm thế nào. Nhiều class khác nhau có thể ký cùng hợp đồng này.
- **Concrete class (class cụ thể):** bản hiện thực thật sự của hợp đồng. Ví dụ hợp đồng "lưu đơn hàng" có bản cụ thể lưu xuống MySQL, bản khác lưu vào bộ nhớ cho test.
- **Dependency Injection, DI (tiêm phụ thuộc):** thay vì một class tự tạo ra thứ nó cần bằng {{new}} bên trong mình, Spring (hoặc người gọi) sẽ tạo sẵn và "tiêm" vào qua constructor. Như thuê nhà đã có sẵn ổ cắm chuẩn: bạn chỉ cần phích cắm đúng chuẩn, không cần tự chế điện trong nhà.
- **Bean (hạt đậu):** trong Spring, bean là một object do Spring khởi tạo và quản lý vòng đời thay vì bạn tự {{new}} ở khắp nơi.
- **Test double / fake:** bản giả dùng trong test. Một **fake** là bản hiện thực đơn giản chạy được (ví dụ repository lưu vào HashMap trong bộ nhớ); một **mock** là bản giả chỉ ghi lại cách được gọi để kiểm chứng, không làm việc thật.

### Vi phạm Open/Closed: giảm giá bằng switch

~~~java
// TRƯỚC: thêm loại khách mới (ví dụ học sinh) là phải sửa class này — vi phạm OCP
public BigDecimal discount(CustomerType type, BigDecimal amount) {
    return switch (type) {
        case VIP -> amount.multiply(new BigDecimal("0.10"));
        case MEMBER -> amount.multiply(new BigDecimal("0.05"));
        case NEW -> BigDecimal.ZERO;
    };
}
// Hại: mỗi lần thêm loại phải chạm vào code đã chạy ổn, phải test lại toàn bộ các loại cũ
~~~

Hậu quả đo được bằng số file và số test phải chạy lại: thêm một loại khách, sửa 1 method nhưng phải kiểm tra lại cả 3 loại cũ vì cùng một {{switch}}. Rủi ro kiểu này gọi là **regression** (hồi quy — sửa một chỗ làm vỡ chỗ khác vốn đang đúng).

### Vi phạm Dependency Inversion: service tự tạo đồ dùng cụ thể

~~~java
// TRƯỚC: OrderService tự new repository MySQL và tự new RestTemplate — vi phạm DIP
@Service
public class OrderService {
    private final MySqlOrderRepository repo = new MySqlOrderRepository(); // tự chế đồ
    private final RestTemplate http = new RestTemplate();                 // tự chế đồ

    public Order create(OrderRequest req) {
        Order saved = repo.save(new Order(req));       // trói chặt vào MySQL
        return http.postForObject("https://pay.example.com/charge", saved, Order.class);
    }
}
// Muốn test phải có DB thật và mạng thật. Đổi sang PostgreSQL hay WebClient là phải sửa service
~~~

Lưu ý cho chính xác: nếu service chỉ tiêm interface của Spring Data như {{JpaRepository}} thì đó đã là một interface, chưa vi phạm DIP theo nghĩa chặt. Vi phạm thật sự xuất hiện khi service phụ thuộc vào **chi tiết hạ tầng** như class repository tự viết cho một loại DB, URL gọi mạng hardcode (ghi cứng) trong thân method, hoặc tự {{new}} thư viện HTTP bên trong mình. Điểm bị hỏi khi phỏng vấn là chỗ đó.

### Refactor: Strategy cho OCP, interface tiêm vào cho DIP

~~~flow
title: Cấu trúc trước và sau refactor
dir: TB
group Trước: osOld, swOld
group Sau: osNew, policy, pVip, pMem
osOld[OrderService cũ]
swOld[switch trong service]
osNew[OrderService mới]
policy[DiscountPolicy interface]
pVip[VipDiscountPolicy bean]
pMem[MemberDiscountPolicy bean]
osOld -> swOld
osNew -> policy
policy -> pVip
policy -> pMem
~~~

~~~java
// SAU: mỗi loại khách là một bean riêng cùng ký một hợp đồng (tuân thủ OCP)
public interface DiscountPolicy {
    CustomerType type();
    BigDecimal discount(BigDecimal amount);
}

@Component
public class VipDiscountPolicy implements DiscountPolicy {
    public CustomerType type() { return CustomerType.VIP; }
    public BigDecimal discount(BigDecimal amount) { return amount.multiply(new BigDecimal("0.10")); }
}

// Service tiêm danh sách mọi policy, tự dựng Map tra cứu trong constructor.
// Thêm loại khách mới = thêm một class bean, KHÔNG sửa các class trên
@Service
public class DiscountService {
    private final Map<CustomerType, DiscountPolicy> byType;
    public DiscountService(List<DiscountPolicy> policies) {
        this.byType = policies.stream()
            .collect(Collectors.toUnmodifiableMap(DiscountPolicy::type, Function.identity()));
    }
    public BigDecimal discount(CustomerType type, BigDecimal amount) {
        DiscountPolicy policy = byType.get(type);
        return policy == null ? BigDecimal.ZERO : policy.discount(amount);
    }
}
~~~

Cách dựng Map trong constructor còn cho một lợi ích phụ hay được hỏi: nếu hai policy khai cùng một {{CustomerType}}, hàm {{toUnmodifiableMap}} sẽ ném lỗi ngay lúc khởi động ứng dụng (fail fast — lỗi lộ sớm thay vì im lặng dùng nhầm), thay vì âm thầm ghi đè nhau như cách đưa từng phần tử vào HashMap bằng tay.

Phần DIP sau khi refactor: {{OrderService}} chỉ nhận hai interface qua constructor — một interface cho việc lưu trữ do chính team định nghĩa theo nhu cầu nghiệp vụ (ví dụ {{save}} và {{findById}}), và một interface "cổng gọi thanh toán" (port) che đi thư viện HTTP phía sau. Trong test, ta tiêm bản fake lưu vào HashMap và bản giả ghi lại lần gọi; test chạy bằng miligiây, không cần DB thật. Khi đổi DB hay đổi thư viện HTTP, chỉ thay class hiện thực ở rìa hệ thống, phần nghiệp vụ không phải động vào.

Một lưu ý về tính trung thực của ví dụ trên: {{List<DiscountPolicy>}} là cú pháp của Java và Spring sẽ tự gom mọi bean cùng interface vào danh sách đó khi khởi động. Đây là cơ chế có sẵn của framework, không phải tự viết factory (nhà máy tạo đối tượng) dài dòng.

### Ví dụ đời thực

Một hệ thống đặt vé có service khoảng 600 dòng, tiêm thẳng class repository cho một loại DB và tự tạo thư viện HTTP để gọi cổng thanh toán; giảm giá vé xếp theo {{if-else}} trên loại vé. Triệu chứng: test tích hợp mất khoảng 3 phút mỗi lần chạy vì phải dựng DB thật, đổi cổng thanh toán phải sửa 2 service, thêm loại vé VIP phải sửa cả service giảm giá lẫn phần lưu trữ. Xử lý: tách hai interface ở rìa, mỗi loại vé thành một policy bean, dựng Map trong constructor. Kết quả: test đơn vị chạy khoảng 2 giây, thêm loại vé mới chỉ cần tạo một class, đổi cổng thanh toán không chạm vào service nghiệp vụ.

### Trả lời mẫu khi phỏng vấn

"Tôi phân biệt hai vi phạm bằng hai câu hỏi. Open/Closed hỏi: thêm loại mới có phải sửa code cũ không? Ví dụ giảm giá bằng switch trên loại khách — thêm học sinh là phải mở DiscountService ra sửa, đó là vi phạm OCP. Tôi sửa bằng Strategy: interface DiscountPolicy, mỗi loại khách một bean, service tiêm List rồi dựng Map theo loại trong constructor; thêm loại mới chỉ thêm class. Dependency Inversion hỏi ngược lại: code nghiệp vụ có phụ thuộc class cụ thể không? Ví dụ OrderService tự new MySqlOrderRepository và RestTemplate — đổi DB phải sửa service, test cần DB thật. Tôi sửa bằng cách định nghĩa interface ở mức nghiệp vụ và tiêm qua constructor, test dùng fake lưu vào HashMap. Tôi cũng nói rõ ranh giới: không tạo interface cho mọi class, chỉ tạo ở những điểm dự kiến thay đổi như lưu trữ và cổng thanh toán."

> Senior tip: Khi phỏng vấn, hãy tự hỏi "mai đổi nhà cung cấp ở chỗ này, mấy file phải sửa?" Câu trả lời là con số đo được giá trị của OCP và DIP. Nếu đáp án là 1 file ở rìa hệ thống thì abstraction đáng giá; nếu đáp án vẫn là 1 file dù có hay không có interface (vì chỉ có một hiện thực và không bao giờ đổi), interface đó chỉ thêm một lớp nhảy qua nhảy lại khi đọc code — đó đã là over-engineering, xem câu patterns-006.

### Lỗi hay gặp khi trả lời câu này

- Nhầm lẫn DI với DIP: tiêm một class cụ thể bằng constructor injection vẫn là DI nhưng vẫn vi phạm DIP.
- Tạo interface cho mọi class và mọi method, kể cả chỗ không bao giờ thay đổi — code có thêm lớp nhưng không có thêm tự do.
- Quên xử lý trường hợp trùng khóa (hai policy cùng loại) và loại không có trong danh sách, để hệ thống trả lỗi khó hiểu lúc chạy.
`,
  follow: [
    'Inject List<Policy> rồi dựng Map trong constructor khác gì inject thẳng Map<String, Policy> trong Spring?',
    'Khi nào bạn KHÔNG tạo interface cho một class, dù class đó đang được dùng ở nhiều nơi?',
    'Interface repository của Spring Data có phải lúc nào cũng nên bọc thêm một lớp interface tự định nghĩa không?',
  ],
  tags: ['SOLID', 'Open Closed', 'Dependency Inversion', 'Spring DI', 'Strategy'],
  refs: [
    { type: 'video', title: 'SOLID Design Principles with Java Examples | Clean Code and Best Practices | Geekific', url: 'https://www.youtube.com/watch?v=HoA6aZPR5K0', note: 'Ví dụ Java cho từng nguyên lý SOLID, gồm OCP và DIP' },
    { type: 'doc', title: 'Spring Framework Reference: Dependency Injection', url: 'https://docs.spring.io/spring-framework/reference/core/beans/dependencies/factory-collaborators.html' },
    { type: 'article', title: 'Dependency Injection (Martin Fowler)', url: 'https://martinfowler.com/articles/injection.html' },
  ],
},
{
  id: 'patterns-004',
  topic: 'patterns',
  level: 'mid',
  q: 'So sánh Strategy pattern vs if-else/switch vs enum có method. Khi nào chọn cái nào?',
  a: `**Tóm tắt:** Cả ba cách đều xử lý cùng một bài toán "theo từng loại thì làm khác nhau một chút", khác nhau ở chi phí mở rộng. **if-else/switch:** rẻ nhất, cho 2-3 nhánh ít đổi và logic ngắn. **Enum có method (khai báo enum mà mỗi hằng số tự định nghĩa hành vi của mình):** dùng khi tập loại **đóng kín**, biết trước toàn bộ lúc biên dịch (compile time) và muốn trình biên dịch nhắc khi quên một nhánh. **Strategy:** mỗi loại là một class/bean riêng cùng ký một interface, dùng khi loại thay đổi thường xuyên, logic phức tạp, cần tiêm dependency (phụ thuộc bên ngoài như DB hay API khác), hoặc cần thêm loại lúc chạy mà không sửa code cũ. Quy tắc thực dụng của tôi: bắt đầu bằng if-else, nâng lên enum khi tập loại đã đóng và cần an toàn kiểu, nâng lên Strategy khi bắt đầu thấy đau — thêm loại phải sửa nhiều chỗ, test khó, hoặc không thể thêm loại nếu không deploy lại.

### Giải thích thuật ngữ lần đầu

- **enum:** kiểu liệt kê của Java, dùng để khai báo một tập giá trị cố định có tên, ví dụ {{EMAIL}}, {{SMS}}, {{PUSH}}. "Có method" nghĩa là mỗi hằng số tự viết phần xử lý riêng của nó.
- **Strategy (chiến lược):** mẫu thiết kế đóng gói mỗi cách làm thành một class riêng có cùng interface. Ví dụ đời thường: nhiều ứng dụng bản đồ khác nhau (đi bộ, lái xe, xe buýt) cùng trả lời câu "đi thế nào", ứng dụng chính chỉ việc chọn một cái đúng lúc cần.
- **Runtime (lúc chạy):** thời điểm chương trình đang hoạt động (khác với lúc biên dịch). "Thêm loại lúc chạy" là thêm được mà không cần sửa và biên dịch lại code cũ.
- **Type-safe (an toàn kiểu):** trình biên dịch kiểm tra được tính đúng đắn của kiểu dữ liệu; sai kiểu là báo lỗi ngay khi biên dịch chứ không đợi đến lúc chạy mới nổ.

### Bảng so sánh thực dụng

| Tiêu chí | if-else / switch | Enum có method | Strategy |
|---|---|---|---|
| Số loại | 2-3, ít đổi | Cố định, đóng kín, biết trước | Mở, thêm thường xuyên |
| Logic mỗi loại | Ngắn, dưới khoảng 10 dòng | Trung bình, tự chứa trong hằng số | Dài, có trạng thái và dữ liệu riêng |
| Cần gọi DB/API khác | Không | Khó: hằng số enum không được Spring tiêm bean một cách tự nhiên | Được: mỗi bean tiêm dependency bình thường |
| Thêm loại mới | Sửa code cũ | Thêm hằng số vào enum, sửa file enum | Thêm một class bean, không sửa code cũ |
| An toàn khi quên nhánh | Switch biểu thức hiện đại báo lỗi biên dịch nếu thiếu nhánh enum | Tốt: thêm hằng số là mọi switch trên enum bị nhắc | Cần xử lý loại không tìm thấy bằng lỗi rõ ràng lúc chạy |
| Test | Test chung một method lớn | Test từng hằng số | Test từng strategy độc lập, chạy rất nhanh |

### Ba phiên bản của cùng một bài toán: gửi thông báo

~~~java
// Cách 1: if-else — hợp khi mới có EMAIL và SMS, logic rất ngắn, ít đổi
public void send(NotificationChannel channel, String to, String text) {
    if (channel == NotificationChannel.EMAIL) {
        mailSender.send(to, text);
    } else if (channel == NotificationChannel.SMS) {
        smsClient.send(to, text);
    }
}
~~~

~~~java
// Cách 2: enum có method — hợp khi tập kênh đóng kín và logic tự chứa, không cần tiêm thêm gì
public enum NotificationChannel {
    EMAIL {
        @Override public void send(String to, String text) { /* gửi mail bằng cấu hình tĩnh */ }
    },
    SMS {
        @Override public void send(String to, String text) { /* gọi API SMS lưu địa chỉ trong enum */ }
    },
    PUSH {
        @Override public void send(String to, String text) { /* bắn thông báo đẩy */ }
    };
    public abstract void send(String to, String text);
}
// Cách gọi: channel.send(to, text) — ngắn gọn, nhưng muốn tiêm một SMS client có quản lý
// kết nối và cấu hình xoay vòng thì enum trở nên gượng ép
~~~

~~~java
// Cách 3: Strategy — mỗi kênh là một bean của Spring, tiêm được dependency thật
public interface NotificationSender {
    NotificationChannel channel();
    void send(String to, String text);
}

@Component
public class EmailSender implements NotificationSender {
    private final JavaMailSender mail;   // tiêm qua constructor như bean bình thường
    public EmailSender(JavaMailSender mail) { this.mail = mail; }
    public NotificationChannel channel() { return NotificationChannel.EMAIL; }
    public void send(String to, String text) { /* dùng mail đã tiêm */ }
}

// Service gom mọi sender, dựng Map theo kênh trong constructor (fail fast nếu trùng kênh)
@Service
public class NotificationService {
    private final Map<NotificationChannel, NotificationSender> byChannel;
    public NotificationService(List<NotificationSender> senders) {
        this.byChannel = senders.stream().collect(
            Collectors.toUnmodifiableMap(NotificationSender::channel, Function.identity()));
    }
    public void send(NotificationChannel channel, String to, String text) {
        NotificationSender sender = byChannel.get(channel);
        if (sender == null) throw new IllegalArgumentException("Kênh chưa hỗ trợ: " + channel);
        sender.send(to, text);
    }
}
~~~

Một cạm bẫy bắt buộc phải nói kèm Strategy trong Spring: bean mặc định là **singleton** (chỉ tạo một instance duy nhất và dùng chung cho mọi request). Vì vậy class strategy phải **stateless** (không giữ trạng thái riêng theo từng lần gọi trong field). Nếu một strategy lưu "đơn hàng đang xử lý hiện tại" vào field của nó, hai request đồng thời sẽ ghi đè lẫn nhau — lỗi đua tranh (race condition) rất khó truy. Trạng thái của từng lần gọi phải nằm trong tham số của method, không nằm trong field của bean.

### Cây quyết định chọn cách nào

~~~flow
title: Chọn if-else, enum hay Strategy
dir: TB
start[Có logic rẽ theo từng loại]
runtime{Thêm loại lúc chạy, không sửa code cũ?}
inject{Cần tiêm dependency ngoài?}
closed{Tập loại đóng kín, biết hết?}
simple{Logic ngắn, còn đang khám phá?}
strat[Strategy dạng bean]
enumC[Enum có method]
ifelse[if-else hoặc switch]
start -> runtime
runtime -> strat: Có
runtime -> inject: Không
inject -> strat: Có
inject -> closed: Không
closed -> enumC: Có
closed -> simple: Không
simple -> ifelse: Có
simple -> strat: Không, đã lặp và đau
~~~

Đọc cây quyết định này theo thứ tự ưu tiên: lý do lên Strategy phải là một nhu cầu đo được (thêm loại lúc chạy, cần tiêm dependency, hoặc đã đau thật vì phải sửa nhiều chỗ), không phải "thấy Strategy hay nên dùng cho sang". Ngược lại, nếu tập loại đóng kín như trạng thái đơn hàng {{NEW, PAID, SHIPPED, DELIVERED, CANCELLED}} và logic chỉ là hiển thị tên, enum thắng cả ba tiêu chí: ngắn nhất, an toàn nhất, không cần bean nào.

### Ví dụ đời thực

Tính năng thông báo của một sàn thương mại điện tử tiến hóa qua ba giai đoạn. Giai đoạn một (MVP — bản tối thiểu để ra mắt): chỉ có EMAIL và SMS, dùng if-else trong một service, chạy tốt không vấn đề gì. Giai đoạn hai: thêm PUSH và ZALO, đồng thời SMS chuyển sang dùng nhà cung cấp mới cần tiêm client có cấu hình kết nối — enum bắt đầu gượng vì hằng số enum không nhận được bean đã cấu hình. Giai đoạn ba (marketplace): người bán được tự chọn kênh và mẫu thông báo, logic tra cấu hình trong DB. Lúc này Strategy thắng rõ: mỗi kênh một bean, tiêm repository cấu hình, thêm kênh mới chỉ thêm class. Kết quả đo được: thêm một kênh thông báo từ 1 ngày (sửa và test lại service lớn) xuống khoảng 30 phút (một class mới và một test riêng).

### Trả lời mẫu khi phỏng vấn

"Tôi chọn theo mức độ thay đổi của tập loại. Hai ba nhánh, logic ngắn, ít đổi thì if-else hoặc switch — rẻ nhất và dễ đọc nhất. Tập loại đóng kín và biết trước, ví dụ trạng thái đơn hàng, thì enum có method: thêm một hằng số là trình biên dịch nhắc mọi switch còn thiếu, và không cần tạo bean nào. Strategy chỉ dùng khi có lý do cụ thể: loại được thêm lúc chạy từ cấu hình hoặc plugin, logic phức tạp cần tiêm DB hay client ngoài, hoặc thêm loại mới đang phải sửa nhiều chỗ. Ví dụ thông báo: MVP dùng if-else, khi cần tiêm SMS client tôi chuyển sang Strategy với Map dựng trong constructor. Tôi không bắt đầu bằng Strategy, vì đó là trả tiền trước cho một thay đổi chưa chắc xảy ra — over-engineering."

> Senior tip: Enum có method là "Strategy nhẹ" bị đánh giá thấp: nó cho cảm giác đa hình (polymorphism — cùng một lời gọi, hành vi khác nhau theo đối tượng) mà không cần Spring, không cần Map, không cần xử lý null khi tra cứu. Ngược lại, Strategy trong Spring có một giá âm thầm: mỗi lần gọi phải tra Map và đối tượng là singleton dùng chung, nên strategy tuyệt đối không giữ trạng thái theo request. Hỏi ngược lại người phỏng vấn một câu hay: "thang đo nào khiến anh/chị nói tập loại này đã đóng kín?" — team trả lời được câu đó thì thiết kế enum hay Strategy đều dễ bảo vệ.

### Lỗi hay gặp khi trả lời câu này

- Hô hào "luôn dùng Strategy để xóa if-else": với 2 nhánh cố định, Strategy thêm interface, factory và file mới mà không thêm giá trị.
- Quên cạm bẫy singleton: strategy lưu trạng thái vào field gây lỗi khi chạy đồng thời.
- Nhầm Map inject trực tiếp: trong Spring, inject {{Map<String, T>}} cho key là **tên bean**, không phải khóa nghiệp vụ tự định nghĩa — muốn khóa nghiệp vụ phải tự dựng Map từ List trong constructor như ví dụ trên.
`,
  follow: [
    'Enum có method có tiêm được dependency của Spring không? Vì sao lại gượng?',
    'Switch expression của Java hiện đại đã exhaustive (bao quát hết nhánh) thì còn cần enum có method nữa không?',
    'Strategy giữ trạng thái trong field thì hỏng thế nào khi có nhiều request cùng lúc? Kiểm chứng bằng cách nào?',
  ],
  tags: ['Strategy', 'enum', 'if-else', 'switch', 'design pattern'],
  refs: [
    { type: 'video', title: 'The Strategy Pattern Explained and Implemented in Java | Behavioral Design Patterns | Geekific', url: 'https://www.youtube.com/watch?v=Nrwj3gZiuJU', note: 'Geekific: cài đặt Strategy bằng Java, thay thế if-else bằng interface' },
    { type: 'doc', title: 'Enum Types (Oracle Java Tutorials)', url: 'https://docs.oracle.com/javase/tutorial/java/javaOO/enum.html' },
    { type: 'article', title: 'Strategy Pattern (Refactoring.Guru)', url: 'https://refactoring.guru/design-patterns/strategy' },
  ],
},
{
  id: 'patterns-005',
  topic: 'patterns',
  level: 'senior',
  q: 'Tại sao @Transactional gọi nội bộ (self-invocation) trong Spring không chạy? Giải thích cơ chế Proxy và cách khắc phục.',
  a: `**Tóm tắt:** {{@Transactional}} trong Spring không được thực thi bởi chính method của bạn, mà bởi một **proxy** (đối tượng đại diện đứng trước bean thật) do Spring tạo ra. Khi method A gọi method B bằng {{this.B()}} trong cùng class, lời gọi **đi tắt vào trong**, không qua mặt proxy, nên mọi annotation kiểu AOP (lập trình hướng khía cạnh) trên B — {{@Transactional}}, {{@Cacheable}}, {{@Async}} — đều bị bỏ qua âm thầm. Ba cách sửa theo thứ tự ưu tiên: tách B sang bean riêng để lời gọi bắt buộc qua proxy; tự tiêm chính proxy của bean mình vào để gọi qua đó; hoặc dùng {{TransactionTemplate}} để mở transaction bằng code tường minh.

### Giải thích thuật ngữ lần đầu

- **Transaction (giao dịch DB):** nhóm nhiều thao tác ghi dữ liệu thành một đơn vị "tất cả cùng thành công hoặc không gì thay đổi". Ví dụ chuyển tiền: trừ tiền người gửi và cộng tiền người nhận phải cùng xảy ra; nếu bước thứ hai lỗi, bước thứ nhất phải bị hủy (rollback) để tiền không biến mất. Khi mọi bước xong, transaction được **commit** (ghi thật xuống DB).
- **Bean:** object do Spring khởi tạo và quản lý. Khi bạn gọi một bean từ bên ngoài (qua tham chiếu do Spring tiêm), Spring có thể trả cho bạn không phải bean thật mà là một proxy bọc quanh nó.
- **Proxy (đại diện):** object đứng trước object thật, nhận lời gọi thay mặt nó. Ví dụ đời thường: lễ tân khách sạn nhận yêu cầu của khách rồi mới chuyển vào trong — khách không bao giờ nói chuyện trực tiếp với bếp. Proxy dùng cùng interface (hợp đồng method) như bean thật nên người gọi không nhận ra sự khác biệt, nhưng nó chèn thêm hành vi ở giữa: mở transaction trước khi gọi thật, commit hoặc rollback sau khi có kết quả.
- **AOP (Aspect-Oriented Programming, lập trình hướng khía cạnh):** cách tách các mối quan tâm xuyên suốt (transaction, cache, log, bảo mật) thành code riêng chạy quanh method nghiệp vụ, thay vì rải code đó vào từng method.
- **Decorator và Proxy khác nhau ở chỗ nào:** cả hai đều là object bọc ngoài một object khác. **Decorator** (trang trí) bọc để **thêm chức năng mới** mà người gọi thường biết mình đang dùng bản đã bọc — ví dụ bọc một luồng đọc thêm bộ đệm. **Proxy** bọc để **đóng vai thay thế trong suốt**: người gọi tưởng đang gọi thẳng object thật, nhưng proxy chèn hành vi như mở transaction ở giữa. Spring AOP dùng proxy.

### Cơ chế vì sao self-invocation làm mất transaction

~~~seq
title: Qua proxy có transaction, gọi nội bộ thì không
actors: Caller | Proxy | Service | DB
Caller -> Proxy: đặt hàng
Proxy -> Service: mở transaction rồi gọi thật
Service -> DB: ghi đơn trong transaction
DB --> Service: OK
Proxy --> Caller: commit rồi trả kết quả
Caller -> Service: gọi this tạo đơn nội bộ
Service -> DB: ghi mà không có transaction riêng
note Service..DB: annotation bị bỏ qua khi gọi nội bộ
~~~

Khi đặt {{@Transactional}} lên method, Spring lúc khởi động sẽ tạo proxy bọc bean. Mọi lời gọi **từ bên ngoài** đi vào proxy trước: proxy mở transaction, gọi method thật, xong thì commit nếu thành công hoặc rollback nếu có exception chưa được xử lý (mặc định là RuntimeException). Nhưng dòng {{this.createOrder()}} trong cùng class là lời gọi trực tiếp trong bytecode đã biên dịch: JVM nhảy thẳng vào method thật, proxy đứng ngoài không hề hay biết. Spring không có cơ chế nào chặn được lời gọi {{this....}} này, trừ khi dùng cách vẽ bytecode đặc biệt (AspectJ weaving — chèn code bằng cách sửa bytecode lúc biên dịch/chạy, phức tạp hơn và ít dùng trong Spring Boot mặc định).

~~~java
// TRƯỚC: createOrder có REQUIRES_NEW (transaction mới độc lập) nhưng không có tác dụng
@Service
public class OrderService {
    @Transactional
    public void placeOrder(OrderRequest request) {
        Order order = this.createOrder(request);   // gọi nội bộ: KHÔNG qua proxy
        paymentService.charge(order.getPayment()); // lỗi ở đây sẽ rollback cả createOrder
        orderRepository.save(order);
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public Order createOrder(OrderRequest request) {
        // Ý đồ gốc: tạo đơn trong transaction riêng, lỗi chỉ hủy phần tạo đơn.
        // Thực tế: REQUIRES_NEW bị bỏ qua hoàn toàn, chạy cùng transaction với placeOrder.
        return orderRepository.save(new Order(request));
    }
}
~~~

Giải thích thêm **propagation (cách lan truyền transaction)**: {{REQUIRES_NEW}} nghĩa là "tạm dừng transaction đang có, mở một transaction mới độc lập; transaction mới commit hay rollback không phụ thuộc transaction ngoài". Đây là thứ bị mất đầu tiên khi self-invocation xảy ra, nên triệu chứng điển hình là: tưởng đã tách riêng mà dữ liệu vẫn rollback cùng nhau, hoặc ngược lại ghi dở dang không được hủy như kỳ vọng.

### Ba cách khắc phục

**Cách 1 — Tách method sang bean riêng (khuyên dùng nhất):** lời gọi từ {{OrderService}} sang {{OrderCreationService}} bắt buộc đi qua proxy của bean kia nên annotation có hiệu lực. Bonus: tách bean thường đồng nghĩa tách trách nhiệm rõ ràng hơn (đúng tinh thần mỗi class một việc) và test dễ hơn.

~~~java
@Service
@RequiredArgsConstructor
public class OrderCreationService {
    private final OrderRepository orderRepository;

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public Order createOrder(OrderRequest request) {
        return orderRepository.save(new Order(request)); // giờ annotation thật sự có hiệu lực
    }
}

@Service
@RequiredArgsConstructor
public class OrderService {
    private final OrderCreationService orderCreationService; // bean riêng: qua proxy
    private final PaymentService paymentService;

    @Transactional
    public void placeOrder(OrderRequest request) {
        Order order = orderCreationService.createOrder(request);
        paymentService.charge(order.getPayment());
        orderRepository.save(order);
    }
}
~~~

**Cách 2 — Tự tiêm proxy của chính mình:** inject chính bean hiện tại vào một field rồi gọi qua field đó thay vì {{this}}. Nhanh để vá một chỗ cũ, nhưng tạo cảm giác tự tham chiếu vòng và dễ bị người đọc hiểu nhầm là code xấu.

~~~java
@Service
public class OrderService {
    private final ObjectProvider<OrderService> selfProvider; // nhà cung cấp proxy của chính bean này
    public OrderService(ObjectProvider<OrderService> selfProvider) {
        this.selfProvider = selfProvider;
    }
    @Transactional
    public void placeOrder(OrderRequest request) {
        Order order = selfProvider.getObject().createOrder(request); // đi qua proxy
        // ... phần còn lại như trước
    }
}
~~~

**Cách 3 — TransactionTemplate (điều khiển bằng code tường minh):** không dựa vào proxy nữa, tự mở transaction bằng một khối lệnh. Rõ ràng nhất về mặt kiểm soát, hợp với các đoạn cần transaction con ở giữa một method đã có sẵn transaction ngoài.

~~~java
@Transactional
public void placeOrder(OrderRequest request) {
    Order order = txTemplate.execute(status -> {   // mở transaction riêng ngay tại đây
        Order o = new Order(request);
        inventoryService.reserve(o.getItems());
        return orderRepository.save(o);
    });
    paymentService.charge(order.getPayment());
    orderRepository.save(order);
}
~~~

### Các trường hợp khác @Transactional bị bỏ qua âm thầm

| Trường hợp | Nguyên nhân | Cách tránh |
|---|---|---|
| Method {{private}} | Proxy không ghi đè (override) được method private | Để method ở mức public, protected hoặc package-private |
| Method {{final}} | Proxy kiểu class (CGLIB) không ghi đè được method final | Bỏ {{final}} khỏi method cần annotation |
| Class {{final}} | Không tạo được subclass cho proxy kiểu class, ứng dụng thường lỗi ngay lúc khởi động | Bỏ {{final}} khỏi class, hoặc đổi sang cấu hình proxy theo interface |
| Annotation đặt trên interface nhưng bean chạy bằng proxy kiểu class | Proxy gọi method trên class thật, có thể không đọc được annotation ở interface | Đặt {{@Transactional}} trên class hiện thực |
| Exception bị catch hết bên trong method | Proxy thấy method trả về bình thường nên commit, dù nghiệp vụ đã lỗi | Chỉ catch khi đã xử lý trọn vẹn; nếu muốn rollback thì để exception lan ra hoặc đánh dấu {{status.setRollbackOnly()}} |

Cách tự kiểm chứng nhanh khi nghi ngờ: in ra tên class của bean được tiêm vào — Spring Boot mặc định tạo proxy kiểu class nên tên thường chứa hậu tố dạng CGLIB (ví dụ {{OrderService$$SpringCGLIB$$0}}). Nếu tên class là class gốc thuần túy chứ không có hậu tố đó, nhiều khả năng proxy chưa được tạo (thường do bean không nằm trong Spring quản lý, ví dụ tự {{new}} bằng tay).

### Ví dụ đời thực

Một hệ thống đặt vé có method đặt nhiều ghế, mỗi ghế được gọi qua {{this.bookOne(seat)}} với ý đồ mỗi ghế một transaction riêng ({{REQUIRES_NEW}}) để một ghế lỗi không kéo sập cả đơn đã đặt các ghế trước. Triệu chứng: khi một ghế đã hết, toàn bộ các ghế trước bị rollback theo dù đã ghi, khách mất vé hàng loạt; hoặc ngược lại, có đơn ghi dở dang không hủy được. Điều tra bằng cách in tên class bean và thêm log mở/đóng transaction: phát hiện lời gọi nội bộ bỏ qua proxy hoàn toàn. Xử lý: tách phần đặt một ghế sang bean riêng, thêm integration test (test tích hợp chạy thật qua Spring và DB) ép ném lỗi ở ghế thứ hai và khẳng định các ghế trước vẫn còn. Kết quả: mỗi ghế độc lập thật sự, và test này nằm lại trong CI để không ai tái phạm.

### Trả lời mẫu khi phỏng vấn

"@Transactional chạy nhờ proxy mà Spring bọc quanh bean: lời gọi từ ngoài vào mở transaction trước, commit hoặc rollback sau. Vì proxy nằm bên ngoài object thật, gọi this.method() trong cùng class là đi tắt vào trong, không qua proxy, nên annotation trên method được gọi bị bỏ qua hoàn toàn — kể cả REQUIRES_NEW, readOnly hay cache. Tôi sửa theo thứ tự: tách method đó sang bean riêng là sạch nhất; nếu vướng code cũ thì tự tiêm proxy bằng ObjectProvider; hoặc dùng TransactionTemplate để mở transaction tường minh. Tôi cũng kiểm tra thêm các trường hợp im lặng khác: method private hay final, và exception bị catch nuốt mất nên proxy tưởng thành công mà commit. Luôn viết một integration test ép lỗi thật để khẳng định transaction rollback đúng, thay vì chỉ tin vào annotation."

> Senior tip: Đặt {{@Transactional}} ở tầng service (điểm điều phối một use case — một kịch bản nghiệp vụ hoàn chỉnh), không đặt ở controller hay repository lẻ tẻ. Và nhớ quy tắc mặc định: chỉ RuntimeException mới gây rollback; exception có kiểm tra (checked) như IOException nếu không khai báo {{rollbackFor}} sẽ **không** rollback — đây là bẫy thứ hai hay bị hỏi kèm sau câu self-invocation.

### Lỗi hay gặp khi trả lời câu này

- Chỉ nói "vì gọi this nên không qua proxy" mà không nói proxy mở transaction trước và commit/rollback sau — thiếu nửa cơ chế.
- Đề xuất dùng {{@Autowired}} tự tiêm chính mình bằng field (tạo vòng lặp khởi tạo) thay vì tách bean hoặc {{ObjectProvider}} lười.
- Quên integration test chứng minh rollback thật: test mock (giả lập) không bao giờ bắt được lỗi self-invocation vì mock bỏ qua cả proxy lẫn DB.
`,
  follow: [
    'Exception kiểu checked (ví dụ IOException) ném ra từ method @Transactional có rollback không? Muốn rollback thì làm sao?',
    '@Async và @Cacheable có bị cùng bệnh self-invocation không? Vì sao?',
    'Làm sao bạn viết test chứng minh được một method thật sự chạy trong transaction, không chỉ tin annotation?',
  ],
  tags: ['Spring AOP', 'Proxy', 'Transactional', 'self-invocation', 'Decorator'],
  refs: [
    { type: 'video', title: 'Spring & Spring Data JPA: Managing Transactions', url: 'https://www.youtube.com/watch?v=SUQxXg229Xg', note: 'Thorben Janssen: @Transactional, propagation và các bẫy thường gặp' },
    { type: 'doc', title: 'Spring Framework Reference: Declarative Transaction Management', url: 'https://docs.spring.io/spring-framework/reference/data-access/transaction/declarative.html' },
    { type: 'doc', title: 'Spring — Transaction Propagation', url: 'https://docs.spring.io/spring-framework/reference/data-access/transaction/declarative/tx-propagation.html' },
  ],
},
{
  id: 'patterns-006',
  topic: 'patterns',
  level: 'lead',
  q: 'Khi nào design pattern thành over-engineering? Cách bạn ngăn team lạm dụng abstraction.',
  a: `**Tóm tắt:** Design pattern trở thành **over-engineering** (kỹ thuật quá mức cần thiết) khi nó giải quyết một vấn đề **chưa tồn tại** hoặc tốn chi phí đọc hiểu, onboarding (hướng dẫn người mới) và bảo trì lớn hơn giá trị nó mang lại. Dấu hiệu nhận diện: interface cho một hiện thực duy nhất không có kế hoạch thay đổi, Strategy cho một tập đóng kín như enum, chuỗi layer {{Service → Facade → Manager → Repository}} để làm CRUD đơn giản. Tôi ngăn team lạm dụng bằng bốn cơ chế: **YAGNI** cộng **Rule of Three** để trì hoãn abstraction tới khi có bằng chứng lặp lại; **ADR** ghi lý do trước khi thêm kiến trúc lớn; câu hỏi bắt buộc trong code review về bài toán cụ thể được giải quyết; và theo dõi số đo như số file cho một tính năng và độ phức tạp nhận thức.

### Giải thích thuật ngữ lần đầu

- **Abstraction (trừu tượng hóa):** lớp vỏ che đi chi tiết bên dưới bằng một hợp đồng đơn giản. Ví dụ đời thường: nút điều khiển điều hòa — bạn chỉ cần chọn nhiệt độ, không cần biết máy nén khí bên trong hoạt động thế nào. Abstraction tốt là vỏ mỏng che được nhiều phức tạp thật; abstraction xấu là thêm một lớp vỏ bọc quanh một thứ vốn đã đơn giản.
- **Over-engineering:** làm phức tạp hơn mức cần thiết cho bài toán hiện tại, thường vì "phòng khi mai này thay đổi". Phí phải trả không phải là lúc viết code, mà là mỗi lần một người mới phải lần theo chuỗi lớp đó để sửa một lỗi nhỏ.
- **YAGNI (You Aren't Gonna Need It — bạn sẽ không cần đâu):** nguyên tắc không xây sẵn cho tương lai chưa chắc tới. Nếu thay đổi thực sự xảy ra, chi phí thêm abstraction lúc đó thường nhỏ hơn nhiều năm chi phí duy trì nó trong khi chưa dùng.
- **Rule of Three (quy tắc ba lần):** lần đầu viết thẳng, lần hai chấp nhận trùng lặp nhỏ, tới lần thứ ba — khi đã thấy mẫu lặp thật ba lần — mới tách abstraction. Ba lần lặp cho ta dữ liệu: phần giống nhau thật sự để gộp nằm ở đâu.
- **ADR (Architecture Decision Record — biên bản quyết định kiến trúc):** một file ngắn ghi lại bối cảnh, quyết định đã chọn, hệ quả được và mất, và các phương án đã cân nhắc nhưng loại bỏ. Như biên bản cuộc họp: sau hai năm, người mới đọc vào biết ngay vì sao kiến trúc như vậy, thay vì phỏng đoán.
- **Cognitive complexity (độ phức tạp nhận thức):** thước đo tự động cho biết người đọc phải dùng bao nhiêu "trí nhớ làm việc" để hiểu một đoạn code: mỗi mức lồng nhau (nested) và mỗi nhánh rẽ đều cộng điểm. Số càng cao, code càng khó đọc dù số dòng không nhiều.
- **Onboarding:** quá trình người mới vào team làm quen codebase tới mức tự sửa được một tính năng nhỏ. Onboarding chậm là thước đo rất thật của độ phức tạp tổng thể.

### Dấu hiệu nhận diện và ví dụ tối thiểu

| Dấu hiệu | Ví dụ | Vì sao hại |
|---|---|---|
| Interface cho một hiện thực duy nhất | {{PaymentGateway}} chỉ có một class VNPAY và không có kế hoạch thêm cổng | Người đọc phải nhảy qua một lớp để tới code thật; test thêm một lớp mock; không có tự do thay thế nào |
| Pattern sai ngữ cảnh | Strategy cho trạng thái đơn hàng gồm 5 giá trị đóng kín, logic chỉ trả về tên hiển thị | Enum có method làm được việc này trong một file; Strategy nhân lên thành 5 class cộng factory |
| Layer xếp chồng rỗng | Controller → Service → Facade → Manager → Repository → DAO cho một CRUD | Mỗi tầng là một điểm dừng để debug; lỗi hay nằm ở tầng "chỉ chuyển tiếp" không ai chịu trách nhiệm |
| Base class khổng lồ | {{BaseCrudService}} generic vài trăm dòng với 15 method, 80% không nơi nào dùng tới | Kéo theo một anti-pattern tên là **god class** thu nhỏ: sửa method dùng chung làm vỡ nhiều service con |
| Factory chỉ để gọi new | {{UserFactory}} trong thân chỉ có một dòng trả về đối tượng mới | Constructor làm được việc đó; factory thêm file, thêm lớp cần mock trong test, giá trị bằng 0 |
| Event cho lời gọi đồng bộ | Gọi trực tiếp xong thì publish một event nội bộ để một listener cùng tiến trình xử lý tiếp | Luồng thẳng bị bẻ thành khó truy vết: stack trace đứt đoạn, thứ tự xử lý ngầm, khó test |

~~~java
// Ví dụ nhỏ nhất của over-engineering: factory không thêm bất kỳ logic nào
public class UserFactory {
    public User create(String name, String email) {
        return new User(name, email);   // chỉ một dòng new — gọi thẳng constructor là đủ
    }
}
// Sau: bỏ factory, nơi cần thì viết new User(name, email).
// Nếu sau này việc tạo User thật sự phức tạp (nhiều bước, kiểm tra chéo), lúc đó mới thêm factory
~~~

### Cây quyết định: có nên thêm abstraction?

~~~flow
title: Kiểm tra trước khi thêm abstraction
dir: TB
start[Muốn thêm abstraction mới]
q1[Lặp 3 lần hoặc yêu cầu thật?]
q2[Giảm phức tạp thật?]
q3[Team đọc hiểu, duy trì được?]
no[Chưa làm: viết thẳng, ghi chú]
yes[Làm kèm ADR và test]
start -> q1
q1 -> no: Chưa
q1 -> q2: Có
q2 -> no: Chỉ dời phức tạp
q2 -> q3: Giảm thật
q3 -> no: Chưa sẵn sàng
q3 -> yes: Đạt cả ba
~~~

Ba câu hỏi này phải trả lời được bằng bằng chứng, không phải cảm giác: "lặp 3 lần" là chỉ ra được ba chỗ đang trùng; "giảm phức tạp thật" là số file phải sửa cho thay đổi điển hình giảm xuống; "team duy trì được" là có ít nhất hai người trong team đọc và giải thích được luồng mới mà không cần tác giả ở đó.

### Bốn cơ chế ngăn lạm dụng trong team

- **Quy định trình tự:** YAGNI cộng Rule of Three là mặc định trong review. Ai đề xuất abstraction phải chỉ ra các lần lặp thật hoặc yêu cầu nghiệp vụ đã ký, không được viện dẫn lý do "kiến trúc chuẩn quốc tế".
- **ADR bắt buộc cho quyết định lớn:** thêm một layer, một interface dùng xuyên module, hay một pattern mới cho cả hệ thống đều phải có ADR một trang gồm: bối cảnh, quyết định, hệ quả hai chiều, phương án đã loại bỏ và điều kiện xem xét lại (ví dụ "xem lại sau khi có cổng thứ ba thật").
- **Câu hỏi bắt buộc trong PR (pull request):** (1) Bài toán cụ thể nào được giải quyết — "vô sẽ cấm dùng pattern này" không phải câu trả lời; (2) Nếu bỏ abstraction này, test nào đỏ hoặc file nào phải sửa thêm? Không có câu trả lời là YAGNI; (3) Người mới cần bao lâu để hiểu luồng này?
- **Số đo thay cảm tính:** theo dõi số file cho một tính năng CRUD điển hình, cognitive complexity mỗi method/class, tỉ lệ interface trên số hiện thực, và thời gian onboarding. Khi các số này vượt ngưỡng team tự đặt (ví dụ trên 8 file cho một CRUD đơn giản, hoặc complexity trên 15 mỗi method), PR refactor gộp lớp được ưu tiên như một task thật chứ không phải việc đẹp code.

### Ví dụ đời thực

Một team fintech xây dựng {{BaseEntityService}} generic khoảng 300 dòng gồm CRUD, tìm kiếm, xuất file và ghi vết kiểm toán cho mọi nghiệp vụ. Triệu chứng: người mới mất khoảng 2 tuần mới dám sửa một tính năng nhỏ vì phải hiểu base class; khoảng 60% method không bao giờ được dùng; một lỗi trong hàm tìm kiếm dùng chung làm ảnh hưởng 12 service con cùng lúc. Điều tra: base class ép mọi service con kế thừa cả những method chúng không cần — vi phạm nguyên tắc tách interface nhỏ theo nhu cầu. Xử lý: xóa base class; tách thành các interface nhỏ theo khả năng thật sự từng service cần (tạo mới, tìm kiếm, ghi vết); phần logic dùng chung đưa vào các helper độc lập theo hướng composition (ghép thành phần) thay vì kế thừa. Kết quả đo được: số file cho một tính năng từ 12 xuống 5, thời gian onboarding từ 2 tuần xuống 3 ngày, không còn lỗi tìm kiếm lan truyền theo kiểu một chỗ hỏng, mười hai chỗ cùng hỏng.

### Trả lời mẫu khi phỏng vấn

"Over-engineering là khi pattern giải quyết bài toán chưa tồn tại, hoặc chi phí hiểu và duy trì lớn hơn giá trị nó trả. Ba dấu hiệu tôi hay thấy nhất: interface cho một hiện thực duy nhất, Strategy cho một enum đóng kín, và xếp chồng nhiều layer cho một CRUD đơn giản. Tôi ngăn bằng bốn cơ chế. Một, kỷ luật YAGNI và Rule of Three: lặp ba lần hoặc có yêu cầu thật mới abstraction. Hai, ADR bắt buộc một trang cho quyết định kiến trúc lớn, có cả điều kiện xem xét lại. Ba, code review hỏi đúng ba câu: bài toán cụ thể là gì, bỏ abstraction này thì test nào đỏ, người mới mất bao lâu để hiểu luồng. Bốn, số đo: file cho mỗi tính năng, độ phức tạp nhận thức, tỉ lệ interface trên hiện thực. Tôi từng phải xóa một BaseCrudService 300 dòng vì onboarding hai tuần và một lỗi làm vỡ 12 service; tách thành interface nhỏ cộng helper composition thì file cho một tính năng giảm từ 12 xuống 5."

> Senior tip: Hãy coi mỗi abstraction như một khoản nợ có lãi: nó phải "trả lãi" bằng việc giảm số file phải sửa cho những thay đổi thật trong tương lai gần, và lãi suất là thời gian mỗi người đọc phải bỏ ra để hiểu lớp vỏ đó. Khi review một PR thêm factory chỉ để gọi new, tôi hay viết một câu: "Hàm tạo trực tiếp làm được việc này; factory thêm một file và một lớp mock khi test, giá trị bằng không." Nếu tác giả tự rút lại được PR kiểu vậy trước khi gửi, đó là thay đổi văn hóa team quý nhất — nó tự diễn ra hàng tuần mà không cần lead ra mặt.

### Lỗi hay gặp khi trả lời câu này

- Đọc thuộc lòng "đừng over-engineer" mà không đưa được dấu hiệu đo được hay cơ chế ép team tuân thủ.
- Cực đoan ngược lại: phản đối mọi abstraction, kể cả chỗ đã lặp lại ba lần và đang gây bug trùng lặp — thiếu trừu tượng cũng gây hại tương đương.
- Đưa metrics làm KPI cứng (ví dụ ép complexity dưới một số cho mọi file) khiến team sửa số thay vì sửa thiết kế — số đo chỉ để báo động và mở cuộc thảo luận, không phải để chấm điểm cá nhân.
`,
  follow: [
    'Bạn xử lý thế nào khi một senior trong team kiên quyết muốn thêm abstraction "cho đúng chuẩn" dù chưa có yêu cầu thật?',
    'ADR dài bao nhiêu là đủ? Ai là người phê duyệt một ADR đổi kiến trúc?',
    'Đo onboarding bằng cách nào để biết team đang over-engineer hay chỉ thiếu tài liệu?',
  ],
  tags: ['over-engineering', 'YAGNI', 'Rule of Three', 'ADR', 'abstraction'],
  refs: [
    { type: 'video', title: 'A Philosophy of Software Design | John Ousterhout | Talks at Google', url: 'https://www.youtube.com/watch?v=bmSAYlu0NcY', note: 'Bài nói về lớp abstraction nông (shallow) làm tăng độ phức tạp thay vì giảm' },
    { type: 'article', title: 'Design Patterns Catalog (Refactoring.Guru)', url: 'https://refactoring.guru/design-patterns' },
    { type: 'article', title: 'TechnicalDebt (Martin Fowler)', url: 'https://martinfowler.com/bliki/TechnicalDebt.html' },
  ],
}
);
