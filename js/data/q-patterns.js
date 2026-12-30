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

"Khi review, tôi không tìm lỗi 'xấu' theo cảm tính. Tôi tìm 5 smell: Long Method thì tách bằng Extract Method; Duplicate Code thì gộp về một chỗ; Large Class thì tách theo trách nhiệm; Primitive Obsession thì đóng gói thành Value Object như Money hay Email; Feature Envy thì chuyển method sang class chứa dữ liệu. Tôi xếp ưu tiên bằng một câu hỏi: nếu ngày mai đổi yêu cầu, bao nhiêu chỗ phải sửa? Smell nào khiến test khó viết hoặc sửa phải động nhiều file thì xử lý trước, có test bảo vệ. Tôi cũng không bắt tác giả sửa hết mọi smell trong một PR, vì refactor lớn trộn với thay đổi tính năng sẽ khó review và dễ gây lỗi. Nên tách refactor ra PR riêng, chạy test xanh rồi mới merge. Nếu smell chỉ về thẩm mỹ, tên biến chưa hay, tôi ghi chú nhẹ để làm sau. Còn smell làm test viết không được, tôi xử lý ngay trong chính PR đó. Bỏ qua smell khiến code ngày càng khó đọc và lỗi mới dễ trôi qua."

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

"Tôi chọn theo mức độ thay đổi của tập loại. Hai ba nhánh, logic ngắn, ít đổi thì if-else hoặc switch — rẻ nhất và dễ đọc nhất. Tập loại đóng kín và biết trước, ví dụ trạng thái đơn hàng, thì enum có method: thêm một hằng số là trình biên dịch nhắc mọi switch còn thiếu, và không cần tạo bean nào. Strategy chỉ dùng khi có lý do cụ thể: loại được thêm lúc chạy từ cấu hình hoặc plugin, logic phức tạp cần tiêm DB hay client ngoài, hoặc thêm loại mới đang phải sửa nhiều chỗ. Ví dụ thông báo: MVP dùng if-else, khi cần tiêm SMS client tôi chuyển sang Strategy với Map dựng trong constructor. Tôi không bắt đầu bằng Strategy, vì đó là trả tiền trước cho một thay đổi chưa chắc xảy ra — over-engineering. Câu hỏi phân định là: tập loại này có thật sự đóng kín, và mai thêm loại mới có phải sửa code cũ không?"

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

"@Transactional chạy nhờ proxy mà Spring bọc quanh bean: lời gọi từ ngoài vào mở transaction trước, commit hoặc rollback sau. Vì proxy nằm bên ngoài object thật, gọi this.method() trong cùng class là đi tắt vào trong, không qua proxy, nên annotation trên method được gọi bị bỏ qua hoàn toàn — kể cả REQUIRES_NEW, readOnly hay cache. Tôi sửa theo thứ tự: tách method đó sang bean riêng là sạch nhất; nếu vướng code cũ thì tự tiêm proxy bằng ObjectProvider; hoặc dùng TransactionTemplate để mở transaction tường minh. Tôi cũng kiểm tra thêm các trường hợp im lặng khác: method private hay final, và exception bị catch nuốt mất nên proxy tưởng thành công mà commit. Luôn viết một integration test ép lỗi thật để khẳng định transaction rollback đúng, thay vì chỉ tin vào annotation. Lưu ý mặc định chỉ RuntimeException gây rollback; checked exception như IOException cần khai báo rollbackFor mới rollback — đây là bẫy hay bị hỏi kèm sau câu self-invocation."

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
},
{
  id: 'patterns-007',
  topic: 'patterns',
  level: 'mid',
  q: 'Composition over inheritance là gì? Khi nào nên dùng kế thừa, khi nào nên ghép thành phần? Cho ví dụ Java.',
  a: `**Tóm tắt:** **Composition (ghép thành phần)** nghĩa là một class **có-một** thành phần khác để dùng chung tính năng (một OrderService **có một** OrderRepository để lưu đơn), còn **inheritance (kế thừa)** nghĩa là class con **là-một** phiên bản của class cha và dùng chung mọi thứ của cha (một ElectricCar **là một** Car). Kinh nghiệm thực dụng: mặc định chọn composition, chỉ chọn kế thừa khi quan hệ "là-một" thật sự đúng, hợp đồng của cha ổn định, và class con thay thế được cha ở mọi nơi mà không vỡ (nguyên tắc Liskov). Vì kế thừa trói class con vào **chi tiết thực thi bên trong** của cha — cha đổi một chút, con vỡ âm thầm — còn composition chỉ phụ thuộc vào giao diện nhỏ của thành phần được ghép, thay thế được từng mảnh như thay một linh kiện.

### Giải thích thuật ngữ lần đầu

- **Inheritance / extends (kế thừa):** class con khai báo {{extends}} class cha thì tự động có mọi field và method của cha, và có thể ghi đè (override) một số method. Ví dụ đời thường: con chó kế thừa mọi đặc điểm của loài chó, bạn không cần mô tả lại từ đầu.
- **Composition (ghép thành phần):** class chứa một đối tượng khác làm field và ủy quyền (delegate) công việc cho nó. Ví dụ xe hơi **có** động cơ, **có** hộp số; thay động cơ thì thay cả cục, khung xe không phải đổi.
- **is-a vs has-a (là-một vs có-một):** câu hỏi kiểm tra nhanh trước khi viết {{extends}}. "ElectricCar là một Car" nghe đúng; "Penguin là một Bird biết bay" nghe sai; "OrderService là một MySqlRepository" nghe vô lý — cả hai câu sau đều là dấu hiệu đang lạm dụng kế thừa.
- **Fragile base class (class cha dễ vỡ):** vấn đề kinh điển của kế thừa: class con phụ thuộc không chỉ vào hợp đồng của cha mà cả cách cha thực thi bên trong (ví dụ cha gọi method nào của con theo thứ tự nào). Cha sửa thứ tự gọi nội bộ là con có thể vỡ dù hợp đồng không đổi một chữ.
- **Delegation (ủy quyền):** class ngoài nhận yêu cầu rồi chuyển cho thành phần bên trong xử lý và trả kết quả về. Người gọi chỉ thấy một cửa duy nhất.

### Ví dụ kinh điển: chim cánh cụt biết bay?

~~~java
// TRƯỚC: kế thừa ép mọi Bird đều phải biết bay
abstract class Bird {
    abstract void fly();          // hợp đồng bắt mọi loài chim phải bay
    void eat() { /* mọi con chim đều ăn */ }
}

class Penguin extends Bird {
    @Override void fly() {
        throw new UnsupportedOperationException("Chim cánh cụt không bay được");
    }
}
// Hại 1: người gọi cầm một Bird thì không biết nó có bay được không, phải kiểm tra
// instance-of mới an toàn. Hại 2: thêm loài chim mới phải suy nghĩ chuyện bay
// dù nghiệp vụ của bạn chỉ cần cho chim ăn và kêu.

// SAU: composition — khả năng bay là một thành phần ghép vào, có hay không tùy ý
interface FlyBehavior {
    void fly();
}

class FlyWithWings implements FlyBehavior {
    public void fly() { /* vỗ cánh bay */ }
}

class NoFly implements FlyBehavior {
    public void fly() { /* đứng yên, không bay */ }
}

class BirdV2 {
    private final FlyBehavior flyBehavior;   // has-a: chim CÓ MỘT cách bay
    BirdV2(FlyBehavior flyBehavior) { this.flyBehavior = flyBehavior; }
    void performFly() { flyBehavior.fly(); } // ủy quyền cho thành phần
    void eat() { /* dùng chung như trước */ }
}

BirdV2 sparrow = new BirdV2(new FlyWithWings());
BirdV2 penguin = new BirdV2(new NoFly());
// Muốn đổi cách bay lúc chạy: tạo BirdV2 với FlyBehavior khác, không sửa class nào
~~~

Điểm mấu chốt cần nói khi phỏng vấn: bản "sau" không có class cha nào bị sửa khi thêm cách bay mới — chỉ thêm một class implement {{FlyBehavior}}. Đây chính là tính mở rộng mà kế thừa không cho, vì thêm một loài chim trong bản "trước" vẫn phải chạm vào cây kế thừa.

### Composition trong code Spring hằng ngày

Trong Spring, composition xuất hiện khắp nơi dưới dạng **tiêm phụ thuộc (dependency injection)**: một {{@Service}} nhận qua constructor các interface nhỏ như repository, cổng thanh toán, bộ gửi mail. Service **có** các thành phần đó chứ không **là** chúng. Nhờ vậy bạn thay được từng mảnh: test tiêm bản giả lưu vào HashMap, production tiêm bản thật kết nối DB, mà thân service không đổi một dòng.

~~~flow
title: Inheritance hay composition
dir: TB
start[Muốn dùng lại code cũ]
isa{Thật sự là-một và thay thế được?}
cha{Cha ổn định, ít đổi?}
comp[Ghép thành phần, ủy quyền]
ext[Kế thừa, extends]
reuse[Chỉ cần một phần tính năng?]
comp2[Ghép đúng mảnh đó, tránh kéo cả cây]
start -> isa
isa -> ext: Đúng, chắc chắn
isa -> cha: Chưa rõ
cha -> ext: Ổn định
cha -> comp: Hay đổi
isa -> reuse: Không
reuse -> comp2: *
reuse -> comp: Cần một mảnh
~~~

Đọc cây quyết định này theo thứ tự: câu hỏi đầu tiên luôn là "là-một có đúng không", vì sai ngay từ câu này thì mọi lợi ích khác đều vô nghĩa. Câu thứ hai là tính ổn định của cha: cha còn đang bị sửa nhiều thì kế thừa là đặt nền nhà trên đất chưa khô.

### Khi nào kế thừa vẫn đáng giá

Kế thừa không xấu — nó xấu khi bị dùng sai loại quan hệ. Tôi vẫn dùng kế thừa khi thỏa cả ba điều kiện: (1) quan hệ là-một đúng về nghiệp vụ, ví dụ {{ElectricCar}} là một {{Car}} và mọi chỗ dùng Car đều dùng được ElectricCar; (2) hợp đồng của cha là một abstraction (giao diện trừu tượng) ổn định như một interface công khai của thư viện; (3) hành vi dùng chung là một **khung** cố định, chỉ khác vài bước nhỏ — trường hợp này là Template Method, xem patterns-008. Ví dụ ngược của JDK: {{java.util.Stack}} kế thừa {{Vector}} để một ngăn xếp dùng chung kho lưu của Vector, hậu quả là người dùng Stack thấy cả các method của Vector như chèn giữa mảng — hợp đồng bị lộ thừa và không thu hồi được. Đó là bài học composition nổi tiếng nhất trong chính JDK.

### Ví dụ đời thực

Một hệ thống quản lý kho có class {{WarehouseDocument}} khoảng 500 dòng với method tính phí lưu kho {{calculateFee()}} gọi method {{getWeight()}} có thể bị ghi đè. Ba subclass {{ImportFee}} {{ExportFee}} {{StorageFee}} đều kế thừa. Triệu chứng: sửa thứ tự cộng phí trong class cha làm sai phí của cả ba loại con, và một subclass vô tình ghi đè {{getWeight()}} trả về 0 khiến 40.000 phiếu trong một tháng bị tính phí 0 đồng. Điều tra: con phụ thuộc vào cách cha gọi method nội bộ, không phải chỉ hợp đồng. Xử lý: bỏ cây kế thừa, {{FeeCalculator}} thành phần gồm các thành phần tính phí độc lập mỗi loại, mỗi thành phần có interface riêng và test riêng. Kết quả: sửa một loại phí chỉ chạy test của loại đó, 6 tháng tiếp theo không còn sự cố phí lan truyền giữa các loại.

### Trả lời mẫu khi phỏng vấn

"Composition nghĩa là có-một thành phần để ủy quyền, ví dụ OrderService có một repository và một cổng thanh toán được tiêm qua constructor. Inheritance nghĩa là là-một, class con extends class cha và dùng chung toàn bộ của cha. Tôi mặc định chọn composition vì kế thừa trói con vào chi tiết bên trong của cha, gọi là fragile base class, cha đổi thứ tự gọi nội bộ là con vỡ. Ví dụ chim cánh cụt: ép mọi Bird phải bay bằng abstract fly() là sai, tôi ghép FlyBehavior vào Bird, chim bay ghép FlyWithWings, chim không bay ghép NoFly, thêm cách bay mới chỉ thêm một class. Tôi chỉ dùng kế thừa khi là-một đúng, cha ổn định và thay thế được ở mọi nơi. Trong Spring thì composition chính là tiêm dependency vào service. Ví dụ nổi tiếng trong JDK: java.util.Stack kế thừa Vector làm lộ thêm các method không cần thiết và không thu hồi được — đó là bài học composition."

> Senior tip: Khi phỏng vấn hay bị hỏi ngược "vậy interface có phải kế thừa không?" — trả lời cho chuẩn: implements một interface cũng là một dạng kế thừa hợp đồng, nhưng nó chỉ kế thừa **hợp đồng**, không kéo theo chi tiết thực thi như extends một class. Vì thế interface là an toàn hơn nhiều: bạn được đa hình (cùng lời gọi, hành vi khác nhau) mà không bị trói vào implementation của cha.

### Lỗi hay gặp khi trả lời câu này

- Nói "kế thừa luôn xấu, composition luôn tốt" một cách tuyệt đối — Template Method và các khung thư viện có chỗ dùng kế thừa chính đáng.
- Nhầm lẫn: tạo class cha rỗng chỉ để gom các class con lại cho giống nhau về hình thức. Đó là kế thừa hình thức, không phải quan hệ là-một.
- Quên nhắc fragile base class: chỉ nói điều hay của composition mà không nói được vì sao kế thừa vỡ âm thầm.
`,
  follow: [
    'java.util.Stack extends Vector là sai ở điểm nào? Vì sao JDK không sửa được nữa?',
    'Composition có làm code dài dòng hơn với nhiều class nhỏ không? Bạn kiểm soát bằng cách nào?',
    'Khi nào extends một abstract class của thư viện (ví dụ HttpServlet) vẫn là lựa chọn đúng?',
  ],
  tags: ['composition', 'inheritance', 'delegation', 'fragile base class', 'is-a has-a'],
  refs: [
    { type: 'article', title: 'Inheritance and Composition (Is-a vs Has-a) in Java (Baeldung)', url: 'https://www.baeldung.com/java-inheritance-composition' },
    { type: 'doc', title: 'Inheritance (The Java Tutorials, Oracle)', url: 'https://docs.oracle.com/javase/tutorial/java/concepts/inheritance.html' },
    { type: 'article', title: 'Composition, Aggregation, and Association in Java (Baeldung)', url: 'https://www.baeldung.com/java-composition-aggregation-association' },
  ],
},
{
  id: 'patterns-008',
  topic: 'patterns',
  level: 'senior',
  q: 'Template Method khác Strategy ở điểm nào? Khi nào chọn cái nào? Cho ví dụ, kể cả trong Spring/JDK.',
  a: `**Tóm tắt:** Cả hai đều gom các biến thể nhỏ dưới một khung chung, nhưng **người điều khiển luồng ngược nhau**. **Template Method:** khung (skeleton) cố định nằm ở method của class cha, cha quyết định thứ tự các bước và gọi các bước con mà subclass ghi đè — gọi là nguyên tắc Hollywood "đừng gọi chúng tôi, chúng tôi sẽ gọi bạn". **Strategy:** toàn bộ thuật toán là một đối tượng độc lập (một class cùng interface), client tự chọn thuật toán nào và có thể đổi giữa chừng lúc chạy. Chọn Template Method khi **thứ tự các bước bất biến** mà chỉ vài bước thay đổi theo từng loại; chọn Strategy khi **toàn bộ cách làm thay thế được** và cần chọn/đổi lúc chạy, ví dụ theo cấu hình DB hoặc nguyện vọng người dùng.

### Giải thích thuật ngữ lần đầu

- **Skeleton method (method khung):** một method không chứa logic thay đổi, chỉ chứa danh sách các bước gọi nối tiếp theo đúng thứ tự nghiệp vụ. Nó thường là {{final}} ở class cha để subclass không sửa được thứ tự.
- **Primitive operation (bước nguyên thủy):** một bước trong khung mà subclass phải tự hiện thực. Ví dụ khung "xuất báo cáo" có bước {{formatData()}} là nguyên thủy: mỗi subclass định nghĩa cách định dạng riêng.
- **Hook method (method móc):** bước tùy chọn trong khung, có hiện thực mặc định rỗng hoặc đơn giản, subclass chỉ ghi đè khi cần. Ví dụ khung làm {{validate()}} mặc định không làm gì, subclass cần kiểm tra thêm thì ghi đè.
- **Inversion of control (đảo ngược điều khiển):** thay vì bạn chủ động gọi thư viện theo ý mình, thư viện nắm quyền gọi lại vào code của bạn tại các điểm đã định sẵn. Callback (hàm gọi ngược) trong Java như {{Comparator}} là một dạng.
- **Context (ngữ cảnh dùng Strategy):** class nghiệp vụ giữ tham chiếu tới một strategy và ủy quyền toàn bộ thuật toán cho nó, bản thân context không biết chi tiết thuật toán.

### Template Method: khung cố định, vài bước ghi đè

~~~java
// Khung xuất báo cáo: thứ tự các bước KHÔNG BAO GIỜ đổi giữa các loại báo cáo
abstract class ReportExporter {
    // final để subclass không sửa được thứ tự; đây là điểm khác biệt cốt lõi
    public final void export(ReportData data) {
        validate(data);                       // hook: mặc định không kiểm tra thêm
        List<String> rows = fetchRows(data);  // primitive: mỗi loại lấy dữ liệu khác nhau
        String content = format(rows);        // primitive: mỗi loại định dạng khác nhau
        write(content);                       // primitive: ghi file, in, gửi mail...
        logDone(data.getId());                // hook: ghi vết mặc định
    }
    protected void validate(ReportData data) { /* hook mặc định rỗng */ }
    protected abstract List<String> fetchRows(ReportData data);
    protected abstract String format(List<String> rows);
    protected abstract void write(String content);
    private void logDone(String id) { /* ghi log tập trung, subclass không phải lo */ }
}

class CsvReportExporter extends ReportExporter {
    @Override protected List<String> fetchRows(ReportData d) { /* đọc bảng doanh thu */ }
    @Override protected String format(List<String> rows) { return String.join("\\n", rows); }
    @Override protected void write(String content) { Files.writeString(Path.of("report.csv"), content); }
}
// Thêm loại báo cáo mới = thêm một subclass, KHÔNG sửa được thứ tự các bước
~~~

Ví dụ có sẵn trong JDK và Spring: {{java.io.InputStream}} có method {{read(byte[] b, int off, int len)}} là khung đọc một khối — hiện thực mặc định của nó lặp gọi {{read()}} nguyên thủy (đọc một byte mỗi lần, subclass bắt buộc hiện thực theo nguồn dữ liệu của mình) cho tới khi đủ khối; Spring có {{AbstractApplicationContext.refresh()}} là method khung khởi động ứng dụng, các bước khởi tạo bean bị các subclass tùy biến. Điểm chung: thư viện nắm thứ tự, bạn chỉ lấp các bước còn trống.

### Strategy: đổi cả thuật toán, chọn lúc chạy

~~~java
// Strategy: mỗi thuật toán tính phí là một đối tượng độc lập, đổi lúc chạy được
interface ShippingFeeStrategy {
    Money calculate(double weightKg, int distanceKm);
}

class StandardShipping implements ShippingFeeStrategy {
    public Money calculate(double w, int d) { return Money.ofVnd(30_000 + (long) w * 5_000 + d * 1_000L); }
}

class ExpressShipping implements ShippingFeeStrategy {
    public Money calculate(double w, int d) { return Money.ofVnd(80_000 + (long) w * 12_000 + d * 3_000L); }
}

class CheckoutService {
    private ShippingFeeStrategy strategy;              // context giữ một strategy hiện tại
    void setStrategy(ShippingFeeStrategy s) { this.strategy = s; }  // đổi lúc chạy
    Money total(Order order, double weightKg) {
        return order.subtotal().plus(strategy.calculate(weightKg, order.distanceKm()));
    }
}
// Người dùng chọn gói thường/giao nhanh ở màn hình thanh toán là đổi strategy tại chỗ,
// không cần tạo loại CheckoutService mới hay sửa thứ tự tính tiền
~~~

Ví dụ có sẵn: {{java.util.Collections.sort(list, comparator)}} nhận một {{Comparator}} là strategy sắp xếp; Comparator thay đổi được lúc gọi mà không sửa thư viện. Trong Spring, {{JdbcTemplate}} nhận một callback xử lý kết quả là biến thể strategy theo từng thao tác.

### Bảng so sánh để trả lời cho gọn

| Tiêu chí | Template Method | Strategy |
|---|---|---|
| Ai quyết định thứ tự bước | Class cha (method khung, thường final) | Client/context chọn thuật toán, không có khung bước chung |
| Đơn vị thay đổi | Vài bước con trong một khung cố định | Toàn bộ thuật toán như một đối tượng |
| Đổi lúc chạy | Không: gắn với loại subclass từ lúc tạo đối tượng | Có: thay tham chiếu strategy giữa chừng |
| Quan hệ coupling | Kế thừa (subclass gắn chặt với cha) | Composition (context có một strategy) |
| Thêm biến thể | Thêm subclass, khung không đổi | Thêm class cùng interface, context không đổi |
| Rủi ro chính | Fragile base class (xem patterns-007): cha đổi thứ tự gọi bước là con vỡ | Nhiều class và Map/factory phải quản lý việc chọn đúng strategy |

### Cây quyết định chọn pattern nào

~~~flow
title: Chọn Template hay Strategy
dir: TB
start[Có nhiều biến thể]
order{Thứ tự bước có bất biến?}
runtime{Cần đổi thuật toán lúc chạy?}
tmpl[Template Method]
strat[Strategy]
mix[Khung Template, vài bước là Strategy]
start -> order
order -> tmpl: Có, chắc chắn
order -> runtime: Không
runtime -> strat: Có
runtime -> tmpl: Không, gắn theo loại
tmpl -> mix: Bước con cần đổi linh hoạt
~~~

Trường hợp lai hay gặp khi đi làm thật: khung tổng thể cố định (Template Method) nhưng một bước trong khung lại cần đổi theo cấu hình lúc chạy — bước đó được làm bằng Strategy. Ví dụ khung thanh toán luôn theo thứ tự kiểm tra, trừ tiền, ghi sổ; riêng cách gọi cổng thanh toán là strategy chọn theo ngân hàng người dùng chọn. Nói được trường hợp lai này trong phỏng vấn cho thấy bạn hiểu hai pattern dùng kèm nhau chứ không phải đối đầu.

### Ví dụ đời thực

Hệ thống đối soát giao dịch ngân hàng có 4 loại file đối soát từ 4 cổng thanh toán, tất cả đều phải theo thứ tự bắt buộc của ngân hàng trung gian: đọc file, kiểm tra tổng tiền, khớp từng giao dịch, ghi chênh lệch. Trước đây mỗi loại là một service viết lại toàn bộ 300 dòng theo thứ tự tự chọn, một lần nhầm thứ tự kiểm tra tổng gây bỏ qua lệch tiền. Xử lý: tách thành Template Method, khung {{reconcile()}} là final với 4 bước nguyên thủy, mỗi cổng một subclass. Đo được: thêm cổng thứ năm từ 3 ngày xuống nửa ngày, và không còn lỗi thứ tự vì trình biên dịch cấm subclass sửa khung.

### Trả lời mẫu khi phỏng vấn

"Khác biệt cốt lõi là ai nắm thứ tự. Template Method: class cha có một method khung final liệt kê các bước theo thứ tự cố định, subclass chỉ ghi đè vài bước nguyên thủy và hook tùy chọn — thư viện gọi lại vào code của tôi, như AbstractApplicationContext.refresh() trong Spring. Strategy: cả thuật toán là một đối tượng độc lập cùng interface, context giữ tham chiếu và đổi được lúc chạy, như Comparator trong Collections.sort. Tôi chọn Template khi thứ tự bất biến và chỉ vài bước khác nhau theo loại, như xuất báo cáo CSV hay Excel. Tôi chọn Strategy khi cần chọn thuật toán theo cấu hình hoặc lựa chọn người dùng lúc chạy, như phí giao hàng thường và giao nhanh. Khi cả hai cùng cần, tôi dùng khung Template và nhúng một Strategy ở bước linh hoạt nhất. Đặt method khung thành final là chi tiết nhỏ nhưng quan trọng: nó biến thứ tự bước thành hợp đồng trình biên dịch kiểm tra, subclass không thể phá vỡ thứ tự."

> Senior tip: Câu hỏi bẫy phỏng vấn viên hay dùng là "Strategy có phải thay thế Template Method bằng composition không?" Câu trả lời chuẩn: thay được về mặt kỹ thuật và thường nên thay khi đổi lúc chạy là nhu cầu thật, nhưng Template Method vẫn thắng khi thư viện ngoài phải đảm bảo thứ tự — bạn không bắt người dùng [client code của thư viện] phải nhớ thứ tự. Đặt {{final}} cho method khung là chi tiết nhỏ nhưng rất đáng nói, vì nó biến thứ tự bước thành hợp đồng được trình biên dịch kiểm tra.

### Lỗi hay gặp khi trả lời câu này

- Chỉ nêu định nghĩa sách giáo khoa mà không nói được ai nắm thứ tự và ví dụ thật trong JDK/Spring.
- Dùng Strategy cho bài toán khung cố định như xuất báo cáo, khiến caller phải tự nhớ gọi đủ các bước đúng thứ tự — dễ sót bước kiểm tra.
- Dùng Template Method cho thuật toán cần đổi theo lựa chọn người dùng lúc chạy, rồi phải tạo subclass cho mọi tổ hợp lựa chọn.
`,
  follow: [
    'Vì sao method khung của Template Method nên để final? Để non-final thì subclass phá vỡ gì?',
    'Collections.sort với Comparator là Strategy hay Template Method? Ai là context ở đây?',
    'JdbcTemplate trong Spring dùng callback thuộc loại nào, Template hay Strategy?',
  ],
  tags: ['Template Method', 'Strategy', 'pattern', 'composition', 'framework', 'Spring'],
  refs: [
    { type: 'article', title: 'Template Method Pattern (Refactoring.Guru)', url: 'https://refactoring.guru/design-patterns/template-method' },
    { type: 'article', title: 'Strategy Pattern (Refactoring.Guru)', url: 'https://refactoring.guru/design-patterns/strategy' },
    { type: 'doc', title: 'JdbcTemplate (Spring Framework Reference)', url: 'https://docs.spring.io/spring-framework/reference/data-access/jdbc/core.html' },
  ],
},
{
  id: 'patterns-009',
  topic: 'patterns',
  level: 'senior',
  q: 'Observer pattern vs message broker (ví dụ Spring ApplicationEvent vs Kafka): khác nhau thế nào về độ tin cậy, coupling và khả năng mở rộng? Khi nào dùng cái nào?',
  a: `**Tóm tắt:** Cả hai đều tách bên phát việc khỏi bên xử lý việc, nhưng khác nhau căn bản ở **nơi thông điệp sống**. **Observer / ApplicationEvent** là cơ chế trong cùng một tiến trình (process) và cùng một ứng dụng: bên phát gọi thẳng các listener (bên nghe) đã đăng ký trong bộ nhớ, độ tin cậy chỉ bằng tuổi thọ của tiến trình đó. **Message broker (trung gian thư)** như Kafka là một hệ thống riêng chạy độc lập: bên phát ghi thông điệp xuống một "nhật ký" bền vững trên đĩa rồi rời đi, bên nghe đọc lại khi sẵn sàng, kể cả sau khi hệ thống khởi động lại. Chọn ApplicationEvent khi mọi bên nghe đều ở cùng một service và mất việc thì chấp nhận được hoặc nằm trong cùng transaction DB; chọn Kafka khi cần tin cậy qua nhiều service, chạy lại được việc cũ, hoặc nhiều instance cùng xử lý song song.

### Giải thích thuật ngữ lần đầu cho người chưa dùng Kafka

- **Observer pattern (mẫu quan sát viên):** một đối tượng chủ đề (subject) giữ danh sách các observer đăng ký theo dõi nó; khi chủ đề thay đổi, nó gọi lần lượt từng observer. Ví dụ đời thường: nút chuông cửa — bấm một lần, mọi đèn trong nhà cùng sáng, không cần bấm riêng từng phòng.
- **Listener / subscriber (bên nghe):** đối tượng đăng ký nhận thông báo khi sự kiện xảy ra. Trong Spring gọi là {{@EventListener}}.
- **Message broker (trung gian thư):** phần mềm trung gian đứng giữa bên phát và bên nhận, giữ thư trong hộp thư trung tâm. Bên phát gửi thư vào hộp rồi đi làm việc khác; bên nhận đến lấy khi rảnh. Nếu bên nhận đang tắt máy, thư vẫn nằm đó chờ, không mất.
- **Kafka:** một message broker phân tán (chạy nhiều máy) mà ý tưởng lõi là một **log chỉ-ghi-thêm (append-only log)** — một cuốn sổ nhật ký chỉ viết thêm ở cuối, không bao giờ sửa dòng cũ. Người ta đọc lại từ vị trí đã đánh dấu của mình.
- **Topic, partition, offset (kênh, phân đoạn, vị trí):** *topic* là kênh đặt tên cho một loại thông điệp (ví dụ {{order-created}}). Mỗi topic bị cắt thành nhiều **partition** để đọc song song; trong một partition, mỗi thông điệp có một số thứ tự gọi là **offset** giống số trang trong cuốn sổ. Cùng một key (khóa, ví dụ mã đơn) luôn vào cùng một partition nên thứ tự theo key được giữ.
- **Consumer group (nhóm người đọc):** tập hợp các instance cùng đọc một topic, mỗi partition chỉ do một instance trong nhóm đọc tại một thời điểm. Nhờ vậy thêm instance là tăng được tốc độ xử lý song song, không bị trùng việc trong cùng nhóm.
- **Producer / consumer (bên phát / bên đọc):** producer ghi thông điệp vào topic; consumer đọc theo offset và tự đánh dấu "đã đọc tới đây". Nếu consumer sập và lên lại, nó đọc tiếp từ offset đã đánh dấu, không mất việc — đây là khác biệt sống còn với ApplicationEvent.

### Observer trong Spring: ApplicationEvent

~~~java
// Sự kiện là một record/POJO mô tả điều đã xảy ra, không phải lệnh phải làm
public record OrderCreatedEvent(long orderId, long customerId, Money total) {}

@Service
public class OrderService {
    private final ApplicationEventPublisher publisher;   // tiêm sẵn của Spring
    private final OrderRepository orders;

    @Transactional
    public Order createOrder(CreateOrderRequest req) {
        Order saved = orders.save(new Order(req));
        publisher.publishEvent(new OrderCreatedEvent(saved.getId(), saved.getCustomerId(), saved.getTotal()));
        return saved;
    }
}

// Listener ở cùng ứng dụng: mặc định chạy đồng bộ, cùng transaction, cùng tiến trình
@Component
public class AuditListener {
    @EventListener
    public void onOrderCreated(OrderCreatedEvent e) {
        auditLog.save(new AuditEntry("ORDER_CREATED", e.orderId())); // cùng DB transaction
    }
}
~~~

Ba tính chất phải nói rõ khi phỏng vấn: (1) **đồng bộ mặc định** — publishEvent gọi listener ngay trong cùng luồng gọi, listener ném lỗi thì transaction của đơn hàng cũng rollback theo, trừ khi listener có cơ chế bắt lỗi riêng; (2) **tin cậy bằng bộ nhớ** — tiến trình sập giữa chừng là sự kiện chưa xử lý xong biến mất, không có hàng đợi bền vững; (3) **trong một instance** — nếu ứng dụng chạy 3 bản copy (replica) trên 3 máy, sự kiện chỉ tới các listener của đúng máy đã phát, không lan sang 2 máy kia. Thêm {{@Async}} vào listener chỉ đổi sang luồng khác trong cùng tiến trình, vẫn mất khi tiến trình chết. Muốn listener chạy **sau khi transaction DB đã commit thành công**, Spring có {{@TransactionalEventListener(phase = AFTER_COMMIT)}} — rất hay dùng để gửi email hay gọi API ngoài sau khi đơn đã chắc chắn lưu, tránh gửi email cho một đơn lát nữa bị rollback.

### Message broker: cùng bài toán bằng Kafka

~~~seq
title: Kafka: phát ghi xuống log, đọc sau được
actors: Order | Kafka | EmailSvc | AuditSvc
Order -> Kafka: ghi order-created, key mã đơn
Kafka --> Order: đã ghi vào partition, trả offset
EmailSvc -> Kafka: đọc từ offset đã đánh dấu
EmailSvc --> Kafka: xử lý xong, xác nhận offset
AuditSvc -> Kafka: đọc độc lập từ offset riêng
note Kafka..AuditSvc: mỗi nhóm đọc lại được từ đầu
~~~

Luồng xử lý: OrderService đóng vai producer ghi sự kiện xuống topic; EmailSvc và AuditSvc là hai consumer group độc lập, mỗi nhóm tự giữ offset riêng nên nhóm này chưa đọc xong không cản nhóm kia. Nếu EmailSvc tắt 2 giờ để bảo trì, thông điệp vẫn nằm trong log với thời gian lưu cấu hình trước (ví dụ giữ 7 ngày), bật lại là đọc tiếp từ offset cũ. Nếu một thông điệp gây lỗi liên tục, consumer có thể dừng ở offset đó, sửa code, bật lại đọc tiếp — hoặc chuyển thông điệp lỗi sang một topic riêng gọi là dead letter topic (topic thư chết) để xem xét sau, thay vì chặn cả luồng.

~~~java
// Producer bằng Spring Kafka: gửi bất đồng bộ, kết quả ghi nhận qua callback
public class OrderEventProducer {
    private final KafkaTemplate<String, String> kafka;
    public void publish(OrderCreatedEvent e) {
        kafka.send("order-created", String.valueOf(e.orderId()), toJson(e))
             .whenComplete((res, ex) -> {
                 if (ex != null) log.error("Ghi Kafka thất bại cho đơn {}", e.orderId(), ex);
                 else log.info("Đã ghi offset {} cho đơn {}", res.getRecordMetadata().offset(), e.orderId());
             });
    }
}
~~~

Câu hỏi hay bị đào sâu: gửi Kafka **ngay trong transaction DB** có an toàn không? Câu trả lời chuẩn là không hẳn — nếu DB commit thất bại sau khi đã gửi Kafka, phía đọc sẽ thấy một đơn không tồn tại. Cách chuẩn là **transactional outbox**: trong cùng transaction DB, ghi đơn và ghi một dòng "sự kiện chờ phát" vào bảng outbox; một tiến trình nền đọc bảng này rồi mới phát Kafka và đánh dấu đã phát. DB và outbox cùng commit hoặc cùng rollback nên không bao giờ lệch. Đây là câu trả lời cho thấy bạn hiểu điểm yếu thật của hệ phân tán, không chỉ biết gọi {{kafkaTemplate.send}}.

### Bảng so sánh cốt lõi

| Tiêu chí | ApplicationEvent (Observer) | Kafka (message broker) |
|---|---|---|
| Nơi chạy | Cùng tiến trình, cùng ứng dụng | Hệ thống riêng, nhiều máy, độc lập với ứng dụng |
| Độ tin cậy | Mất khi tiến trình sập; không lưu lại | Lưu trên đĩa theo cấu hình (ngày/tuần), đọc lại được |
| Đồng bộ hay không | Đồng bộ mặc định, cùng transaction DB | Bất đồng bộ bản chất, producer ghi xong là đi |
| Coupling (độ gắn chặt) | Gắn chặt về triển khai: thêm instance là thiếu sự kiện | Gắn lỏng hoàn toàn: producer không biết consumer là ai, consumer thêm/bớt tự do |
| Mở rộng tải | Không tăng được bằng thêm instance cho riêng việc xử lý sự kiện | Thêm consumer trong cùng nhóm để đọc song song theo partition |
| Thứ tự | Thứ tự gọi listener trong cùng máy, không có đảm bảo xuyên instance | Đảm bảo thứ tự trong một partition theo key, không đảm bảo toàn cục |
| Chi phí vận hành | Gần như bằng 0, có sẵn trong Spring | Phải chạy, giám sát, cấp dung lượng đĩa cho broker |
| Kiểm thử | Dễ: gọi trực tiếp, assert listener được gọi trong test đơn vị | Nặng hơn: cần broker thật hoặc testcontainer để kiểm chứng |

### Khi nào chọn cái nào

Chọn ApplicationEvent khi cả ba điều kiện cùng đúng: mọi listener nằm trong cùng một service (ví dụ ghi audit log, xóa cache), việc mất theo tiến trình là chấp nhận được hoặc được bao phủ bởi transaction, và chưa cần chạy song song nhiều instance cho riêng luồng sự kiện. Đây là lựa chọn mặc định cho monolith (ứng dụng nguyên khối) vì biên độ lỗi nhỏ và debug dễ: stack trace chạy thẳng từ lúc phát sự kiện tới listener.

Chọn Kafka khi có ít nhất một trong các dấu hiệu: sự kiện phải đi sang service khác; phải sống sót qua lúc consumer tắt máy hoặc deploy; cần phát lại (replay) toàn bộ sự kiện cũ để dựng lại dữ liệu khi đổi logic; khối lượng việc lớn cần nhiều instance cùng gánh; hoặc nhiều đội độc lập cùng nhận một sự kiện mà không cần biết nhau. Cái giá phải trả là thêm một hệ thống phải vận hành và một mô hình bất đồng bộ khó debug hơn — chỉ đáng khi một trong các dấu hiệu trên là thật, không phải vì "kiến trúc hiện đại ai cũng dùng Kafka".

### Ví dụ đời thực

Một sàn thương mại điện tử có luồng đặt đơn dùng ApplicationEvent để gửi email xác nhận trong cùng service. Khi ứng dụng chuyển sang 3 instance để tải cao điểm, khoảng 2% email xác nhận bị mất vì sự kiện chỉ phát trong máy vừa xử lý đơn, máy đó restart đúng lúc xử lý dở. Xử lý: giữ ApplicationEvent cho việc ghi audit nội bộ (điểm mạnh của nó), chuyển email và đồng bộ kho sang Kafka với transactional outbox, email service thành consumer group riêng có dead letter topic. Kết quả đo được: tỉ lệ email thất lạc từ 2% xuống dưới 0,01%, và khi email service bảo trì 4 tiếng, thông điệp tự đọc bù hết sau khi bật lại mà đội vận hành không phải làm gì.

### Trả lời mẫu khi phỏng vấn

"Khác biệt cốt lõi là nơi thông điệp sống. ApplicationEvent trong Spring là Observer trong cùng tiến trình: publishEvent gọi listener đồng bộ ngay trong cùng transaction, tiến trình sập là mất việc, và chỉ các listener trong cùng instance mới nhận. Tôi dùng nó cho audit log, xóa cache nội bộ, hoặc gửi việc ra ngoài sau commit bằng TransactionalEventListener. Kafka là broker độc lập: producer ghi vào log bền vững của topic theo partition và offset, consumer group đọc lại từ offset đã đánh dấu, sống sót qua các lần tắt bật và mở rộng bằng thêm instance trong nhóm. Tôi chọn Kafka khi sự kiện phải qua service khác, cần phát lại, hoặc cần độ tin cậy qua thời gian. Khi phát Kafka từ trong transaction DB, tôi dùng transactional outbox để tránh gửi sự kiện của một đơn cuối cùng bị rollback. Không nên dùng Kafka cho mọi việc nhỏ trong monolith: chi phí vận hành của một hệ phân tán không đáng khi bài toán chỉ nằm trong một tiến trình."

> Senior tip: Câu hỏi "Kafka có thay thế được hết ApplicationEvent không?" — đáp án trung thực là không, và nói lý do này được điểm: trong một transaction DB với listener nội bộ, ApplicationEvent cho bạn tính nguyên tử (atomic — tất cả cùng thành công hoặc cùng hủy) miễn phí, thứ mà Kafka không cho. Dùng Kafka cho mọi việc nhỏ trong monolith là trả chi phí vận hành của một hệ phân tán để giải quyết bài toán một tiến trình. Ngược lại, dùng ApplicationEvent cho giao tiếp xuyên service là đánh đổi độ tin cậy lấy sự tiện tay — và sẽ lộ ra đúng vào ngày deploy.

### Lỗi hay gặp khi trả lời câu này

- Nói Kafka "nhanh hơn" ApplicationEvent: so sánh sai trục, khác biệt là độ tin cậy và phạm vi chứ không phải tốc độ gọi hàm.
- Quên tính chất chỉ-trong-một-instance của ApplicationEvent khi ứng dụng chạy nhiều replica.
- Gửi Kafka ngay trong transaction DB mà không nhắc outbox hoặc rủi ro sự kiện ma của đơn bị rollback.
- Không nêu chi phí vận hành của Kafka, nghe như khuyến nghị dùng Kafka cho mọi thứ.
`,
  follow: [
    '@TransactionalEventListener khác @EventListener ở điểm nào? phase AFTER_COMMIT dùng cho việc gì?',
    'Consumer group thêm instance thứ 10 mà tốc độ vẫn không tăng thì vì sao? Giới hạn bởi số nào?',
    'Transactional outbox là gì? Vì sao không thể có transaction chung giữa DB và Kafka?',
  ],
  tags: ['Observer', 'ApplicationEvent', 'Kafka', 'message broker', 'event driven', 'outbox'],
  refs: [
    { type: 'doc', title: 'ApplicationContext Events (Spring Framework Reference)', url: 'https://docs.spring.io/spring-framework/reference/core/beans/context-introduction.html' },
    { type: 'doc', title: 'Apache Kafka Documentation', url: 'https://kafka.apache.org/documentation/' },
    { type: 'article', title: 'Observer Pattern (Refactoring.Guru)', url: 'https://refactoring.guru/design-patterns/observer' },
  ],
},
{
  id: 'patterns-010',
  topic: 'patterns',
  level: 'mid',
  q: 'Builder khác constructor telescoping và Java record ở điểm nào? Khi nào chọn cái nào khi tạo đối tượng?',
  a: `**Tóm tắt:** Ba cách này trả lời ba tình huống khác nhau khi số tham số của một đối tượng phình ra. **Constructor telescoping** (nhiều constructor lồng nối tiếp nhau) vỡ đầu tiên: chỗ gọi truyền một dãy boolean và null không hiểu nghĩa, thêm tham số phải thêm constructor mới. **Java record** là lớp dữ liệu bất biến ngắn gọn cho các đối tượng chỉ mang dữ liệu (DTO/value object), nhưng constructor chính của nó vẫn phải truyền đủ mọi tham số một lần. **Builder** cho phép đặt từng tham số có tên trong một chuỗi dễ đọc {{.name(x).age(y).build()}}, tham số tùy chọn để mặc định và kiểm tra hợp lệ ngay trước khi tạo. Quy tắc của tôi: ít tham số bắt buộc thì dùng constructor hoặc record; nhiều tham số phần lớn tùy chọn và có kiểm tra chéo thì Builder; thuần dữ liệu bất biến trả qua API thì record, và có thể lồng Builder bên trong record khi cần cả hai.

### Giải thích thuật ngữ lần đầu

- **Telescoping constructor (constructor ống nhòm):** một class có nhiều constructor, mỗi cái có thêm một tham số và gọi {{this(...)}} tới constructor đủ tham số nhất. Hình ảnh "ống nhòm thu vào kéo ra" vì các constructor nối dài dần. Nó là dấu hiệu class có quá nhiều tham số tùy chọn.
- **Record (bản ghi):** cú pháp Java từ bản 16 chính thức, khai báo ngắn gọn các thành phần dữ liệu; trình biên dịch tự sinh constructor chuẩn, phương thức truy cập không cần chữ {{get}}, cùng với {{equals}} {{hashCode}} {{toString}}. Record là bất biến (immutable): các thành phần là {{final}}, không sửa sau khi tạo.
- **Compact constructor (constructor thu gọn):** phần kiểm tra hợp lệ viết gọn trong record, chạy trước khi gán giá trị cho các thành phần, không cần khai báo tham số tường minh.
- **DTO (data transfer object):** đối tượng chỉ dùng để chuyển dữ liệu giữa các lớp hoặc qua mạng (JSON), không mang logic nghiệp vụ. Đây là đất diễn của record.
- **Builder pattern (mẫu người thợ xây):** một đối tượng thợ xây nhận từng tham số theo các method đặt tên rõ nghĩa, cuối cùng gọi {{build()}} để lắp thành đối tượng thật. Ví dụ đời thường: đặt cấu hình nhà theo từng hạng mục có tên (số phòng, màu sơn) rồi mới ký nhận nhà, thay vì điền một tờ đơn 12 ô không nhớ ô nào là gì.
- **Fluent API (API trơn tru):** chuỗi method nối nhau đọc như câu tiếng Anh, ví dụ {{order.customer(c).paid(true).build()}}. Cái tên tự giải thích ngay tại chỗ gọi.

### Telescoping constructor: vỡ ở chỗ gọi, không vỡ ở chỗ khai báo

~~~java
// TRƯỚC: 10 tham số, trong đó 4 boolean và 2 null — người đọc chỗ gọi phải đoán nghĩa
public class Subscription {
    public Subscription(String customerId, String plan, int seats,
                        boolean autoRenew, boolean trial, boolean studentDiscount,
                        LocalDate startDate, String promoCode, String salesRepId, boolean vatIncluded) {
        // thân kiểm tra và gán...
    }
    public Subscription(String customerId, String plan, int seats, boolean autoRenew) {
        this(customerId, plan, seats, autoRenew, false, false, LocalDate.now(), null, null, true);
    }
    // ...còn nhiều constructor rút gọn tương tự
}

Subscription s = new Subscription("C001", "PRO", 10, true, false, false,
        LocalDate.now(), null, null, true);
// Đọc dòng trên: true/false thứ ba là gì? null ở đây được phép không? Không ai trả lời được mà không mở class
~~~

Hại thật của telescoping không nằm trong class mà nằm ở **mọi chỗ gọi**: compiler (trình biên dịch) không nhắc được vì mọi boolean đều cùng kiểu {{boolean}} — đổi chỗ hai cờ cho nhau là lỗi im lặng. Thêm một tham số tùy chọn thứ 13 đồng nghĩa thêm một constructor nữa, số constructor phình theo tổ hợp tham số.

### Record: ngắn gọn cho dữ liệu thuần, bất biến sẵn

~~~java
// Record sinh sẵn constructor chuẩn, accessor, equals/hashCode/toString
public record OrderSummary(long orderId, String customerId, Money total, String status) {
    // Compact constructor: kiểm tra hợp lệ tập trung, chạy trước khi gán thành phần
    public OrderSummary {
        if (total == null || total.isNegative()) {
            throw new IllegalArgumentException("Tổng tiền không hợp lệ");
        }
        if (status == null || status.isBlank()) {
            throw new IllegalArgumentException("Trạng thái không được trống");
        }
    }
    boolean isPaid() { return "PAID".equals(status); } // vẫn có thể thêm logic tính toán thuần
}

OrderSummary summary = new OrderSummary(42L, "C001", Money.ofVnd(297_000), "PAID");
// summary.orderId() thay vì viết getter; equals so sánh theo giá trị từng thành phần
~~~

Giới hạn của record phải nói thẳng: nó **không** giải quyết bài toán nhiều tham số tùy chọn, vì constructor chuẩn vẫn bắt truyền đủ từng thành phần một lần theo đúng thứ tự, và thứ tự đó dễ nhầm khi nhiều thành phần cùng kiểu (ví dụ 3 chuỗi liên tiếp). Record cũng không hợp với entity JPA cần vòng đời do Hibernate quản lý và sửa giá trị theo thời gian, vì bản chất của record là bất biến và không có setter.

### Builder: đặt tên cho từng tham số, mặc định cho phần tùy chọn

~~~java
// Builder viết tay tường minh (không cần Lombok) để thấy rõ cơ chế
public class SubscriptionV2 {
    private final String customerId;
    private final String plan;
    private final int seats;
    private final boolean autoRenew;    // tùy chọn, mặc định true
    private final String promoCode;     // tùy chọn, mặc định không có
    private final LocalDate startDate;  // tùy chọn, mặc định hôm nay

    private SubscriptionV2(Builder b) {
        // Kiểm tra chéo thực hiện tại build(): chỗ hợp nhất để từ chối cấu hình vô lý
        if (b.seats < 1) throw new IllegalArgumentException("Số ghế phải từ 1");
        this.customerId = b.customerId;
        this.plan = b.plan;
        this.seats = b.seats;
        this.autoRenew = b.autoRenew;
        this.promoCode = b.promoCode;
        this.startDate = b.startDate;
    }

    public static Builder builder(String customerId, String plan, int seats) {
        return new Builder(customerId, plan, seats);  // tham số bắt buộc đặt ở đây
    }

    public static class Builder {
        private final String customerId;
        private final String plan;
        private final int seats;
        private boolean autoRenew = true;
        private String promoCode;
        private LocalDate startDate = LocalDate.now();
        Builder(String customerId, String plan, int seats) {
            this.customerId = customerId; this.plan = plan; this.seats = seats;
        }
        public Builder autoRenew(boolean v) { this.autoRenew = v; return this; }
        public Builder promoCode(String v) { this.promoCode = v; return this; }
        public Builder startDate(LocalDate v) { this.startDate = v; return this; }
        public SubscriptionV2 build() { return new SubscriptionV2(this); }
    }
}

SubscriptionV2 s2 = SubscriptionV2.builder("C001", "PRO", 10)
        .autoRenew(false)
        .promoCode("TET2026")
        .build();
// Đọc chỗ gọi là hiểu ngay: không cần mở class, không có boolean vô danh, thêm tham số tùy chọn mới chỉ thêm một method
~~~

Điểm đáng nói khi phỏng vấn: tham số **bắt buộc** đưa vào {{builder(...)}} còn tham số **tùy chọn** đưa qua các method riêng có mặc định hợp lý. Nếu buộc mọi thứ qua method riêng thì quên đặt một tham số bắt buộc chỉ lộ ra lúc {{build()}}, còn đưa bắt buộc vào factory method của builder thì trình biên dịch nhắc ngay từ lúc viết chỗ gọi.

### Kết hợp record với Builder khi cần cả hai

Record và Builder không đối đầu: một pattern thực tế là record làm lớp dữ liệu bất biến cuối cùng, bên trong record lồng một Builder tự viết để tạo đối tượng theo từng bước có tên. API bên ngoài thấy một record sạch cho JSON và so sánh giá trị; chỗ tạo đối tượng trong code nghiệp vụ có Builder dễ đọc kèm kiểm tra chéo. Đây là lựa chọn tốt cho các đối tượng cấu hình phức tạp mà sau đó được truyền qua lại giữa các service như dữ liệu thuần.

~~~flow
title: Chọn constructor, record hay Builder
dir: TB
start[Số tham số nhiều hay ít]
few{Ít, toàn bắt buộc?}
pure{Chỉ mang dữ liệu, bất biến?}
opt{Nhiều tùy chọn hoặc kiểm tra chéo?}
ctor[Constructor thường]
rec[Record]
bld[Builder, hoặc record lồng Builder]
start -> few
few -> ctor: Ít
few -> pure: Không, còn nghiệp vụ
pure -> rec: Thuần dữ liệu
pure -> opt: Còn nghiệp vụ
opt -> bld: Có
opt -> ctor: Không
~~~

### Ví dụ đời thực

Một hệ thống bán gói thuê bao có class {{Subscription}} dùng telescoping với 11 tham số. Trong một năm, 3 sự cố đều do truyền nhầm thứ tự hai cờ boolean ở chỗ gọi: gói học sinh bị tính giá đầy đủ cho khoảng 8.000 tài khoản, số tiền chênh lệch phải hoàn lại. Xử lý: chuyển sang Builder với 3 tham số bắt buộc đưa vào {{builder()}} và phần tùy chọn có mặc định, đồng thời record hóa DTO trả về API. Kết quả: không còn sự cố tham số trong 12 tháng tiếp theo, và thời gian đọc một chỗ gọi tạo gói giảm từ phải mở 1 file class xuống đọc tại chỗ là hiểu.

### Trả lời mẫu khi phỏng vấn

"Tôi chọn theo số tham số và tính chất dữ liệu. Telescoping constructor là nhiều constructor nối nhau cho các tổ hợp tham số tùy chọn, hại lớn nhất ở chỗ gọi: dãy boolean và null không có tên, đổi chỗ hai cờ là lỗi im lặng. Record là lớp dữ liệu bất biến của Java, sinh sẵn constructor chuẩn, accessor, equals và hashCode, kiểm tra hợp lệ viết trong compact constructor — hợp cho DTO và value object mang dữ liệu thuần, nhưng vẫn phải truyền đủ tham số theo thứ tự một lần. Builder đặt tên từng tham số trong chuỗi method, phần tùy chọn có mặc định, kiểm tra chéo nằm ở build(), và tham số bắt buộc tôi đưa vào chính method builder() để trình biên dịch nhắc khi thiếu. Khi một đối tượng vừa cần bất biến như record vừa cần tạo dễ đọc, tôi lồng Builder bên trong record."

> Senior tip: Đừng hô "record thay thế Builder" hay ngược lại. Câu hỏi phân định đúng là: đối tượng này có **vòng đời thay đổi** không và **bao nhiêu phần tham số là tùy chọn**. Entity JPA không dùng record vì cần mutate và proxy; DTO trả JSON nên dùng record vì bất biến và ngắn; đối tượng cấu hình 12 tham số nên dùng Builder kể cả khi đích cuối là record. Nói được ranh giới này là trả lời ở tầm senior, nói thuộc lòng định nghĩa là tầm mid.

### Lỗi hay gặp khi trả lời câu này

- Khen record "ngắn hơn" mà không nêu giới hạn: vẫn phải truyền đủ tham số theo thứ tự, nhầm thứ tự các tham số cùng kiểu vẫn xảy ra.
- Dùng Builder cho đối tượng 2 tham số bắt buộc — thêm một class lồng và một method build mà không thêm giá trị.
- Quên nhắc validation (kiểm tra hợp lệ): record có compact constructor, Builder kiểm tra ở build(), telescoping kiểm tra rải rác khó kiểm soát.
`,
  follow: [
    'Record có dùng làm JPA entity được không? Vì sao?',
    'Builder tự viết dài dòng thì khi nào dùng Lombok @Builder và đánh đổi gì?',
    'Tham số bắt buộc nên đưa vào builder() hay để method riêng rồi kiểm tra ở build()?',
  ],
  tags: ['Builder', 'record', 'telescoping constructor', 'immutable', 'DTO', 'Java 17'],
  refs: [
    { type: 'doc', title: 'Records (The Java Language Specification)', url: 'https://docs.oracle.com/javase/specs/records/jls/se21/html/jls-8.html' },
    { type: 'article', title: 'Builder Pattern (Refactoring.Guru)', url: 'https://refactoring.guru/design-patterns/builder' },
    { type: 'doc', title: 'The Java Tutorials: Immutable Classes (Oracle)', url: 'https://docs.oracle.com/javase/tutorial/java/dataClasses/immutableclasses.html' },
  ],
},
{
  id: 'patterns-011',
  topic: 'patterns',
  level: 'senior',
  q: 'Code legacy không có test và không gọi được trong test (DB tĩnh, gọi API trực tiếp). Bạn tạo điểm nối (seam) và dùng Sprout Method, Wrap Method thế nào để bắt đầu kiểm thử an toàn?',
  a: `**Tóm tắt:** Khi code cũ không có test và còn dính cứng vào DB hay API ngoài, không thể kiểm thử ngay được. Ba kỹ thuật của Michael Feathers trong cuốn "Working Effectively with Legacy Code" giúp tạo **điểm nối đầu tiên** rồi mới viết test được: (1) **Seam (điểm nối)** — tạo một chỗ thay thế được một phần bằng phần khác mà không sửa chỗ đó, thường bằng cách trích phụ thuộc ra một interface tiêm vào; (2) **Sprout Method (method mầm)** — code logic mới vào một method mới kề bên code cũ, test trực tiếp method mới này, rồi dần chuyển logic cũ sang; (3) **Wrap Method (bọc method)** — giữ nguyên chữ ký công khai, đổi thân cũ thành method nội bộ, viết một method ngoài mỏng bao quanh để thêm kiểm tra, ghi log, bắt lỗi rồi ủy quyền vào trong. Thứ tự luôn là: tạo seam nhỏ nhất → viết test cho phần mầm đã tách → mở rộng vùng test dần, không bao giờ viết lại cả cục.

### Giải thích thuật ngữ cho người mới

- **Legacy code (code cũ lâu năm):** code đang chạy thật, ít tài liệu, ít hoặc không có test, thay đổi chỗ này sợ vỡ chỗ kia. Định nghĩa hay dùng nhất của Feathers: "legacy code là code không có test".
- **Seam (điểm nối):** chỗ trong kiến trúc nơi bạn thay hành vi mà **không sửa chính chỗ đó**. Ví dụ đời thường: ổ cắm điện là seam của hệ thống điện — bạn thay thiết bị cắm vào chứ không đụng tới dây điện trong tường. Có seam mới thay được DB thật bằng bản giả trong test.
- **Dependency seam (điểm nối phụ thuộc):** tách thứ code đang tự tạo (tự kết nối DB, tự gọi API) thành một interface, đưa instance vào qua constructor. Đây là seam phổ biến nhất trong Java.
- **Sprout (mầm cây):** kỹ thuật trồng một method mới ngay cạnh code cũ để chứa phần logic cần thêm hoặc cần test, như mầm mọc lên từ gốc cây cũ. Method cũ yếu dần khi logic được chuyển sang mầm.
- **Wrap (bọc):** giữ nguyên tên và chữ ký mà mọi nơi đang gọi, chỉ đổi bên trong: method ngoài làm việc bao quanh (kiểm tra đầu vào, đo thời gian, ghi log) rồi gọi method cũ đã đổi tên nằm bên trong.
- **Test double / fake:** bản giả thay thế thật trong test. Fake là bản hiện thực đơn giản chạy được (repository lưu vào HashMap); mock là bản giả ghi lại lần được gọi để kiểm chứng.

### Bước 0: Nhìn code cũ và tìm chỗ dính cứng

~~~java
// TRƯỚC: method tính cước dính cứng DB và API ngoài, không gọi được trong test
public class ShippingFeeService {
    public Money calculateFee(long orderId, double weightKg) {
        long distanceKm = OrderDb.lookupDistanceKm(orderId);     // DB tĩnh: phải có DB thật mới chạy
        Money base = RateApi.fetchBaseFee(distanceKm);           // API ngoài: phải có mạng mới chạy
        Money fuel = new FuelCalculator().surcharge(weightKg);   // tự tạo đối tượng bên trong
        return base.plus(fuel);
    }
}
// Không test được vì: không có DB và mạng trong máy dev, và kết quả phụ thuộc dữ liệu ngoài không kiểm soát
~~~

Dấu hiệu nhận biết phải tạo seam ngay: trong thân method có chữ {{new}} tạo đối tượng hạ tầng, có tham chiếu tĩnh tới class tiện ích gọi DB/mạng, hoặc có URL và câu SQL ghi cứng. Mỗi chỗ như vậy là một điểm chưa có seam.

### Bước 1: Tạo dependency seam nhỏ nhất

~~~java
// SAU: trích hai phụ thuộc ra interface, tiêm qua constructor — không đổi logic tính toán
public interface DistanceLookup {
    long distanceKmOf(long orderId);
}
public interface RateProvider {
    Money baseFeeFor(long distanceKm);
}

public class ShippingFeeServiceV2 {
    private final DistanceLookup distances;
    private final RateProvider rates;
    private final FuelCalculator fuel = new FuelCalculator(); // thuần tính toán, giữ nguyên được

    public ShippingFeeServiceV2(DistanceLookup distances, RateProvider rates) {
        this.distances = distances;
        this.rates = rates;
    }
    public Money calculateFee(long orderId, double weightKg) {
        long distanceKm = distances.distanceKmOf(orderId);   // qua seam: test tiêm bản giả
        Money base = rates.baseFeeFor(distanceKm);           // qua seam: test tiêm hằng số
        return base.plus(fuel.surcharge(weightKg));
    }
}

// Trong test: bản giả chạy bằng miligiây, không DB, không mạng, kiểm soát được đầu vào
ShippingFeeServiceV2 svc = new ShippingFeeServiceV2(
        orderId -> 120L,                 // đơn nào cũng cách 120km
        km -> Money.ofVnd(50_000));      // phí gốc cố định
assertEquals(Money.ofVnd(50_000), svc.calculateFee(1L, 0.0));
~~~

Điểm cần nhấn: seam tốt là seam **nhỏ nhất đủ để test phần cần test**, không phải trích mọi thứ thành interface. Trích thừa sẽ tạo một rừng interface mà không ai dùng tới (over-engineering, xem patterns-006). Ở đây chỉ trích đúng 2 phụ thuộc đang chặn test.

### Bước 2: Sprout Method cho logic mới cần thêm

Giả sử giờ nghiệp vụ thêm yêu cầu: đơn trên 5kg phát sinh phụ phí quá khổ. Logic cũ chưa test được toàn bộ, nhưng phần **mới** này tách ra test độc lập được ngay:

~~~java
// Mầm mới: logic phụ phí quá khổ nằm trong method riêng, test trực tiếp được
class OversizeSurcharge {
    static Money forWeight(double weightKg) {
        if (weightKg <= 5.0) return Money.ZERO;
        // mỗi kg vượt quá khổ tính 15.000, làm tròn lên theo kg nguyên
        long extraKg = (long) Math.ceil(weightKg - 5.0);
        return Money.ofVnd(extraKg * 15_000);
    }
}

// Gọi từ method cũ tại đúng điểm mầm (sprout point): một điểm duy nhất, dễ tìm và dễ gỡ
public Money calculateFee(long orderId, double weightKg) {
    Money subtotal = calculateLegacyFee(orderId, weightKg);       // logic cũ, chưa test hết
    return subtotal.plus(OversizeSurcharge.forWeight(weightKg));  // logic mới, test riêng
}

// Test cho mầm: không cần DB, không cần mạng, chạy bằng miligiây
assertEquals(Money.ZERO, OversizeSurcharge.forWeight(5.0));
assertEquals(Money.ofVnd(30_000), OversizeSurcharge.forWeight(6.2)); // vượt 1,2kg làm tròn 2kg
~~~

Sức mạnh của Sprout Method nằm ở chỗ vùng chưa có test **co lại dần**: mỗi đợt yêu cầu mới đều trồng một mầm có test, lâu dần mầm chiếm phần lớn logic, phần cũ không test thu hẹp tới khi xóa được. Điểm mầm duy nhất cũng giúp khi cần quay lui chỉ gỡ một chỗ gọi.

### Bước 3: Wrap Method để bao quanh mà không đổi chữ ký

~~~java
// TRƯỚC: mọi nơi đang gọi calculateFee(orderId, weight); đổi chữ ký là vỡ hàng loạt
// SAU: chữ ký giữ nguyên, thân cũ đổi tên thành private, method ngoài thêm việc bao quanh
public Money calculateFee(long orderId, double weightKg) {
    if (weightKg <= 0) {                                   // việc mới: kiểm tra đầu vào
        throw new IllegalArgumentException("Cân nặng phải dương");
    }
    long started = System.nanoTime();
    try {
        return calculateFeeLegacy(orderId, weightKg);      // ủy quyền vào thân cũ
    } catch (RuntimeException ex) {
        log.error("Tính cước thất bại cho đơn {}", orderId, ex); // việc mới: ghi log có bối cảnh
        throw ex;
    } finally {
        log.debug("Tính cước đơn {} mất {} ms", orderId, (System.nanoTime() - started) / 1_000_000);
    }
}

private Money calculateFeeLegacy(long orderId, double weightKg) {
    // Toàn bộ thân cũ giữ nguyên không đổi một dòng, chỉ đổi tên method
    long distanceKm = distances.distanceKmOf(orderId);
    return rates.baseFeeFor(distanceKm).plus(fuel.surcharge(weightKg));
}
~~~

Wrap Method đặc biệt hữu ích khi code cũ bị hàng chục nơi gọi và bạn không đổi được chữ ký, hoặc khi cần thêm một **điểm quan sát** (đo thời gian, đếm lần gọi) trước khi có test. Lưu ý dùng wrap nhiều lớp liên tiếp sẽ thành hành củ khó đọc — mỗi lần wrap phải có lý do đo được (thêm kiểm tra, thêm log, chuẩn bị seam), không wrap cho vui.

~~~flow
title: Mở vùng test từ code không test được
dir: TB
start[Code cũ không gọi được trong test]
seam[Tạo seam nhỏ nhất]
test1[Viết test cho phần đã tách]
sprout[Trồng mầm cho logic mới]
move[Chuyển logic cũ sang mầm dần]
wrap[Bọc khi không đổi được chữ ký]
done[Vùng không test thu hẹp dần]
start -> seam
seam -> test1: Test chạy được
test1 -> sprout
sprout -> move
move -> done
wrap -> test1: Cần điểm quan sát
~~~

### Ví dụ đời thực

Module tính cước vận chuyển của một công ty logistics có khoảng 800 dòng, gọi DB trực tiếp bằng kết nối tĩnh, không test nào, mỗi lần sửa mất 2-3 ngày kiểm tra tay vì phải dựng DB mẫu. Xử lý theo đúng thứ tự: tuần một trích 2 interface cho khoảng cách và biểu cước (seam), viết 15 test cho phần tính cước thuần không cần DB; tuần hai trồng mầm cho phụ phí quá khổ và phụ phí vùng xa, mỗi mầm có test riêng; giữ chữ ký {{calculateFee}} bằng Wrap Method để thêm kiểm tra cân nặng và ghi log. Kết quả đo được: thời gian sửa logic cước từ 2-3 ngày xuống 3 giờ, bộ test 40 case chạy trong 4 giây, và trong 8 tháng tiếp theo không có sự cố tính cước sai do sửa chạm vào phần cũ.

### Trả lời mẫu khi phỏng vấn

"Với code legacy không test và dính cứng hạ tầng, tôi không viết test trực tiếp được ngay mà mở đường theo ba bước. Một, tạo seam nhỏ nhất: trích phụ thuộc DB và API ra interface tiêm qua constructor, test dùng fake thay DB thật. Hai, với yêu cầu mới dùng Sprout Method: viết method mới kề code cũ, test trực tiếp method mới, gọi từ code cũ tại một điểm mầm duy nhất, rồi dần chuyển logic cũ sang mầm. Ba, khi không đổi được chữ ký vì nhiều nơi đang gọi, dùng Wrap Method: giữ tên cũ làm lớp ngoài thêm kiểm tra và log, thân cũ đổi tên thành private và giữ nguyên. Nguyên tắc xuyên suốt là vùng không test phải co lại dần theo thời gian, chứ không phải viết lại cả cục một lần. Tôi cũng luôn bắt đầu từ phần test nhỏ nhất có thể chạy được, rồi mở rộng dần, thay vì cố gắng viết đủ toàn bộ test cho cả class cũ ngay từ đầu."

> Senior tip: Điểm phỏng vấn viên muốn nghe là **thứ tự** và lý do chọn đúng kỹ thuật cho đúng tình huống: seam khi bị chặn bởi phụ thuộc ngoài, sprout khi có logic mới cần thêm an toàn, wrap khi bị khóa bởi chữ ký công khai. Ngược lại một lớp interface cho mọi class "để test được" mà không có kế hoạch chuyển logic thật là seam giả tạo — nó chỉ tốn thêm một lớp nhảy qua nhảy lại khi đọc code.

### Lỗi hay gặp khi trả lời câu này

- Đề xuất viết test ngay cho method còn dính DB tĩnh: test sẽ đòi DB thật và mạng thật, chậm mà không tái lập được.
- Trồng mầm rồi để mầm phình to không test bên trong (logic mới viết thẳng trong method cũ dưới tên mầm) — mầm mà không có test thì không khác gì code cũ.
- Wrap liên tiếp nhiều lớp không lý do, biến một method đọc được thành hành củ phải bóc 3 lớp mới thấy logic.
`,
  follow: [
    'Link seam (ghi đè method bằng subclass để test) khác dependency seam ở điểm nào? Khi nào bắt buộc dùng link seam?',
    'Sprout Method trồng mãi không chuyển logic cũ sang thì hệ thống thành gì sau 1 năm?',
    'Wrap Method và Decorator pattern khác nhau thế nào?',
  ],
  tags: ['legacy code', 'seam', 'sprout method', 'wrap method', 'Michael Feathers', 'testability'],
  refs: [
    { type: 'book', title: 'Working Effectively with Legacy Code (Michael Feathers)', url: 'https://www.pearson.com/en-us/subject-catalog/p/working-effectively-with-legacy-code/P200000008984/9780131177055' },
    { type: 'article', title: 'Legacy Seam (Martin Fowler)', url: 'https://www.martinfowler.com/bliki/LegacySeam.html' },
    { type: 'article', title: 'Strangler Fig Application (Martin Fowler)', url: 'https://martinfowler.com/bliki/StranglerFigApplication.html' },
  ],
},
{
  id: 'patterns-012',
  topic: 'patterns',
  level: 'lead',
  q: 'Bạn xây dựng checklist code review cho team (vai trò lead) thế nào để vừa bắt lỗi thật vừa không làm team chậm và ức chế?',
  a: `**Tóm tắt:** Checklist review tốt không phải danh sách dài mọi điều hay, mà là **bộ câu hỏi ngắn, đo được, gắn với lỗi đã từng xảy ra** trong team, chia theo loại thay đổi (tính năng, migration DB, đổi API). Tôi xây theo bốn tầng: tầng tự động (CI và static analysis lo phần máy kiểm được), tầng checklist theo loại PR (người viết tự kiểm trước khi gửi), tầng vai trò reviewer (chọn đúng người theo CODEOWNERS và đặt hạn trả lời), và tầng văn hóa (phân biệt comment chặn-merge với nhận xét nhỏ, hỏi thay vì ra lệnh). Checklist sống nhờ được rà soát mỗi quý: mục nào automation lo được thì bỏ khỏi checklist, mục nào bắt được lỗi thật thì giữ và bổ sung bằng ví dụ từ sự cố thật. Mục tiêu đo được: giảm lỗi thoát ra production, giữ thời gian chờ review dưới một ngày làm việc, và không ai trong team sợ gửi PR.

### Giải thích thuật ngữ lần đầu

- **Pull Request, PR (đề xuất hợp nhất code):** bản đề xuất đưa một nhánh code vào nhánh chính, kèm mô tả thay đổi; review là bước con người đọc và duyệt trước khi hợp nhất.
- **CODEOWNERS:** file trong repo chỉ định ai là người sở hữu từng vùng code; PR chạm vào vùng nào thì người đó được mời review bắt buộc. Như danh bạ chịu trách nhiệm theo khu vực thay vì hỏi chung cả phòng.
- **CI (Continuous Integration, tích hợp liên tục):** hệ thống tự động chạy biên dịch, test và kiểm tra tĩnh mỗi khi có PR mới. Phần máy làm được thì con người không cần đọc bằng mắt.
- **Static analysis (phân tích tĩnh):** công cụ đọc code mà không chạy nó để tìm lỗi mẫu như biến không dùng, rò rỉ tài nguyên, truy vấn không tham số hóa.
- **Blocking comment (nhận xét chặn hợp nhất):** ý kiến bắt buộc sửa xong mới được merge, khác với **nit** (nhận xét nhỏ không chặn, ví dụ đặt tên hay hơn một chút). Phân biệt rõ hai loại này là chìa khóa giữ văn hóa review không ức chế.
- **Rubber-stamping (đóng dấu duyệt cho qua):** reviewer bấm duyệt mà không đọc thật. Checklist có câu hỏi buộc nhìn vào từng hạng mục giúp giảm thói quen này, vì duyệt đồng nghĩa xác nhận từng mục đã kiểm.

### Nguyên tắc thiết kế checklist

Ba nguyên tắc tôi giữ khi viết checklist cho team:

1. **Mỗi mục phải là câu hỏi trả lời được bằng có/không và gắn với một lỗi đã từng xảy ra.** Mục đúng kiểu: "Migration có script rollback đi kèm không?" — gắn với sự cố một lần không quay lui được dữ liệu. Mục sai kiểu: "Code có sạch không?" — không đo được, mỗi người hiểu một kiểu, chỉ tạo tranh cãi sở thích.
2. **Chia theo loại thay đổi, không có một checklist chung cho mọi PR.** Một PR đổi giao diện hiển thị không cần mục về migration; một PR đổi API công khai phải có mục versioning. Checklist dài dùng chung khiến người viết tick cho qua tất cả.
3. **Máy làm được thì bỏ khỏi checklist người.** Định dạng code, độ dài dòng, import thừa là việc của formatter và linter chạy trong CI. Người dành trí lực cho những gì máy không phán được: đúng nghiệp vụ chưa, có đường lỗi chưa, hệ quả dài hạn là gì.

### Checklist mẫu theo loại thay đổi

~~~text
PR tính năng thường:
[ ] Mô tả PR nêu vấn đề và cách kiểm chứng (link ticket, cách chạy thử)
[ ] Test cho đường đúng và ít nhất một đường lỗi đã thêm/cập nhật
[ ] Không log dữ liệu nhạy cảm (số thẻ, token, mật khẩu) — kiểm tra các dòng log mới
[ ] Gọi hệ thống ngoài có timeout và xử lý lỗi rõ ràng
[ ] PR không trộn refactor lớn với thêm tính năng (tách riêng nếu cần)

PR có migration DB:
[ ] Migration chạy được trên dữ liệu có kích thước production (không khóa bảng lâu)
[ ] Có script rollback hoặc phương án khôi phục đã thử
[ ] Index cho truy vấn mới đã có; câu truy vấn mới không quét toàn bảng

PR đổi API công khai:
[ ] Thay đổi có phá vỡ tương thích với client cũ không? Nếu có, đã versioning
[ ] Tài liệu API và ví dụ request/response đã cập nhật
[ ] Timeout, rate limit và lỗi trả về đã được cân nhắc cho client cũ
~~~

Ví dụ code một mục checklist bắt được lỗi thật — truy vấn ghép chuỗi:

~~~java
// Reviewer phải hỏi theo mục bảo mật/DB: truy vấn này có tham số hóa chưa?
// TRƯỚC (không qua được checklist): ghép chuỗi trực tiếp vào SQL
String sql = "SELECT * FROM orders WHERE customer_id = '" + customerId + "'";
// SAU: tham số hóa, giá trị đi qua PreparedStatement, không thành câu lệnh được
String sql2 = "SELECT * FROM orders WHERE customer_id = ?";
jdbcTemplate.query(sql2, rowMapper, customerId);
~~~

Mục checklist không tự bắt lỗi này — chính câu hỏi "có tham số hóa chưa" trong đầu reviewer mới bắt. Checklist vì vậy là bộ nhớ tập thể: nó nhắc đúng những câu hỏi mà team đã học bằng sự cố thật.

### Quy trình review bốn tầng

~~~flow
title: Quy trình review để không nghẽn
dir: TB
start[Tác giả tự kiểm checklist]
ci[CI và phân tích tĩnh chạy]
owner[CODEOWNERS được mời]
rev{Reviewer có kết luận gì?}
block[Chặn merge: sửa rồi review lại]
nit[Ghi nit, không chặn]
merge[Hợp nhất khi đạt]
start -> ci
ci -> owner
owner -> rev
rev -> block: Có vấn đề đúng
rev -> nit: Chỉ ý nhỏ
block -> rev: Đã sửa
nit -> merge
rev -> merge: Đạt
~~~

Bốn quy ước vận hành đi kèm sơ đồ này:

- **Hạn trả lời:** review đầu tiên trong vòng một ngày làm việc; PR chờ quá lâu là nghẽn cổ chai của cả team, không phải lỗi của tác giả. Lead theo dõi thời gian chờ như một số đo vận hành.
- **Kích thước PR:** mục tiêu dưới khoảng 400 dòng thay đổi; PR lớn hơn phải tách hoặc kèm giải thích vì sao không tách được. Reviewer không đọc nổi 2.000 dòng thì rubber-stamping là hệ quả tất yếu, không phải lỗi đạo đức.
- **Nhãn mức độ comment:** reviewer viết rõ "blocking" hay "nit" ngay trong comment; tác giả chỉ bị chặn bởi blocking. Comment hỏi ("chỗ này có chủ ý X không?") được khuyến khích hơn comment ra lệnh, vì nó giữ trách nhiệm thiết kế ở tác giả.
- **Người duyệt cuối và CODEOWNERS:** vùng nhạy cảm như thanh toán, bảo mật có CODEOWNERS bắt buộc duyệt; vùng thường thì ít nhất một reviewer khác team vẫn được. Không ai tự duyệt code của chính mình.

### Ví dụ đời thực

Một team thanh toán có quy trình review không checklist: reviewer đọc cảm tính, thời gian chờ trung bình 2 ngày, và trong một quý có 3 sự cố production (một lần truy vấn không index làm chậm DB 40 phút, một lần log lộ số thẻ, một lần migration không rollback được trong sự cố). Xử lý của lead: viết checklist theo 3 loại PR như mẫu trên, mỗi mục gắn với một trong 3 sự cố đó; bật kiểm tra tĩnh chặn log dữ liệu nhạy cảm trong CI; đặt quy ước PR dưới 400 dòng và hạn trả lời 1 ngày; phân loại blocking và nit bắt buộc trong comment. Đo được sau 2 quý: sự cố loại cũ giảm xuống 0 trong quý tiếp theo, thời gian chờ review trung bình từ 2 ngày xuống 5 giờ làm việc, và khảo sát nội bộ của team cho thấy mức độ hài lòng với quá trình review tăng dù số comment blocking không giảm — vì comment đều gắn nhãn và có lý do rõ ràng.

### Trả lời mẫu khi phỏng vấn

"Tôi xây checklist review theo bốn tầng. Tầng một là tự động hóa: formatter, linter và CI lo mọi thứ máy kiểm được, người không tốn công đọc những thứ đó. Tầng hai là checklist ngắn theo loại PR — tính năng, migration, đổi API — mỗi mục là một câu hỏi có/không gắn với sự cố thật của team, như migration có rollback không, log mới có dữ liệu nhạy cảm không, API đổi có phá vỡ tương thích không. Tầng ba là vận hành: CODEOWNERS duyệt vùng nhạy cảm, PR giới hạn khoảng 400 dòng, review đầu trong một ngày làm việc. Tầng bốn là văn hóa: mọi comment phải gắn nhãn blocking hay nit, ưu tiên hỏi thay vì ra lệnh. Tôi rà soát checklist mỗi quý: mục nào automation làm được thì bỏ, mục nào từng bắt lỗi thật thì giữ kèm ví dụ. Cách đo hiệu quả là sự cố thoát ra production, thời gian chờ review, và mức độ team có dám gửi PR sớm hay không."

> Senior tip: Checklist review là tài liệu sống, không phải luật khắc đá. Sai lầm phổ biến nhất của lead là viết checklist một lần tử tế rồi không bao giờ sửa: sau một năm nó thành danh sách 60 mục không ai đọc, hoặc bị dùng làm vũ khí soi mốt thay vì bắt lỗi. Buộc mỗi mục checklist phải kèm một câu chuyện sự cố hoặc một ví dụ code trước/sau, và rà soát mỗi quý cùng team, là cách duy nhất giữ checklist vừa ngắn vừa có hàm lượng. Và hãy đo cả mặt trái: nếu thời gian chờ review tăng hoặc dev bắt đầu né gửi PR nhỏ, checklist đang quá nặng so với giá trị nó bắt được.

### Lỗi hay gặp khi trả lời câu này

- Đưa checklist 50 mục dùng chung cho mọi PR, không phân loại, không gắn sự cố thật — tác giả sẽ tick cho có.
- Để người đọc bằng mắt những việc formatter và CI đã lo được (định dạng, import thừa), tốn trí lực review vào việc rẻ.
- Không có quy ước hạn trả lời và kích thước PR, khiến nghẽn review bị đổ lỗi cho cá nhân thay vì thiết kế quy trình.
- Biến checklist thành KPI cá nhân (số comment blocking mỗi người) khiến reviewer lạm quyền để đạt chỉ tiêu.
`,
  follow: [
    'PR 1.500 dòng từ một senior sắp nghỉ phép: bạn xử lý review thế nào mà không nghẽn cả team?',
    'Reviewer và tác giả bất đồng về một blocking comment kéo dài 3 ngày: lead can thiệp thế nào?',
    'Checklist của bạn có bao nhiêu mục là đủ? Dấu hiệu nào cho thấy cần cắt bớt?',
  ],
  tags: ['code review', 'checklist', 'lead', 'CODEOWNERS', 'CI', 'team process'],
  refs: [
    { type: 'doc', title: 'How to do code review (Google Engineering Practices)', url: 'https://google.github.io/eng-practices/review/reviewer/' },
    { type: 'doc', title: 'The code review guide for developers (Google Engineering Practices)', url: 'https://google.github.io/eng-practices/review/developer/' },
    { type: 'doc', title: 'About code owners (GitHub Docs)', url: 'https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/about-code-owners' },
  ],
},
  {
    id: 'patterns-013',
    topic: 'patterns',
    level: 'mid',
    q: 'Decorator pattern là gì? Cách bọc nhiều lớp hoạt động thế nào, vì sao thứ tự decorator quan trọng, và khi nào KHÔNG nên dùng decorator? Cho ví dụ trong Java I/O và cảnh báo rò rỉ tài nguyên.',
    a: `**Tóm tắt:** Decorator (trang trí viên) là mẫu thiết kế cấu trúc cho phép gắn thêm chức năng vào một đối tượng bằng cách bọc nó trong các object cùng giao diện (hợp đồng) với object gốc, thay vì dùng kế thừa. Mỗi lớp decorator giữ một tham chiếu tới object con (component), gọi qua nó, rồi thêm hoặc chặn hành vi trước/sau; bọc nhiều lớp tạo thành một chuỗi và thứ tự bọc quyết định kết quả cuối. Decorator phù hợp khi cần kết hợp nhiều hành vi độc lập và chọn/bớt ở runtime; không phù hợp khi chỉ một hành vi, khi hành vi là quan tâm xuyên suốt đã có sẵn trong framework, hoặc khi chuỗi lớp làm khó đọc, đóng tài nguyên và debug.

### Giải thích thuật ngữ lần đầu

- **Decorator:** lớp bọc ngoài một object, cùng hợp đồng với object đó, và thêm hành vi của mình. Ví dụ đời thường: hộp quà có giấy tay, rồi xếp vào hộp carton, rồi dán nhãn — bên ngoài thêm lớp, nhưng vật bên trong vẫn là cái quà cũ và vẫn dùng được.
- **Component / interface:** hợp đồng chung mà mọi lớp trong chuỗi đều tuân thủ, ví dụ {{Notifier}} với một method {{send}}. Người gọi chỉ biết {{send}}, không cần biết mình đang gọi email, log, hay cả chuỗi bọc nhiều lớp.
- **ConcreteDecorator:** lớp decorator cụ thể thêm một hành vi, ví dụ lớp log hoặc lớp đếm chỉ số. Nó cần một tham chiếu tới component được bọc và phải gọi qua tham chiếu đó để hành vi của component vẫn chạy.
- **Composition (ghép thành phần):** class có một object khác làm field và ủy quyền công việc cho nó, thay vì kế thừa. Decorator dựa trên composition: mỗi lớp "có-một" component bên trong.
- **Delegation (ủy quyền):** chuyển yêu cầu sang component bên trong và trả kết quả về. Người gọi chỉ thấy một cửa duy nhất; decorator quyết định thêm gì trước/sau khi ủy quyền.
- **Runtime (lúc chạy):** thời điểm chương trình đang hoạt động. Thứ tự bọc có thể chọn lúc runtime, trong khi kế thừa là quan hệ cố định lúc biên dịch.
- **Resource leak (rò rỉ tài nguyên):** tài nguyên như file handle, kết nối mạng, bộ nhớ bị chiếm mà không được trả về hệ thống. Ví dụ mở file mà không đóng: sau nhiều vòng, Windows có thể báo "định vị đang được sử dụng" hoặc quá hạn số file mở.
- **Closeable / AutoCloseable:** các interface cho object có thể đóng; try-with-resources tự gọi close khi khối kết thúc, kể cả khi có lỗi. Decorator thường phải đảm bảo close lan xuống component bên trong.

### Cơ chế: cùng interface, bọc ngoài, ủy quyền

~~~java
interface Notifier {
    void send(String message);
}

class EmailNotifier implements Notifier {
    public void send(String message) {
        System.out.println("EMAIL: " + message);
    }
}

class LoggingNotifier implements Notifier {
    private final Notifier delegate;   // component được bọc
    LoggingNotifier(Notifier delegate) { this.delegate = delegate; }
    public void send(String message) {
        System.out.println("LOG trước: " + message);
        delegate.send(message);
        System.out.println("LOG sau");
    }
}

class MetricsNotifier implements Notifier {
    private final Notifier delegate;
    MetricsNotifier(Notifier delegate) { this.delegate = delegate; }
    public void send(String message) {
        System.out.println("METRIC bắt đầu");
        delegate.send(message);
        System.out.println("METRIC kết thúc");
    }
}

Notifier notifier = new MetricsNotifier(new LoggingNotifier(new EmailNotifier()));
notifier.send("Xong");
~~~

Chuỗi trên là: Metrics bọc Logging bọc Email. Khi gọi {{notifier.send("Xong")}}, thứ tự chạy là METRIC bắt đầu -> LOG trước -> EMAIL -> LOG sau -> METRIC kết thúc. Nếu đổi thành {{new LoggingNotifier(new MetricsNotifier(new EmailNotifier()))}}, log sẽ bao cả việc ghi metric, còn metric chỉ đo phần bên trong. Hai chuỗi cùng một ba lớp nhưng hành vi và thứ tự sự kiện khác nhau; đây chính là lý do thứ tự không phải chi tiết vô hại.

Cùng cơ chế đó dùng cho I/O. Đây là ví dụ phổ biến: stream là nguồn/nhớn byte, và nhiều lớp bọc để thêm chức năng.

~~~java
try (InputStream in = new BufferedInputStream(new FileInputStream(src));
     OutputStream out = new GZIPOutputStream(new BufferedOutputStream(new FileOutputStream(dst)))) {
    in.transferTo(out);
}
~~~

Đọc từ trái sang phải: {{FileInputStream}} đọc byte thô từ file; {{BufferedInputStream}} gom đọc thành từng mảng lớn hơn để giảm số lần gọi hệ điều hành; {{FileOutputStream}} ghi byte thô ra file; {{BufferedOutputStream}} gom ghi; {{GZIPOutputStream}} nén dữ liệu và ghi xuống buffer phía dưới. try-with-resources đóng các nguồn theo ngược lại thứ tự khai báo: {{out}} (GZIP) được đóng trước, rồi {{in}}; khi {{GZIPOutputStream}} đóng, nó phải đóng buffer và file output bên dưới nếu lớp đó triển khai đúng hợp đồng. Nếu bạn đảo buffer thành lớp ngoài cùng, {{new BufferedOutputStream(new GZIPOutputStream(...))}}, buffer sẽ chứa dữ liệu chưa nén (thu gom byte thô trước khi nén), thay vì dữ liệu đã nén; cả hai cách đều có thể chạy, nhưng hiệu năng và cách dữ liệu được làm việc khác nhau, nên thứ tự là một quyết định thiết kế, không phải gõ cho nhanh.

### Thứ tự thay đổi nghĩa nghiệp vụ

Với một chuỗi {{Retry(Logging(Metrics(Email)))}} (retry bọc ngoài cùng, metrics bọc giữa, log bọc trong), lần gửi thất bại sẽ được thử lại và mỗi lần thử đều tạo log và metric. Nếu bạn muốn metric đếm số đơn được gửi thành công cuối cùng, đặt metrics bên trong retry hoặc metric đếm kết quả cuối; nếu bạn muốn metric đếm số lần thử (tối đa 3), để metrics ngoài cùng. Với retry, phải nhớ lỗi "gửi có thể đã thành công nhưng mất phản hồi" có thể gây gửi trùng nếu không có idempotency key (khóa chống gửi trùng); retry an toàn cần biết thao tác có an toàn để lặp hay không.

### Bẫy và rủi ro thực tế

- **Thứ tự không được kiểm thử:** thêm một lớp decorator mà không có test cho tổ hợp thứ tự có thể thay đổi hành vi mà không ai để ý. Hãy test ít nhất một chuỗi điển hình và một chuỗi đảo thứ tự, ghi rõ kỳ vọng.
- **Chuỗi quá dài:** năm lớp cho một việc nhỏ làm stack trace dài, khó biết lớp nào chậm hay ném lỗi; nếu các lớp đều làm việc giống nhau hoặc không độc lập, gộp thành một class hoặc delegate thẳng thường dễ hơn.
- **Rò rỉ tài nguyên:** nếu một decorator tự đóng component bên trong mà không cần, hoặc không truyền close xuống, thì đóng outermost có thể không giải phóng file/kết nối. Hãy kiểm tra hợp đồng của từng lớp và dùng try-with-resources ở lớp ngoài cùng; không giữ tham chiếu tới stream sau khi đóng.
- **Trạng thái trong singleton:** decorator thường được tạo một lần và dùng chung (Spring mặc định bean singleton). Nếu decorator giữ dữ liệu theo từng lần gọi (ví dụ đếm trong field), hai request đồng thời sẽ ghi đè lẫn nhau. Decorator phải stateless, hoặc dữ liệu theo yêu cầu phải truyền qua tham số, hoặc dùng scope phù hợp.
- **equals/hashCode/toString:** nếu decorator không delegate các method này, một decorator có thể không so sánh bằng object được bọc. Hãy xác định contract: decorator có nên bị coi là "cùng" với component hay không; đừng giả định ngầm.
- **Ném lỗi:** decorator có thể bắt và biến đổi exception. Nếu lớp retry nuốt lỗi cuối cùng và trả về kết quả giả, caller tưởng thành công; nếu lớp log nuốt lỗi, transaction hoặc luồng phía trên có thể không biết. Chỉ nuốt khi đã xử lý trọn vẹn và có chỗ ghi nhận.

### Khi nào KHÔNG dùng decorator

- Chỉ một hành vi và không có khả năng kết hợp: dùng method trực tiếp hoặc composition ngắn; thêm một lớp chỉ để "có pattern" là tăng phức tạp.
- Hành vi là quan tâm xuyên suốt đã có cơ chế chung (transaction, log, metric, bảo mật) trong framework: dùng một cơ chế nhất quán (ví dụ AOP/interceptor) thay vì mỗi service tự bọc decorator; tránh hai cơ chế cùng làm một việc.
- Decorator là singleton nhưng cần trạng thái theo request: không đưa trạng thái vào field; nếu buộc phải có trạng thái, dùng scope đúng hoặc tạo theo yêu cầu, và biết rõ chi phí.
- Mục tiêu thật là thay thế đối tượng (điều khiển truy cập, lazy load, gọi qua mạng, bảo mật) hơn là thêm trang trí: mô hình proxy có thể rõ hơn; ranh giới decorator/proxy không tuyệt đối, nhưng tên gọi giúp người đọc hiểu mục đích.
- Cần thay đổi kiểu/API của object, không chỉ thêm hành vi: dùng adapter/wrapper phù hợp, không dùng decorator làm biến đổi kiểu ngầm.

### Ví dụ đời thực

Một sàn thương mại điện tử có luồng gửi xác nhận cho đơn hàng, khoảng 2.000 đơn/ngày, với email là kênh chính và SMS là dự phòng. Team thêm ba lớp: retry tối đa 3 lần cho lỗi tạm thời, metrics đếm số lần thử, và log từng bước. Ban đầu đặt retry ngoài cùng, metrics ngoài cùng của chuỗi retry, nên mỗi đơn lỗi 1,2% có thể tạo tới 4 lần đo metric và 4 log; sau một tuần, alert theo số metric thất bại báo động oan vì nhầm số lần thử với số đơn thất bại. Điều tra: metric nằm ngoài retry, nên đếm cả các lần thử lại. Xử lý: tách metric "số đơn thất bại cuối cùng" vào lớp trong, giữ metric "số lần thử" ở ngoài nếu vận hành cần; thêm test cho chuỗi với một lần thành công và một lần thất bại cuối cùng. Kết quả: alert chỉ phản ánh đơn thật, log vẫn đủ điều tra từng lần thử; 6 tháng tiếp theo không có alert oan do metric. Riêng phần gửi email, nếu lỗi do địa chỉ sai thì retry không cứu được, nên cần dead-letter (hộp thư lỗi) và cảnh báo riêng.

### Trả lời mẫu khi phỏng vấn

"Decorator là mẫu bọc: object con cùng interface với object gốc, lớp decorator giữ tham chiếu con và gọi qua nó, thêm hành vi trước hoặc sau. Bọc nhiều lớp thành chuỗi, và thứ tự quyết định hành vi: ví dụ retry ngoài cùng sẽ thử lại cả chuỗi, còn metrics ngoài cùng sẽ đếm cả các lần thử. Tôi dùng decorator khi nhiều hành vi độc lập, cần kết hợp và chọn/bớt lúc runtime, như log, metric, retry cho notification. Tôi không dùng khi chỉ một hành vi, khi framework đã có cơ chế xuyên suốt, hoặc khi decorator là singleton nhưng giữ trạng thái theo request. Với Java I/O, tôi chú ý thứ tự buffer và gzip và dùng try-with-resources ở lớp ngoài cùng, vì close phải lan xuống; nếu lớp không delegate close, có rò rỉ file. Tôi cũng test cả chuỗi có lỗi để chắc chắn metric/log và hành vi gửi đúng ý định."

### Senior tip: Một lớp decorator phải trả lời được ba câu: hành vi nào được thêm, nó đặt trước hay sau component, và ai đảm bảo đóng/truy vấn tài nguyên. Nếu không trả lời được cả ba, đó là dấu hiệu nên gộp lớp, bỏ lớp, hoặc dùng một cơ chế framework thay vì bọc tay.

### Lỗi hay gặp khi trả lời câu này

- Nhầm decorator với kế thừa: decorator bọc tại runtime và có thể chồng nhiều lớp, kế thừa là quan hệ là-một cố định.
- Quên đảm bảo close lan xuống, hoặc dùng try-with-resources nhưng lớp trong tự nuốt close.
- Cho decorator singleton giữ trạng thái theo request, gây lỗi khi chạy đồng thời.
- Thêm decorator mà không test tổ hợp thứ tự, dẫn đến metric/log/retry khác ý định mà không ai phát hiện.
`,
    follow: [
      'Decorator và Proxy khác nhau ở điểm nào trong thực tế, và tại sao ranh giới này không tuyệt đối?',
      'Nếu decorator cần giữ trạng thái theo request trong Spring singleton, bạn xử lý bằng scope nào và cái giá là gì?',
      'Khi nào decorator lại trở thành anti-pattern, và bạn đo bằng chỉ số nào để biết?',
    ],
    tags: ['Decorator', 'structural pattern', 'Java I/O', 'stream', 'resource leak', 'composition'],
    refs: [
      { type: 'article', title: 'Decorator Pattern (Refactoring.Guru)', url: 'https://refactoring.guru/design-patterns/decorator' },
      { type: 'doc', title: 'Java I/O Streams (Oracle Java Tutorials)', url: 'https://docs.oracle.com/javase/tutorial/essential/io/streams.html' },
      { type: 'doc', title: 'The try-with-resources Statement (Oracle Java Tutorials)', url: 'https://docs.oracle.com/javase/tutorial/essential/exceptions/tryResourceClose.html' },
    ],
  },
  {
    id: 'patterns-014',
    topic: 'patterns',
    level: 'senior',
    q: 'Template Method là gì? Cách khung thứ tự và các bước con/hook hoạt động, vì sao method khung thường là final, và khi nào KHÔNG nên dùng Template Method trong JDK/Spring?',
    a: `**Tóm tắt:** Template Method (method khung) là mẫu thiết kế hành vi mà một class định nghĩa khung thứ tự các bước của một thuật toán trong một method, và để lớp con ghi đè vài bước con (primitive operation) hoặc hook tùy chọn; khung thường là final để subclass không sửa được thứ tự, còn các bước thay đổi để lớp con triển khai. Điểm cốt lõi là đảo ngược điều khiển: class cha gọi xuống lớp con (Hollywood principle), chứ không phải lớp con gọi lên khung. Nó hợp khi thứ tự các bước bất biến và chỉ vài bước khác nhau; không hợp khi thuật toán thay đổi hoàn toàn, phải chọn theo cấu hình/lúc chạy, hoặc client cần tự điều khiển từng bước — khi đó Strategy/callback thường tốt hơn.

### Giải thích thuật ngữ lần đầu

- **Template Method:** method định nghĩa đầy đủ trình tự các bước của một thuật toán, trong đó một số bước để lớp con tự hiện thực. Người gọi chỉ gọi method khung, không tự gọi từng bước theo ý muốn.
- **Skeleton (khung):** phần "xương" của thuật toán: danh sách bước theo đúng thứ tự nghiệp vụ, gồm các bước cố định và các bước để trống/ghi đè được.
- **Primitive operation (bước nguyên thủy):** bước con bắt buộc lớp con hiện thực, vì lớp cha không biết cách làm. Ví dụ bước "định dạng dữ liệu" trong khi xuất báo cáo.
- **Hook method (method móc):** bước tùy chọn trong khung, có mặc định an toàn (thường rỗng hoặc làm một việc nhỏ); lớp con ghi đè chỉ khi cần. Khác với primitive: hook không bắt buộc, primitive thường bắt buộc.
- **Final:** từ khoá Java khiến method không thể bị ghi đè. Nếu khung là final, thứ tự bước là hợp đồng không thể phá vỡ bởi subclass.
- **Inversion of control (đảo ngược điều khiển):** thay vì code của bạn tự gọi thư viện theo ý mình, thư viện nắm quyền gọi lại vào code của bạn tại các điểm đã định. Template Method là một dạng: khung gọi xuống các bước của subclass.
- **Hollywood principle:** "đừng gọi chúng tôi, chúng tôi sẽ gọi bạn" — thư viện/khung gọi vào lớp con tại đúng thời điểm, thay vì lớp con phải gọi vào khung.
- **Fragile base class (class cha dễ vỡ):** vấn đề của kế thừa: subclass phụ thuộc cả vào hợp đồng lẫn thứ tự/chi tiết thực thi bên trong của cha; cha đổi thứ tự gọi bước là subclass có thể vỡ dù hợp đồng công khai không đổi một chữ.

### Cơ chế: khung final, bước nguyên thủy, hook

~~~java
abstract class ReportExporter {
    public final void export(ReportData data) {
        validate(data);                        // hook: mặc định không kiểm tra thêm
        List<String> rows = fetchRows(data);    // primitive: mỗi loại lấy dữ liệu khác nhau
        String content = format(rows);          // primitive: mỗi loại định dạng khác nhau
        write(content);                        // primitive: ghi file, in, gửi mail...
        logDone(data.id());                    // hook: ghi vết mặc định, subclass không phải lo
    }
    protected void validate(ReportData data) { /* hook mặc định rỗng */ }
    protected abstract List<String> fetchRows(ReportData data);
    protected abstract String format(List<String> rows);
    protected abstract void write(String content);
    private void logDone(String id) { /* ghi log tập trung, subclass không override được */ }
}
~~~

Vì {{export}} là {{final}}, subclass chỉ có thể ghi đè các bước protected/abstract, không thể tự sắp lại hoặc bỏ bước. Nếu không final, một subclass có thể gọi {{fetchRows}} trước {{validate}} hoặc bỏ {{write}}, phá vỡ giả định nghiệp vụ. Các bước abstract là primitive: subclass bắt buộc phải cung cấp. Các hook {{validate}} và {{logDone}} có mặc định; {{logDone}} là private để subclass không override, vì ghi vết nên tập trung ở khung.

Ví dụ JDK: {{java.io.InputStream}} có method {{read(byte[], off, len)}} với thể hiện mặc định lặp gọi {{read()}} nguyên thủy, đọc từng byte/tránh hết buffer cho tới khi đủ số byte hoặc gặp cuối nguồn; subclass triển khai {{read()}} theo nguồn dữ liệu của mình. Đây là dạng rút gọn để thấy cơ chế, không phải toàn bộ code JDK; JDK có thêm xử lý buffer, lỗi và các method khác. Điểm chung: khung đọc một khối được cố định, bước "đọc một đơn vị" để lớp con quyết định.

Ví dụ servlet: {{HttpServlet.service(HttpServletRequest, HttpServletResponse)}} đọc phương thức HTTP và gọi {{doGet}}, {{doPost}}, {{doPut}}, {{doDelete}}... tương ứng; subclass thường ghi đè {{doGet}}/{{doPost}}, không ghi đè {{service}}. Nếu ghi đè {{service}}, subclass thay đổi toàn bộ luồng phân phối, có thể bỏ qua các xử lý mặc định của servlet container. Đây là ví dụ Template Method rất thật: container gọi service, service gọi doXxx.

Spring cũng có các khung khởi động (ví dụ khung của {{AbstractApplicationContext.refresh}}) nơi các bước khởi tạo bean, post-processor và hoàn tất được subclass/hook tùy biến; tôi chỉ nêu để thấy đây là khuôn mẫu phổ biến, không phải mọi class tên Template đều là Template Method. Cần phân biệt: {{JdbcTemplate}} là "template class" trong nghĩa helper đóng gói JDBC, nhưng API của nó thường dùng callback (Strategy) chứ không bắt subclass kế thừa; tên gọi không thay thế phân tích pattern.

### Vì sao final và bẫy fragile base

Method khung final biến thứ tự bước thành một phần của hợp đồng: subclass không thể phá vỡ. Nếu không final, bạn phải phụ thuộc vào quy ước và review, và một subclass có thể vô tình hoặc cố ý gọi lại các bước. Còn một bẫy khác là subclass phụ thuộc vào thứ tự gọi hook: nếu khung sau này đổi từ "validate trước fetch" thành "fetch trước validate", subclass ghi đè validate có thể nhận dữ liệu chưa sẵn sàng. Giữ khung ổn định, coi primitive/hook là hợp đồng, và ghi rõ thứ tự trong tài liệu; test của subclass nên kiểm tra cả trạng thái đầu vào và hành vi cuối.

Cũng đừng đặt logic cần AOP (transaction, security, cache) trên method final nếu AOP cần override method: proxy kiểu class không ghi đè được method final, nên annotation/aspect trên method final có thể không có hiệu lực. Nếu cần AOP quanh toàn bộ khung, để logic đó ở lớp ngoài hoặc một method không final, và kiểm tra bằng test tích hợp — không tin vào giả định.

### Khi nào KHÔNG dùng Template Method

- Thuật toán thay đổi hoàn toàn hoặc lựa chọn làm việc theo cấu hình/user/request lúc chạy: kế thừa gắn biến thể với lớp cụ thể lúc tạo object; dùng Strategy (composition, đổi được tham chiếu) hoặc chọn cụ thể qua factory.
- Client cần tự điều khiển từng bước, bỏ bước, hoặc đổi thứ tự: khung che điều khiển; dùng bước trực tiếp, pipeline/callback, hoặc Strategy.
- Chỉ một lớp hiện tại và gần như chắc chắn không có lớp thứ hai: tạo abstract class/template là thêm lớp và cơ chế kế thừa chưa có nhu cầu; viết class cụ thể, tách method khi cần.
- Biến thể là dữ liệu (cấu hình, tham số) chứ không phải hành vi: dùng tham số/Strategy, không subclass cho mỗi tổ hợp dữ liệu.
- Cần tái sử dụng code mà không muốn trói vào kế thừa: composition/helper thường linh hoạt hơn; Template Method có giá là subclass gắn với cha.

### Ví dụ đời thực

Một hệ thống đối soát giao dịch có 12 cổng thanh toán, khoảng 400.000 giao dịch/tháng, và mọi cổng yêu cầu cùng thứ tự: đọc file, kiểm tra tổng tiền, khớp từng giao dịch, ghi chênh lệch. Trước đây mỗi cổng là một service tự viết 300 dòng, một lần nhầm thứ tự kiểm tra tổng đã làm bỏ qua lệch tiền. Xử lý: tách Template Method {{reconcile()}} là final với bốn bước primitive; mỗi cổng một subclass chỉ hiện thực đọc/định dạng/ghi. Thêm cổng thứ mười ba chỉ thêm một class, không sửa khung. Kết quả đo được: thêm cổng từ 3 ngày xuống nửa ngày, và 12 tháng không còn lỗi thứ tự vì subclass không thể ghi đè khung. Điền dữ liệu thật và test cho cổng lỗi (file hỏng, tổng lệch) nằm trong từng subclass, không chỉ test khung chung.

### Trả lời mẫu khi phỏng vấn

"Template Method là khung định nghĩa thứ tự các bước, subclass ghi đè vài bước con hoặc hook; khung thường final để thứ tự không bị phá. Ví dụ InputStream.read(byte[], off, len) lặp read() nguyên thủy, và HttpServlet.service phân phối đến doGet/doPost. Tôi chọn Template khi thứ tự bất biến và chỉ vài bước khác nhau, như xuất báo cáo hoặc đối soát; tôi không dùng khi thuật toán đổi theo cấu hình/lúc chạy, khi client cần tự điều khiển từng bước, hoặc khi chỉ có một lớp — khi đó Strategy, callback hoặc class cụ thể phù hợp hơn. Tôi cũng nhắc bẫy fragile base: subclass phụ thuộc thứ tự gọi, nên khung phải ổn định và primitive/hook phải là hợp đồng rõ ràng; method final không nên chứa logic cần AOP override. Tôi luôn test cả khung chung và từng subclass riêng để bắt lỗi thứ tự sớm, và tránh đặt logic cần AOP trên method final vì proxy không ghi đè được final."

### Senior tip: final là chi tiết quan trọng, không phải trang trí: nó biến thứ tự bước thành hợp đồng không thể ghi đè. Nhưng final cũng là giới hạn của AOP, nên hãy tách quan tâm cần proxy ra khỏi method khung và kiểm chứng bằng test.

### Lỗi hay gặp khi trả lời câu này

- Chỉ nêu định nghĩa mà không nói ai nắm thứ tự và vì sao khung phải final/ổn định.
- Dùng Template Method cho thuật toán đổi theo lựa chọn người dùng hoặc cấu hình lúc chạy, rồi phải tạo subclass cho mọi tổ hợp.
- Đặt logic cần AOP/transaction trên method final rồi tưởng annotation sẽ chạy như bình thường.
- Quên phân biệt Template Method với "template class" như JdbcTemplate, vốn dùng callback/Strategy chứ không bắt kế thừa.
`,
    follow: [
      'Vì sao method khung nên là final? Nếu để non-final, subclass có thể phá vỡ điều gì cụ thể?',
      'JdbcTemplate là Template Method hay Strategy/callback? Cần phân biệt thế nào khi đọc code?',
      'Khi khung đã có final và bạn cần thêm một bước giữa hai bước hiện có, bạn làm gì để không phá subclass?',
    ],
    tags: ['Template Method', 'JDK', 'Spring', 'inversion of control', 'hook', 'inheritance'],
    refs: [
      { type: 'article', title: 'Template Method Pattern (Refactoring.Guru)', url: 'https://refactoring.guru/design-patterns/template-method' },
      { type: 'doc', title: 'InputStream (Java SE API)', url: 'https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/io/InputStream.html' },
      { type: 'doc', title: 'HttpServlet (Java Servlet API)', url: 'https://docs.oracle.com/javaee/7/api/javax/servlet/http/HttpServlet.html' },
    ],
  },
);

(window.QUESTIONS = window.QUESTIONS || []).push(
  {
    id: 'patterns-015',
    topic: 'patterns',
    level: 'mid',
    q: 'Observer pattern là gì? Cách subject thông báo cho nhiều listener trong Java thuần hoạt động, các bẫy ConcurrentModificationException, lỗi của một listener, rò rỉ listener và luồng, và khi nào KHÔNG nên dùng Observer?',
    a: `**Tóm tắt:** Observer (mẫu quan sát viên) là mẫu hành vi trong đó một đối tượng (subject) giữ danh sách các đối tượng phụ thuộc (observers/listeners) và tự thông báo cho tất cả khi trạng thái thay đổi; một thay đổi của subject khiến nhiều observer được cập nhật, và subject không cần biết chi tiết mỗi observer làm gì. Trong Java, có thể tự viết listener interface và danh sách, hoặc dùng {{PropertyChangeSupport}}/{{PropertyChangeListener}} cho thay đổi thuộc tính; {{java.util.Observer/Observable}} đã deprecated (bãi bỏ) từ Java 9 nên không nên dùng cho code mới. Cái bẫy không nằm ở cơ chế bơm sự kiện mà ở đời sống của listener: danh sách có thể bị sửa khi đang duyệt (làm nên {{ConcurrentModificationException}}), một listener ném lỗi có thể chặn các listener khác, listener giữ tham chiếu mạnh lâu hơn subject cần gây rò rỉ, và listener chạy trên luồng gọi nên có thể chặn luồng đang đổi trạng thái.

### Giải thích thuật ngữ lần đầu

- **Subject / publisher:** đối tượng giữ trạng thái và có danh sách listener; nó "phát" sự kiện khi trạng thái đổi, không quan tâm listener làm gì tiếp.
- **Observer / listener / subscriber:** đối tượng đăng ký nhận thông báo. Trong Java thuần, thường là một interface có method cụ thể; trong Spring, listener thường là bean có {{@EventListener}}.
- **Notification / event:** thông báo rằng một thay đổi đã xảy ra; event thường kèm dữ liệu cần thiết (mã đơn, trạng thái cũ/mới) để listener không phải đọc lại subject.
- **PropertyChangeSupport:** helper của Java bean để giữ listener và phát sự kiện thay đổi thuộc tính; nó xử lý phần đăng ký/gửi sự kiện, còn logic trạng thái và thời điểm fire do bạn viết.
- **Deprecated (bãi bỏ):** API vẫn có thể tồn tại nhưng Java khuyên không dùng cho code mới, có thể bỏ ở phiên bản sau; {{java.util.Observer/Observable}} là ví dụ.
- **ConcurrentModificationException:** exception khi duyệt một collection vừa bị sửa bởi luồng/nhánh khác trong cùng lúc; thường xảy ra khi listener thêm/xoá listener trong vòng lặp thông báo.
- **Snapshot (bản sao):** chép danh sách listener ra một collection mới trước khi duyệt, để thay đổi danh sách gốc không làm hỏng vòng lặp hiện tại.
- **WeakReference (tham chiếu yếu):** tham chiếu không ngăn đối tượng bị thu gom bộ nhớ; dùng cho listener có thể đời sống ngắn hơn subject, nhưng làm quản lý vòng đời phức tạp hơn.
- **Thread safety (an toàn luồng):** khả năng nhiều luồng truy cập/cập nhật cùng dữ liệu mà không ra kết quả sai; danh sách listener thường cần cơ chế đồng bộ nếu có thể bị thêm/xoá từ nhiều luồng.

### Cơ chế: listener interface + danh sách + snapshot

~~~java
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

interface OrderChangeListener {
    void onOrderStatusChanged(long orderId, String oldStatus, String newStatus);
}

class OrderStore {
    private final Map<Long, String> statuses = new ConcurrentHashMap<>();
    private final List<OrderChangeListener> listeners = new ArrayList<>();

    void addListener(OrderChangeListener listener) { listeners.add(listener); }
    void removeListener(OrderChangeListener listener) { listeners.remove(listener); }

    void changeStatus(long orderId, String newStatus) {
        String old = statuses.get(orderId);
        if (old != null && old.equals(newStatus)) return;
        statuses.put(orderId, newStatus);
        List<OrderChangeListener> snapshot = new ArrayList<>(listeners);
        for (OrderChangeListener listener : snapshot) {
            try {
                listener.onOrderStatusChanged(orderId, old, newStatus);
            } catch (RuntimeException ex) {
                System.err.println("Listener lỗi cho đơn " + orderId + ": " + ex);
            }
        }
    }
}
~~~

Điểm mấu chốt: trạng thái được cập nhật trước, rồi gửi event kèm trạng thái cũ/mới để listener không phải đọc lại và có thể thấy giá trị mới. Danh sách được chép thành snapshot trước khi duyệt: nếu một listener thêm hoặc xoá listener trong lúc xử lý, vòng lặp đang duyệt bản sao nên không bị {{ConcurrentModificationException}}. Tuy nhiên, nếu add/remove xảy ra từ một luồng khác ngay khi snapshot, cần đồng bộ hoặc dùng {{CopyOnWriteArrayList}} (danh sách sao chép khi ghi, đọc nhanh, phù hợp khi nhiều người đọc và ít ghi); snapshot trên ArrayList không tự xử lý được ghi nhận từ luồng khác. Đây là chỗ khó: snapshot giải quyết việc sửa trong cùng luồng thông báo, không giải quyết tất cả bất đồng bộ.

Một listener ném lỗi được bắt riêng trong vòng lặp, nên các listener sau vẫn chạy. Đây là lựa chọn chính sách: nếu lỗi của listener không được chấp nhận (ví dụ listener là obrút của giao dịch quan trọng), bạn có thể để exception lan ra và hủy luồng, nhưng khi đó các listener phía sau có thể không chạy; hãy quyết định rõ và log. Nuốt lỗi mà không log là bẫy: bạn tưởng đã thông báo cho tất cả nhưng thực tế một listener đã chết.

### PropertyChangeSupport cho thay đổi thuộc tính

~~~java
import java.beans.PropertyChangeListener;
import java.beans.PropertyChangeSupport;
import java.util.Objects;

class Account {
    private final PropertyChangeSupport support = new PropertyChangeSupport(this);
    private String status;

    void addPropertyChangeListener(PropertyChangeListener listener) {
        support.addPropertyChangeListener(listener);
    }

    void removePropertyChangeListener(PropertyChangeListener listener) {
        support.removePropertyChangeListener(listener);
    }

    void setStatus(String newStatus) {
        String old = this.status;
        if (Objects.equals(old, newStatus)) return;
        this.status = newStatus;
        support.firePropertyChange("status", old, newStatus);
    }
}
~~~

{{PropertyChangeSupport}} phát sự kiện đồng bộ trên luồng gọi {{setStatus}}; listener nhận old/new và có thể đọc trạng thái mới (vì đã gán trước). Nó chỉ nên fire khi giá trị thực sự đổi (kèm kiểm tra equals ở đây; API có xử lý riêng theo kiểu). Cần lưu ý thứ tự: nếu fire trước khi gán, listener đọc field thấy giá trị cũ; nếu fire sau, event vẫn kèm old/new nên listener không phụ thuộc việc đọc lại. Đừng để listener sửa trạng thái ngay trong callback gây lồng vòng lặp; nếu cần, ghi nhận và xử lý sau.

{{java.util.Observer/Observable}} là cách cũ: {{Observable}} là class (không phải interface), cung cấp cách thêm/xoá observer và notify, nhưng thiết kế của nó kém linh hoạt, dễ lộ trạng thái, và notify không kiểm tra thay đổi một cách thông minh. Java 9 deprecated cả hai vì lý do thiết kế; hãy dùng listener interface/{{PropertyChangeSupport}} cho code mới, hoặc một event bus của dự án nếu cần nhiều loại sự kiện.

### Bẫy và rủi ro thực tế

- **Sửa danh sách khi đang duyệt:** listener thêm/xoá listener có thể làm {{ConcurrentModificationException}} hoặc bỏ sót/thiếu listener; snapshot hoặc {{CopyOnWriteArrayList}} giảm rủi ro, nhưng vẫn cần hiểu chi phí và ngữ cảnh.
- **Một listener lỗi làm hỏng chuỗi:** nếu không cô lập, listener cuối có thể không được gọi; nếu có tác động phụ (gửi email, ghi kho), có thể để lại trạng thái dở dang. Chọn chính sách: bỏ qua có log, hoặc ném và hủy toàn bộ; không nuốt thầm.
- **Rò rỉ listener:** subject sống lâu (aplikation/service) còn listener ngắn (UI, request) thì listener giữ subject/UI qua tham chiếu mạnh; nếu không remove, bộ nhớ không được thu hồi. Anonymous inner class hay bắt outer this, làm rò rỉ khó thấy. Luôn remove khi đóng/kết thúc, và cân nhắc weak reference nếu lifecycle phức tạp.
- **Luồng:** {{firePropertyChange}} chạy trên luồng gọi; listener chậm làm luồng đổi trạng thái chậm. Với UI, listener phải chạy trên EDT (Event Dispatch Thread, luồng xử lý sự kiện giao diện) hoặc đẩy việc dài ra ngoài; nếu đẩy sang executor, thứ tự/lỗi/transaction thay đổi và bạn phải tự quản lý.
- **Thứ tự không được đảm bảo:** danh sách listener không có bảo đảm thứ tự ổn định; nếu một việc phụ thuộc việc listener khác chạy trước, Observer không phù hợp — dùng pipeline/service có thứ tự rõ.
- **Trạng thái và thời điểm:** event phải nhất quán; nếu listener sửa dữ liệu riêng hoặc gọi DB, có thể tranh chấp với luồng đang cập nhật subject. Xác định ai là nguồn dữ liệu đúng (single source of truth) và khi nào event được phát (trong transaction hay sau commit).
- **Đăng ký trùng:** cùng listener đăng ký nhiều lần có thể gọi nhiều lần; nếu không muốn, dùng set/canonical registration hoặc kiểm tra trùng (lưu ý equals/hashCode của listener).

### Khi nào KHÔNG dùng Observer

- Chỉ một listener và một chiều gọi: gọi trực tiếp method sẽ dễ đọc hơn; Observer thêm danh sách/đăng ký/hoạt động không cần thiết.
- Thứ tự chặt chẽ và cùng một transaction: dùng service/pipeline gọi theo thứ tự rõ, hoặc framework event có cơ chế transaction phù hợp; Observer trong bộ nhớ không bảo đảm thứ tự và không bền vững.
- Cần độ tin cậy xuyên process / sống sót qua restart / phát lại: dùng message broker hoặc outbox (xem Observer vs Kafka), không chỉ listener trong memory.
- Cần chặn/lưu trước khi thay đổi: Observer thường phát sau khi đã thay đổi; nếu cần pre-notification hoặc quyết định công bằng, dùng mô hình khác (command/validation trước khi commit).

### Ví dụ đời thực

Một hệ thống đơn hàng xử lý khoảng 5.000 đơn/giờ, có 12 listener: ghi audit, xóa cache, gửi email, cập nhật dashboard, log hiệu suất... Một batch analytics tự đăng ký listener tạm rồi xoá trong khi đang có luồng cập nhật trạng thái. Triệu chứng: {{ConcurrentModificationException}} xuất hiện, một số sự kiện bị bỏ sót, dashboard trễ vài phút, và log không rõ listener nào gây ra. Xử lý: snapshot danh sách trước khi duyệt, cô lập lỗi từng listener và log có id listener, xoá listener trong finally của batch, và dùng {{CopyOnWriteArrayList}} nếu add/xoá thật sự xuyên luồng. Kết quả đo được: 5.000 đơn/giờ không còn exception, không có sự kiện bị bỏ sót trong cửa sổ 15 phút, và thời gian thêm listener tạm giảm vì có API rõ ràng. Với việc gửi email, vẫn cần idempotent/outbox nếu email là công việc quan trọng, vì Observer trong memory không đảm bảo gửi được khi process chết.

### Trả lời mẫu khi phỏng vấn

"Observer là mẫu một-nhiều: subject giữ danh sách listener và gọi tất cả khi trạng thái đổi; subject không biết listener làm gì. Trong Java, tôi thường tự viết listener interface hoặc dùng PropertyChangeSupport cho thay đổi thuộc tính; Observer/Observable đã deprecated từ Java 9 nên không dùng cho code mới. Ba bẫy tôi luôn nói: snapshot danh sách trước khi duyệt để tránh ConcurrentModificationException khi listener sửa danh sách; cô lập lỗi từng listener và log, vì một listener ném lỗi có thể chặn các listener khác; và remove listener đúng lúc, vì listener giữ tham chiếu mạnh có thể gây rò rỉ. Listener chạy trên luồng gọi nên chậm sẽ chặn subject; nếu cần thread/UI, tôi phải chọn executor/EDT và chấp nhận thay đổi thứ tự/lỗi. Khi có một listener, gọi trực tiếp; khi cần độ tin cậy xuyên process, dùng outbox/broker thay vì chỉ listener trong memory."

### Senior tip: Observer là cơ chế phát sự kiện, không phải cam kết độ tin cậy. Nếu việc phải xảy ra kể cả khi listener chết hoặc process restart, bạn cần outbox/broker; nếu listener chỉ là cập nhật nội bộ chấp nhận mất khi crash, Observer trong bộ nhớ là đủ và rẻ.

### Lỗi hay gặp khi trả lời câu này

- Dùng {{java.util.Observer/Observable}} cho code mới dù đã deprecated.
- Duyệt danh sách gốc trong khi listener thêm/xoá, hoặc snapshot trên ArrayList nhưng vẫn có ghi xuyên luồng không đồng bộ.
- Nuốt lỗi của listener mà không log, khiến người vận hành không biết một việc chưa được thực hiện.
- Không remove listener, hoặc dùng weak reference mà không hiểu vòng đời, gây rò rỉ hoặc listener biến mất đột ngột.
`,
    follow: [
      'PropertyChangeSupport khác gì so với tự viết listener interface, và khi nào nên chọn cái nào?',
      'Nếu listener cần chạy sau khi DB commit, bạn làm gì với Observer trong bộ nhớ? Vì sao không nên phát trong transaction?',
      'Làm sao chứng minh một listener không rò rỉ bộ nhớ sau nhiều lần đăng ký/hủy?',
    ],
    tags: ['Observer', 'listener', 'PropertyChangeListener', 'java.util.Observer', 'event', 'memory leak'],
    refs: [
      { type: 'doc', title: 'PropertyChangeSupport (Java SE API)', url: 'https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/beans/PropertyChangeSupport.html' },
      { type: 'doc', title: 'Observer (Java SE API, deprecated)', url: 'https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/Observer.html' },
      { type: 'article', title: 'Observer Pattern (Refactoring.Guru)', url: 'https://refactoring.guru/design-patterns/observer' },
    ],
  },
  {
    id: 'patterns-016',
    topic: 'patterns',
    level: 'senior',
    q: 'Factory trong Spring: @Bean, FactoryBean, List/Map/ObjectProvider và Abstract Factory khác nhau thế nào? Cách chọn bean theo cấu hình, bẫy trùng kiểu/tên bean, circular dependency, và khi nào KHÔNG cần factory?',
    a: `**Tóm tắt:** Factory (nhà máy) là nhóm mẫu liên quan đến việc tách việc tạo đối tượng khỏi nơi dùng. Factory Method cho phép một lớp/delegate quyết định lớp sản phẩm cụ thể; trong Spring, {{@Bean}} là factory method do container gọi, còn {{FactoryBean}} là một object chuyên làm việc tạo bean và được container hiểu. Abstract Factory tạo một giai đoạn (family) các đối tượng liên quan phải khớp nhau, ví dụ client/serializer/printer cho cùng một cổng thanh toán. Spring cũng có công cụ chọn bean: {{List<T>}} lấy tất cả bean cùng kiểu, {{Map<String, T>}} lấy theo tên bean, {{@Qualifier}}/{{@Primary}} thu hẹp, {{ObjectProvider<T>}} truy cập lười/tùy chọn. Dùng factory khi việc tạo phức tạp, phụ thuộc cấu hình/điều kiện, hoặc cần nhiều sản phẩm khớp nhau; không dùng khi chỉ một sản phẩm đơn giản và constructor/{{new}} là đủ.

### Giải thích thuật ngữ lần đầu

- **Factory method:** method tạo đối tượng, thường được định nghĩa để lớp con/delegate quyết định lớp cụ thể. Mục tiêu là tách "tạo cái gì" khỏi "dùng nó".
- **Abstract Factory:** interface có nhiều method để tạo một giai đoạn các sản phẩm liên quan; mỗi implementation tạo một bộ sản phẩm khớp nhau. Ví dụ cùng một giao diện {{Button}}/{{Checkbox}} cho Windows và Mac, nhưng bạn cần cặp sản phẩm cùng kiểu hệ điều hành.
- **Bean:** object do Spring khởi tạo và quản lý, có tên, scope, phụ thuộc; bạn thường không {{new}} bean application mà khai báo/chọn bean.
- **Container / Spring container:** hệ thống khởi tạo, tiêm phụ thuộc và quản lý vòng đời bean.
- **{{@Bean}}:** annotation trên method trong cấu hình Spring để nói "method này tạo một bean"; container gọi method (thường một lần theo scope) và lưu kết quả.
- **{{FactoryBean<T>}}:** object là nhà máy, container gọi {{getObject()}} để lấy sản phẩm; bản thân FactoryBean cũng là bean. Dùng khi tạo phức tạp hoặc cần một object chuyên tạo bean/proxy.
- **Product family / giai đoạn:** tập sản phẩm liên quan phải dùng chung (client, serializer, policy) để không ghép nhầm bên này với bên kia.
- **{{ObjectProvider<T>}}:** cửa sổ truy cập bean có thể lười (lazy), có thể kiểm tra có/không và unique; hữu ích khi phụ thuộc không bắt buộc hoặc muốn tránh khởi tạo sớm.
- **{{@ConditionalOnProperty}} / {{@Profile}}:** điều kiện khai báo để chỉ tạo bean khi cấu hình/profile khớp; được đánh giá lúc khởi tạo cấu hình, không phải mỗi request.
- **Circular dependency (phụ thuộc vòng):** A cần B để khởi tạo, B cần A; nếu cả hai là singleton, Spring mặc định (từ Boot 2.6) chặn và lỗi lúc khởi tạo thay vì tạo chậm.
- **CGLIB proxy:** kỹ thuật tạo subclass lúc chạy để bọc bean (ví dụ cho {{@Configuration}} và AOP); vì vậy gọi method trong cùng class cấu hình có thể đi qua proxy và trả bean cùng, khác với class config "lite".

### Cơ chế: List<T>, key nghiệp vụ và router

~~~java
public interface PaymentGateway {
    String code();
    ChargeResult charge(ChargeRequest request);
}

@Component
class BankAGateway implements PaymentGateway {
    public String code() { return "bank-a"; }
    public ChargeResult charge(ChargeRequest request) { /* gọi cổng A */ return new ChargeResult(true, "ok"); }
}

@Component
class BankBGateway implements PaymentGateway {
    public String code() { return "bank-b"; }
    public ChargeResult charge(ChargeRequest request) { /* gọi cổng B */ return new ChargeResult(true, "ok"); }
}

@Service
class PaymentRouter {
    private final Map<String, PaymentGateway> byCode;

    PaymentRouter(List<PaymentGateway> gateways) {
        this.byCode = gateways.stream()
            .collect(Collectors.toUnmodifiableMap(PaymentGateway::code, Function.identity()));
    }

    PaymentGateway forCode(String code) {
        PaymentGateway gateway = byCode.get(code);
        if (gateway == null) throw new IllegalArgumentException("Chưa hỗ trợ cổng: " + code);
        return gateway;
    }
}
~~~

Spring tiêm {{List<PaymentGateway>}} gồm mọi bean cùng kiểu; router dựng Map theo key nghiệp vụ {{code()}} (không phải tên bean). {{toUnmodifiableMap}} ném lỗi ngay khi có hai gateway cùng mã, nên lỗi lộ lúc khởi tạo thay vì lặng lẽ ghi đè. Thêm một cổng là thêm một class bean và đăng ký cấu hình; router không sửa. Nếu chọn theo cấu hình, đọc code từ {{@ConfigurationProperties}} rồi gọi {{forCode}}; nếu chọn theo request, truyền code từ đầu vào và validate rõ ràng. Cần quyết định ai validate input: router ném lỗi có kiểm soát, hoặc lớp trước validate danh sách mã hợp lệ.

### FactoryBean khi tạo phức tạp

~~~java
public class BankAProxyFactory implements FactoryBean<PaymentGateway> {
    private final Client client;
    public BankAProxyFactory(Client client) { this.client = client; }

    @Override public PaymentGateway getObject() { return new BankAGateway(client); }
    @Override public Class<?> getObjectType() { return PaymentGateway.class; }
    @Override public boolean isSingleton() { return true; }
}
~~~

Container coi sản phẩm là {{PaymentGateway}} cho mục đích tiêm, nhưng bean có tên là FactoryBean (ví dụ {{bankAProxyFactory}}); muốn lấy chính FactoryBean thì dùng tên có tiền tố {{&}} ({{&bankAProxyFactory}}). {{getObjectType}} giúp container biết kiểu; {{isSingleton}} khai báo phạm vi. FactoryBean hữu ích khi tạo phức tạp, cần proxy/động, hoặc bản thân nhà máy cần là bean. Nhưng với phần lớn {{@Bean}}, method factory đơn giản hơn và dễ đọc; đừng dùng FactoryBean chỉ để "làm factory".

### Abstract Factory cho giai đoạn sản phẩm

~~~java
interface CarrierFamily {
    RateClient rateClient();
    RateCalculator rateCalculator();
    LabelPrinter labelPrinter();
}

class GhnFamily implements CarrierFamily {
    public RateClient rateClient() { return new GhnRateClient(); }
    public RateCalculator rateCalculator() { return new GhnRateCalculator(); }
    public LabelPrinter labelPrinter() { return new GhnLabelPrinter(); }
}
~~~

Mỗi {{CarrierFamily}} trả về bộ sản phẩm cùng một nhà vận chuyển, nên rate calculator không ghép với client của carrier khác. Thêm carrier = implementation mới của {{CarrierFamily}}; thêm một loại sản phẩm vào giai đoạn = đổi interface và mọi implementation, thường là thay đổi lớn hơn. Trong Spring, một {{@Configuration}} có thể dựng {{CarrierFamily}} từ bean riêng của provider, nhưng hãy tránh biến mỗi cấu hình thành một pattern chỉ để cho có; mục tiêu là tính nhất quán và khả năng thay thế.

### Chọn bean trong Spring

- {{List<T>}}: tất cả bean cùng kiểu, thứ tự không được bảo đảm có ý nghĩa nghiệp vụ; nếu cần thứ tự, dùng {{@Order}} hoặc sort rõ ràng.
- {{Map<String, T>}}: tất cả bean cùng kiểu, key là **tên bean**, không phải key nghiệp vụ. Nếu API của bạn nhận mã nghiệp vụ, đừng giả định tên bean trùng mã; tự dựng Map theo {{code()}} như ví dụ trên, hoặc dùng {{@Qualifier}} với tên rõ ràng.
- {{@Qualifier}}: chọn một bean cụ thể; {{@Primary}}: chọn mặc định khi nhiều bean; cả hai đều là quy tắc cấu hình, không thay thế logic chọn theo input.
- {{ObjectProvider<T>}}: truy cập lười/tùy chọn, dùng khi phụ thuộc có thể thiếu hoặc muốn tránh khởi tạo sớm; {{getIfAvailable}}/{{getIfUnique}} giúp kiểm tra, nhưng đừng dùng để che lỗi cấu hình một cách vô hình.
- Điều kiện: {{@ConditionalOnProperty}}/{{@Profile}}/{{@ConditionalOnClass}} đánh giá lúc cấu hình khởi động. Nếu chọn theo request/user, không dùng profile; dùng resolver/strategy sau khi có request.

Một bẫy cấu hình: trong {{@Configuration}} đầy đủ (mặc định có proxy CGLIB), gọi method {{@Bean}} từ method khác trong cùng class thường đi qua proxy và trả bean đã quản lý; trong class config "lite" (chỉ {{@Component}} không {{@Configuration}}), gọi trực tiếp có thể tạo instance mới mỗi lần. Vì vậy hãy tiêm bean qua constructor/parameter thay vì gọi {{@Bean}} method thủ công; nếu cần dùng proxy AOP, hiểu rõ cơ chế trước.

### Bẫy và rủi ro thực tế

- **Nhiều bean cùng kiểu:** {{NoUniqueBeanDefinitionException}} khi tiêm {{T}} mà không {{@Qualifier}}/{{@Primary}}; hoặc {{List<T>}} nhận tất cả và logic chọn sai. Đặt quy tắc rõ: mặc định {{@Primary}}, chọn theo code qua router, hoặc nhận danh sách và validate.
- **Tên bean trùng/đổi:** bean tên là định danh cấu hình; đổi tên có thể vỡ {{Map<String, T>}} hoặc {{@Qualifier}}. Nếu cần ổn định, dùng key nghiệp vụ riêng.
- **Circular dependency:** Spring Boot 2.6+ mặc định chặn vòng phụ thuộc singleton; lỗi lúc khởi tạo. Cách đúng là tách trách nhiệm/điều chỉnh phụ thuộc, hoặc {{@Lazy}}/break cycle khi thực sự cần; đừng dùng {{@Lazy}} để che lỗi thiết kế hàng loạt.
- **FactoryBean vs @Bean:** nhầm kiểu/tên, hoặc tưởng FactoryBean chính là sản phẩm; product và factory có tên khác nhau. Ghi rõ trong tài liệu và test kiểu tiêm.
- **Điều kiện theo request:** dùng profile/conditional để chọn theo request là sai; điều kiện lúc khởi tạo không biết request. Dùng resolver/strategy, và kiểm tra cấu hình ở khởi động.
- **Tạo bằng {{new}} trong factory:** nếu factory tự {{new}} sản phẩm, phụ thuộc hạ tầng không được tiêm; hãy tiêm dependencies vào factory/config hoặc dùng {{@Bean}} method nhận tham số.
- **Singleton và trạng thái:** bean mặc định singleton; object tạo ra phải an toàn khi dùng đồng thời nếu giữ trạng thái. Nếu sản phẩm stateful, dùng scope phù hợp hoặc tạo theo yêu cầu, và hiểu chi phí.

### Khi nào KHÔNG cần factory

- Một sản phẩm, một implementation, không cấu hình/điều kiện: constructor/injection là đủ; thêm factory chỉ để {{new}}.
- Việc tạo đơn giản và không có lựa chọn: {{new}} tại nơi dùng hoặc constructor tiêm là rõ ràng hơn.
- Factory chỉ giấu một dòng {{new}} trong một chỗ: không giảm số chỗ phải sửa, tăng file/lớp.
- Abstract Factory khi chỉ có một giai đoạn và không có kế hoạch thay thế: một factory/bean nhóm đủ dùng; tránh interface + nhiều implementation cho một trường hợp.

### Ví dụ đời thực

Một nền tảng thanh toán có 3 cổng (bank-a, bank-b, bank-c), khoảng 120.000 giao dịch/ngày. Ban đầu dùng {{Map<String, PaymentGateway>}} tên bean, nhưng một bean được đổi tên trong refactor và runtime không tìm thấy cổng, gây lỗi 500 trên một phần giao dịch. Xử lý: dùng {{code()}} nghiệp vụ để dựng Map và fail fast khi trùng; thêm kiểm tra khởi động rằng cấu hình mặc định tồn tại và không có mã trống; test cho trường hợp thiếu cổng và trùng mã. Kết quả: thêm cổng thứ tư từ 3 ngày xuống khoảng 4 giờ (một class + cấu hình + test), và lỗi cấu hình lộ lúc khởi động thay vì 500 trên production. Đo thêm: thời gian onboarding người mới thêm provider giảm vì quy tắc "một class + code + cấu hình" rõ.

### Trả lời mẫu khi phỏng vấn

"Factory trong Spring có nhiều mức. {{@Bean}} là factory method do container gọi; {{FactoryBean}} là object nhà máy, cần khi tạo phức tạp hoặc cần proxy, và phải nhớ bean đó là FactoryBean còn sản phẩm là kiểu tiêm. Với nhiều implementation, tôi dùng {{List<T>}} hoặc tự dựng Map theo key nghiệp vụ; {{Map<String, T>}} mặc định key là tên bean nên không dùng trực tiếp nếu API dùng mã nghiệp vụ. {{@Qualifier}}/{{@Primary}} chọn bean, còn {{ObjectProvider}} cho truy cập lười/tùy chọn; profile/conditional chỉ cho cấu hình lúc khởi tạo, không chọn theo request. Abstract Factory dùng khi cần bộ sản phẩm khớp nhau, ví dụ client/calculator/printer cho cùng carrier; thêm carrier là implementation mới, thêm loại sản phẩm là sửa interface và mọi factory. Tôi không dùng factory khi chỉ một sản phẩm đơn giản và constructor là đủ; tôi cũng tránh circular dependency bằng cách tách trách nhiệm, không dùng {{@Lazy}} che lỗi."

### Senior tip: Trong Spring, Map<String, T> là bản đồ theo tên bean, không theo key nghiệp vụ. Nếu public API nhận mã nghiệp vụ, hãy có một hàm key/router rõ ràng và fail fast khi trùng hoặc thiếu, thay vì phụ thuộc tên bean nội bộ.

### Lỗi hay gặp khi trả lời câu này

- Nhầm Map<String, T> theo bean name với key nghiệp vụ, hoặc dùng tên bean cho mã công khai.
- Không fail fast khi trùng key/thiếu bean, để lỗi lộ ra lúc chạy dưới dạng 500 khó trace.
- Dùng profile/conditional để chọn theo request/user, trong khi điều kiện chỉ đánh giá lúc khởi tạo.
- Dùng FactoryBean/@Bean lẫn lộn, hoặc factory tự new bỏ qua tiêm phụ thuộc.
`,
    follow: [
      'Vì sao Map<String, T> trong Spring dùng tên bean làm key, và khi nào nên tự dựng Map theo key nghiệp vụ?',
      'Abstract Factory khó thêm loại sản phẩm mới vì sao? So sánh với việc thêm một implementation factory mới.',
      'Circular dependency trong singleton xử lý thế nào, và tại sao không nên dùng @Lazy như giải pháp mặc định?',
    ],
    tags: ['Factory', 'FactoryBean', 'Spring bean', 'Abstract Factory', 'dependency injection', 'configuration'],
    refs: [
      { type: 'article', title: 'Factory Method Pattern (Refactoring.Guru)', url: 'https://refactoring.guru/design-patterns/factory-method' },
      { type: 'article', title: 'Abstract Factory Pattern (Refactoring.Guru)', url: 'https://refactoring.guru/design-patterns/abstract-factory' },
      { type: 'doc', title: 'Spring Framework Reference: Beans', url: 'https://docs.spring.io/spring-framework/reference/' },
    ],
  },
);

(window.QUESTIONS = window.QUESTIONS || []).push(
  {
    id: 'patterns-017',
    topic: 'patterns',
    level: 'senior',
    q: 'Builder trong Spring thực tế: WebClient/RestClient builder, builder tự viết cho đối tượng cấu hình phức tạp, validation ở build(), bất biến, bẫy Lombok/thread safety, và khi nào KHÔNG dùng Builder?',
    a: `**Tóm tắt:** Builder tách việc dựng một đối tượng phức tạp (nhiều tham số, tùy chọn, mặc định, kiểm tra chéo) khỏi việc dùng đối tượng; API thường là chuỗi method đặt tên có thể gọi nhiều lần rồi build() tạo đối tượng cuối cùng bất biến. Trong Spring có builder sẵn ({{WebClient.builder()}}, {{RestClient.builder()}}, {{SpringApplicationBuilder}}, {{MockMvcBuilders}}) và cũng nên tự viết builder cho cấu hình/đối tượng nghiệp vụ khi cần đặt tên, mặc định, validation. Builder hợp khi nhiều tham số tùy chọn hoặc construction phức tạp; không hợp khi chỉ 2 tham số bắt buộc (constructor/record) hoặc dữ liệu thuần ít trường. Bẫy: builder mutable không thread-safe, build() phải validate, builder không phải entity JPA, và {{@ConfigurationProperties}} không tự gọi builder bạn viết.

### Giải thích thuật ngữ lần đầu

- **Builder:** đối tượng hỗ trợ dựng đối tượng cuối cùng theo từng bước, thường có method đặt tên và một method {{build()}}. Ví dụ đời thường: đơn hàng có nhiều tuỳ chọn (giao nhanh, bảo hiểm, ghi chú); bạn chọn từng mục rồi mới "đóng đơn", thay vì điền một bảng 15 ô không rõ nào là gì.
- **Fluent API (API trơn tru):** chuỗi method nối nhau đọc như câu, ví dụ {{builder.max(3).delay(200).build()}}; mỗi method trả về builder để gọi tiếp.
- **build():** phương thức cuối cùng kiểm tra điều kiện hợp lệ và tạo đối tượng thật; đây là chỗ nên có validation đầy đủ, vì lúc này đã có toàn bộ giá trị.
- **Immutable (bất biến):** đối tượng không sửa trường sau khi tạo; mọi field là final, không setter. Bất biến giúp an toàn khi chia sẻ giữa luồng và dễ hiểu.
- **Defensive copy (bản sao phòng thủ):** khi đối tượng chứa collection/mutable field, sao chép khi vào và khi ra để người bên ngoài không sửa dữ liệu bên trong; nếu không, tính bất biến có thể bị vỡ.
- **Lombok {{@Builder}}:** plugin/processor sinh code builder tự động; tiện nhưng cần hiểu constructor, default và validation mà nó sinh/không sinh.
- **{{@ConfigurationProperties}}:** annotation gắn nhóm cấu hình vào class/record; Spring binder map giá trị cấu hình vào đối tượng, không mặc định gọi builder bạn tự viết.
- **Constructor binding / record:** cách Spring bind cấu hình qua constructor hoặc record (thường single constructor), hữu ích cho dữ liệu bất biến; setter binding dùng setter. Cách nào phù hợp tùy phiên bản và cấu hình; cần kiểm tra tài liệu đúng phiên bản.
- **Singleton / thread safety:** bean mặc định singleton (một instance dùng chung); builder thường mutable và không an toàn luồng nếu bị chia sẻ.

### Cơ chế: builder sẵn trong Spring

~~~java
WebClient client = WebClient.builder()
    .baseUrl("https://api.example.com")
    .defaultHeader(HttpHeaders.ACCEPT, MediaType.APPLICATION_JSON_VALUE)
    .build();
~~~

{{WebClient.Builder}} là builder mutable; các method cấu hình trả về builder để nối, {{build()}} tạo một {{WebClient}} bất biến để dùng. Cùng mô hình có {{RestClient.builder()}}, {{SpringApplicationBuilder}} cho khởi tạo ứng dụng, và {{MockMvcBuilders}} cho test MVC; chúng cho phép đặt nhiều tuỳ chọn có tên thay vì constructor dài. Đọc code builder: biết tuỳ chọn nào đang đặt, mặc định là gì, và khi nào {{build()}} được gọi; tránh builder dùng chung xuyên suốt ứng dụng nếu mục đích cấu hình khác nhau, vì builder có thể bị sửa giữa chừng.

### Builder tự viết cho đối tượng cấu hình phức tạp

~~~java
record RetryPolicy(int maxAttempts, Duration initialDelay, double multiplier, Duration timeout) {
    static Builder builder(int maxAttempts) {
        return new Builder(maxAttempts);
    }

    static final class Builder {
        private final int maxAttempts;
        private Duration initialDelay = Duration.ofMillis(200);
        private double multiplier = 2.0;
        private Duration timeout = Duration.ofSeconds(2);

        Builder(int maxAttempts) {
            this.maxAttempts = maxAttempts;
        }

        Builder initialDelay(Duration value) {
            this.initialDelay = value;
            return this;
        }

        Builder multiplier(double value) {
            this.multiplier = value;
            return this;
        }

        Builder timeout(Duration value) {
            this.timeout = value;
            return this;
        }

        RetryPolicy build() {
            if (maxAttempts < 1) throw new IllegalArgumentException("maxAttempts phải >= 1");
            if (multiplier < 1.0) throw new IllegalArgumentException("multiplier phải >= 1");
            if (initialDelay.isNegative() || timeout.isNegative()) {
                throw new IllegalArgumentException("thời gian không được âm");
            }
            return new RetryPolicy(maxAttempts, initialDelay, multiplier, timeout);
        }
    }
}
~~~

Tham số bắt buộc {{maxAttempts}} nằm trong factory {{builder(int)}}; tham số tùy chọn có mặc định hợp lý. {{build()}} kiểm tra chéo và rỗng, rồi tạo record bất biến. Nếu một trường là collection, hãy copy khi vào builder/khi build (ví dụ {{List.copyOf}}) để object kết quả không bị thay đổi qua builder hoặc caller. Kiểm tra hợp lệ nên đặt ở {{build()}} (hoặc compact constructor của record) chứ không rải trong từng setter; setter chỉ gán, tránh logic nặng làm chuỗi builder khó đọc.

Trong Spring, bạn thường bind cấu hình rồi mới dựng object:

~~~java
@Bean
RetryPolicy retryPolicy(RetryProperties props) {
    return RetryPolicy.builder(props.maxAttempts())
        .initialDelay(props.initialDelay())
        .multiplier(props.multiplier())
        .timeout(props.timeout())
        .build();
}
~~~

{{@ConfigurationProperties}} / record binding nhận giá trị cấu hình; {{@Bean}} method ghép chúng thành {{RetryPolicy}} bằng builder. Spring không tự gọi builder bạn viết, nên nếu bạn muốn builder là điểm duy nhất dựng đối tượng, hãy dùng {{@Bean}} hoặc factory method rõ ràng.

### Lombok và giới hạn

{{@Builder}} sinh builder từ constructor (thường all-args) và có thể dùng {{@Builder.Default}} cho giá trị mặc định; nó không tự chạy validation business. Nếu cần logic ở bước build, dùng constructor/compact constructor hoặc custom builder; Lombok có các biến thể (ví dụ {{@Builder.CustomBuilder}} trong các phiên bản gần đây) nhưng cần kiểm tra phiên bản Lombok đang dùng và biên dịch thật. Với class nhiều constructor, {{@Builder}} có thể mơ hồ; hãy đặt rõ constructor/all-args và test biên dịch. Với record, compact constructor vẫn là chỗ validate; hỗ trợ Lombok trên record phụ thuộc phiên bản, nên đừng giả định mà không biên dịch. Với kế thừa, {{@SuperBuilder}} thường phù hợp hơn {{@Builder}}, nhưng làm phức tạp mô hình; chỉ dùng khi thật cần.

### Bẫy và rủi ro thực tế

- **Builder mutable, không thread-safe:** builder thường là object thay đổi; đừng lưu trong bean singleton/static và dùng chung cho nhiều luồng. Tạo builder mới cho mỗi đối tượng; nếu builder được build ra object immutable, các object đã build không bị ảnh hưởng, nhưng builder vẫn giữ giá trị cuối.
- **Thiếu tham số bắt buộc:** nếu mọi trường đều qua method optional, quên một trường bắt buộc có thể vô tình dùng mặc định hoặc chỉ lỗi lúc build. Đưa bắt buộc vào factory/constructor của builder, hoặc validate rõ trong build với thông báo tốt.
- **Validation rải rác:** setter kiểm tra chéo thì chuỗi builder có thể chưa đủ dữ liệu; build() là nơi tổng hợp. Nhưng validation đơn giản ở setter cũng chấp nhận được nếu nó chỉ kiểm giá trị đơn; chọn một nơi rõ ràng.
- **Collection/mutable field:** builder giữ collection và object kết quả dùng chung có thể bị sửa; copy defensively, hoặc chỉ nhận immutable collection. Cũng cẩn thận với array (copy) và bản thân builder.
- **JPA entity:** entity thường cần constructor no-arg, có setter/mutate và bị proxy/serialization; builder không phù hợp cho entity. Dùng builder cho DTO/value object/cấu hình, không dùng để thay vòng đời entity.
- **{{@ConfigurationProperties}} không dùng builder bạn viết:** binder map vào constructor/record/setter; nếu cần builder, hãy dựng trong {{@Bean}} từ properties đã bind, đừng kỳ vọng binder gọi builder.
- **Builder thay logic nghiệp vụ:** builder là construction, không chứa quy tắc nghiệp vụ nặng; nếu builder phình to vì nhiều rule, tách validation/domain service. Builder cũng không thay thế DI cho phụ thuộc hạ tầng; hãy tiêm dependencies vào bean/config.
- **Over-engineering:** builder cho 2 tham số bắt buộc hoặc dữ liệu ít trường thêm class/lớp lồng mà không giảm độ phức tạp; constructor/record thường rõ hơn.

### Khi nào KHÔNG dùng Builder

- 2–3 tham số đều bắt buộc và không tùy chọn: constructor (hoặc record) đủ, đọc là hiểu.
- Dữ liệu thuần, tất cả trường bắt buộc, ít trường: record là lựa chọn gọn; builder thêm lớp.
- Construction đơn giản, không mặc định/kiểm tra chéo: constructor hoặc static factory.
- Chỉ một tuỳ chọn duy nhất: builder là quá tay; constructor/overload hoặc record với default nếu ngôn ngữ hỗ trợ.
- Builder dùng để thêm tính năng nghiệp vụ/state: dùng service/domain object; builder chỉ dựng, không quyết định nghiệp vụ.

### Ví dụ đời thực

Một dịch vụ có 8 client HTTP dùng chung chính sách retry/timeout. Ban đầu cấu hình từng client bằng constructor dài, người mới phải mở class để biết tham số nào là mặc định; một lần cấu hình sai {{multiplier}} nhỏ hơn 1 làm delay tăng vô hạn trên staging. Xử lý: dùng {{RetryPolicy}} với builder (bắt buộc {{maxAttempts}}, mặc định delay/multiplier/timeout), validate trong build, và bind cấu hình qua {{@ConfigurationProperties}}; thêm test cho giá trị hợp lệ và lỗi (multiplier < 1, delay âm). Kết quả: 8 client dùng chung một kiểu cấu hình rõ ràng, lỗi cấu hình bị chặn lúc khởi động/staging thay vì treo production, thời gian đọc một chỗ cấu hình giảm từ mở nhiều constructor xuống đọc chuỗi builder. Đo thêm: số lần sửa mặc định không phải sửa call site giảm, và test validation chạy nhanh.

### Trả lời mẫu khi phỏng vấn

"Builder tách dựng đối tượng phức tạp khỏi việc dùng: chuỗi method đặt tên, mặc định, rồi build() kiểm tra và tạo đối tượng bất biến. Spring có builder sẵn như WebClient.builder/RestClient.builder; tôi tự viết builder cho cấu hình nhiều tuỳ chọn, ví dụ RetryPolicy với maxAttempts bắt buộc và delay/multiplier/timeout có mặc định, validate ở build(). Tôi dùng builder khi nhiều tham số tùy chọn hoặc construction phức tạp; với 2 tham số bắt buộc hoặc dữ liệu thuần ít trường, constructor/record thường gọn hơn. Bẫy tôi chú ý: builder mutable không thread-safe nên không chia sẻ trong singleton; collection cần defensive copy; builder không phù hợp entity JPA; và @ConfigurationProperties không tự gọi builder, nên ghép trong @Bean. Với Lombok, tôi kiểm tra constructor/default/version và vẫn để validation ở nơi rõ ràng. Tôi cũng luôn test build() với giá trị không hợp lệ để bắt lỗi sớm, và không chia sẻ builder instance giữa các luồng."

### Senior tip: Builder là công cụ dựng, không phải nơi viết logic nghiệp vụ; validation nên tập trung ở build() (hoặc compact constructor), sản phẩm bất biến, và collection được copy. Nếu builder có nhiều hơn vài tham số đều bắt buộc, hãy hỏi lại: constructor/record có thể gọn hơn không?

### Lỗi hay gặp khi trả lời câu này

- Dùng builder cho 2 tham số bắt buộc, thêm class lồng và build mà không giảm độ phức tạp.
- Quên validate trong build, để tham số sai lỗi lúc chạy sâu hoặc mặc định vô tình.
- Cho builder singleton/mutable dùng chung giữa luồng, gây lỗi race.
- Kỳ vọng @ConfigurationProperties tự gọi builder, hoặc dùng builder cho entity JPA.
`,
    follow: [
      'Builder và record khác nhau ở đâu khi cả hai đều bất biến? Khi nào dùng cái nào?',
      'Với Lombok @Builder, bạn đặt validation ở đâu và làm sao đảm bảo không ai bỏ qua?',
      'WebClient.Builder dùng chung có nguy hiểm không? Bạn kiểm soát đời sống builder/client thế nào?',
    ],
    tags: ['Builder', 'builder pattern', 'Spring', 'WebClient', 'immutable', 'validation', 'Lombok'],
    refs: [
      { type: 'article', title: 'Builder Pattern (Refactoring.Guru)', url: 'https://refactoring.guru/design-patterns/builder' },
      { type: 'doc', title: 'Records (The Java Tutorials, Oracle)', url: 'https://docs.oracle.com/javase/tutorial/java/data/records.html' },
      { type: 'doc', title: 'Spring Framework Reference', url: 'https://docs.spring.io/spring-framework/reference/' },
    ],
  },
  {
    id: 'patterns-018',
    topic: 'patterns',
    level: 'lead',
    q: 'Khi nào KHÔNG nên dùng design pattern? Bạn trả lời thế nào khi phỏng vấn viên hỏi "dùng pattern nào cho bài toán này", và cách nào đo pattern có đáng giá?',
    a: `**Tóm tắt:** Pattern là tên gọi của một giải pháp đã trừu tượng hóa cho một bài toán lặp lại, không phải mục tiêu hoặc điểm cộng. Không dùng khi chưa có bài toán cụ thể, khi chỉ một hiện thực/không có kế hoạch thay đổi, khi tập loại đóng kín và thêm loại cần deploy lại, khi logic ngắn ổn định, hoặc khi chi phí đọc/giữ/test vượt lợi ích. Cách trả lời phỏng vấn tốt: nêu vấn đề và ai thay đổi, chỉ ra đau cụ thể, đề xuất đơn giản nhất trước, rồi chỉ khi pattern giải quyết được đau nêu tên và chi phí; luôn nói điều gì khiến bạn không dùng và cách đo/rà soát.

### Giải thích thuật ngữ lần đầu

- **Design pattern:** giải pháp điển hình cho một lớp bài toán lặp lại, được mô tả bằng tên, cấu trúc và vai trò (ví dụ Strategy, Observer). Nó là công cụ truyền đạt, không phải quy tắc bắt buộc.
- **Problem / recurring:** bài toán lặp lại có điều kiện và biến thể rõ ràng; nếu chỉ xảy ra một lần, pattern thường không mua gì.
- **Abstraction (trừu tượng hóa):** lớp vỏ che chi tiết, cho phép thay thế/đọc dễ hơn; abstraction tốt khi che được phức tạp thật, xấu khi thêm lớp cho thứ đã đơn giản (abstraction nông làm tăng phức tạp).
- **Indirection (đường gián tiếp):** thêm một lớp/lời gọi giữa người gọi và việc thực hiện; đôi khi cần (thay thế, test, chọn theo cấu hình), đôi khi chỉ làm code xa hơn.
- **Cost of change (chi phí thay đổi):** số file/chỗ sửa, số test phải chạy, rủi ro regression khi thêm/sửa một thứ. Đây là thước đo thực dụng hơn "số pattern".
- **Cognitive complexity (độ phức tạp nhận thức):** mức trí nhớ làm việc người đọc cần; thêm lớp/lệnh gọi có thể tăng nó dù số dòng ít.
- **YAGNI / Rule of Three:** nguyên tắc không xây cho tương lai chưa chắc; tách abstraction khi đã thấy lặp thật (thường lần thứ ba). Ở đây tôi dùng nó để quyết định từng lần.
- **Anti-pattern:** giải pháp trông hợp lý nhưng thường gây hại (ví dụ dùng pattern để tránh quyết định, singleton như global state). Anti-pattern không phải bằng chứng pattern xấu; đó là dùng sai.

### Cây quyết định: có nên thêm pattern?

~~~flow
title: Có nên dùng pattern hay không
dir: TB
start[Có bài toán và biến thể thật?]
one[Chỉ một hiện thực?]
closed[Tập đóng kín, biết hết?]
short[Logic ngắn, ổn định?]
pattern[Pattern có biến thể và chi phí?]
simple[Viết thẳng: constructor/switch/enum]
start -> one
one -> simple: Có
one -> closed: Không
closed -> simple: Có
closed -> pattern: Không, thêm thường xuyên
one -> short: Không
short -> simple: Có
short -> pattern: Không, đã đau thật
pattern -> start: Ghi lại lý do, chi phí, điều kiện rút
~~~

Đọc cây này theo thứ tự: câu hỏi đầu tiên là "biến thể thật là gì và ai thay đổi?". Nếu chỉ một hiện thực và không có kế hoạch, pattern thường chỉ thêm đường gián tiếp. Nếu tập loại đóng kín và thêm loại cần deploy lại, enum/switch có thể là câu trả lời tốt hơn; Strategy chỉ thắng khi thêm/sửa là việc thường xuyên và cần test độc lập. Nếu logic ngắn/ổn định, viết thẳng. Pattern chỉ được đưa ra khi có biến thể cụ thể và bạn nêu được chi phí + điều kiện rút.

### Ví dụ dùng sai (và cách sửa)

- **Decorator để làm DI/mocking:** nếu mục tiêu là tiêm phụ thuộc hoặc thay thế trong test, dùng DI/test double; decorator bọc hành vi, không phải cơ chế tiêm.
- **Observer cho một lần gọi đồng bộ, một listener:** gọi trực tiếp method; Observer thêm danh sách/đăng ký/hoạt động không cần.
- **Template Method cho thuật toán đổi theo lựa chọn người dùng/cấu hình lúc chạy:** dùng Strategy (composition, đổi được) hoặc chọn cụ thể; template gắn biến thể với lớp.
- **Factory cho một sản phẩm, một implementation, không cấu hình:** constructor/injection; factory chỉ để {{new}} là đường gián tiếp.
- **Builder cho 2 tham số bắt buộc:** constructor/record; builder shine với nhiều tuỳ chọn/mặc định/validation.
- **Strategy cho 2–3 giá trị đóng kín, ít đổi:** enum/switch (xem patterns-004); Strategy khi thêm loại thường xuyên/phức tạp/cần tiêm dependency.
- **Adapter khi có thể sửa API thật:** sửa biên giới/nhà cung cấp; adapter hợp khi tích hợp legacy/ngoài không sửa được.
- **Facade chỉ pass-through:** bỏ lớp rỗng; facade khi gom nhiều phụ thuộc/đơn giản hóa API cho người dùng.
- **Abstract Factory khi chỉ một giai đoạn:** một factory/bean nhóm đủ; interface + nhiều implementation chưa có nhu cầu.
- **Singleton như global state:** dùng DI/scope phù hợp; singleton là phạm vi lớp, không phải lời khuyên về dữ liệu toàn cục.
- **Kế thừa để tái sử dụng code:** composition/helper (xem patterns-007); kế thừa khi quan hệ là-một đúng và ổn định.

Đây không phải danh sách pattern xấu; đó là danh sách mục đích dùng sai. Cùng một pattern có thể đúng trong một ngữ cảnh và thừa trong ngữ cảnh khác.

### Cách trả lời phỏng vấn: bài toán trước, pattern sau

Khi được hỏi "Bạn sẽ dùng pattern nào cho X?", đừng mở bằng tên pattern. Dùng năm bước:

1. **Nêu bài toán và biến thể:** hiện có gì, ai/sẽ ai thêm hoặc sửa, tần suất, hệ quả nếu sai. Ví dụ "hiện 1 cổng thanh toán; dự kiến 2-3 cổng, chọn theo cấu hình; cần test độc lập từng cổng".
2. **Chỉ ra đau cụ thể:** nếu viết if/else, thêm cổng phải sửa mấy chỗ, test mấy case, rủi ro regression; nếu không đau, nói không cần abstraction.
3. **Đề xuất đơn giản nhất trước:** class cụ thể/constructor/switch/enum; chỉ thêm interface/factory khi bước 1-2 tạo ra nhu cầu đo được.
4. **Nêu pattern và chi phí:** pattern nào, biến thể nào, thêm lớp/file/test nào, điều kiện rút. Ví dụ "tách interface PaymentGateway + bean, router theo code; thêm cổng là một class + cấu hình; nếu chỉ 2-3 đóng kín và ít đổi, tôi có thể dùng enum/switch".
5. **Nêu cách đo/rà soát:** thời gian thêm provider, số test, lỗi production, onboarding; ADR/ghi chú lý do và điều kiện xem xét lại.

Ví dụ trả lời ngắn: "Tôi không mở bằng pattern. Hiện một cổng, logic một chỗ, test được, nên tôi viết trực tiếp. Khi có thứ hai cổng và logic khác biệt đủ lớn, tôi tách interface và cho Spring tiêm hai bean, chọn theo cấu hình; nếu chỉ hai phương án đóng kín và ít đổi, enum/switch có thể đủ. Strategy/interface đáng khi thêm/sửa cổng là việc thường xuyên và cần test độc lập; chi phí là thêm lớp/file và điều kiện rút nếu không dùng."

### Đo pattern có đáng giá

- **Số file/chỗ sửa cho một thay đổi điển hình:** thêm một loại mới phải sửa bao nhiêu file/test? Nếu pattern không giảm, nó có thể chỉ tái cấu trúc.
- **Số test phải chạy/thời gian test:** abstraction có thể làm test nặng hơn nếu nhiều mock/lớp gián tiếp; test đơn vị của strategy nên nhanh.
- **Thời gian onboarding:** người mới mới đọc luồng/pattern mất bao lâu; abstraction chỉ tác giả hiểu là dấu hiệu xấu.
- **Tần suất và chiều biến đổi:** biến thể thật thêm/sửa bao nhiêu lần/năm; nếu không có, Rule of Three/YAGNI.
- **Lỗi production/regression:** pattern có che lỗi hay tạo lỗi mới (thứ tự, null, trạng thái); đo incident.
- **Đọc/debug:** số lớp/lời gọi khi lỗi; stack trace dài có thực sự giúp?

Dùng số đo như điểm bàn luận, không phải KPI cá nhân. ADR (biên bản quyết định kiến trúc) một trang: bối cảnh, quyết định, hệ quả, phương án đã loại, điều kiện xem xét lại; với pattern cho cả hệ thống, yêu cầu ADR và review có câu hỏi "nếu bỏ abstraction này, test nào đỏ/file nào phải sửa thêm?".

### Vai trò lead: quy ước, không phải ép pattern

- Đặt quy ước ngắn trong hướng dẫn code: mặc định viết thẳng; pattern khi có trục biến đổi thật và ít nhất một trường hợp thứ hai (Rule of Three) hoặc yêu cầu nghiệp vụ rõ; ADR cho quyết định xuyên module.
- Review hỏi bài toán/chi phí, không hỏi "có pattern chưa"; comment chặn chỉ khi lỗi/rủi ro thật, không khi thiếu pattern.
- Đo onboarding và chi phí thay đổi; nếu số file cho một tính năng CRUD tăng vô hạn hoặc team không ai giải thích luồng, đó là tín hiệu rà soát/refactor, không phải bằng chứng phải thêm pattern.
- Chấp nhận cực đoan ngược lại: thiếu abstraction cũng gây hại khi lặp thật và sửa nhiều chỗ; mục tiêu là cân bằng, không "pattern cho đủ" hay "không pattern cho đủ".

### Trả lời mẫu khi phỏng vấn

"Tôi không dùng pattern làm đích. Pattern chỉ đáng khi có bài toán lặp lại, biến thể thật, và chi phí đọc/giữ/test thấp hơn chi phí thay đổi. Nếu chưa có bài toán hoặc chỉ một hiện thực, tôi viết thẳng. Nếu tập loại đóng kín và thêm loại cần deploy lại, enum/switch thường đủ; Strategy chỉ thắng khi thêm/sửa thường xuyên và cần test độc lập. Khi được hỏi 'dùng pattern nào', tôi nêu vấn đề, ai thay đổi, đau cụ thể, đề xuất đơn giản nhất, rồi mới nêu pattern và chi phí; tôi cũng nói điều kiện rút và cách đo (số file/test, onboarding, lỗi production). Tôi từng thấy thêm interface cho một implementation duy nhất làm code xa hơn; tôi bỏ nó khi không còn biến thể. Ngược lại, lặp thật ba lần hoặc thêm provider thường xuyên thì abstraction trả giá. Tôi luôn ghi lại lý do chọn hoặc không chọn pattern trong ADR để team sau này hiểu và biết khi nào nên rút."

### Senior tip: Khi được hỏi "dùng pattern nào", trả lời bài toán trước, pattern sau, và nói rõ điều gì khiến bạn không dùng. Câu trả lời có điều kiện rút và chỉ số đo đáng tin hơn một danh sách pattern thuộc lòng.

### Lỗi hay gặp khi trả lời câu này

- Đưa danh sách pattern như câu trả lời, không nêu bài toán/biến thể/chi phí.
- Dùng pattern để tránh quyết định khó hoặc "phòng cho mọi tương lai" (YAGNI bị bỏ).
- Coi mọi if/else là lỗi; 2–3 nhánh đóng kín, ít đổi, không cần Strategy.
- Không nói điều kiện rút/ADR hoặc không đo chi phí, nên pattern trở thành sở thích thay vì quyết định.
`,
    follow: [
      'Bạn xử lý thế nào khi một senior kiên quyết thêm pattern "cho đúng chuẩn" dù chưa có yêu cầu thật?',
      'ADR cho pattern nên dài bao nhiêu, và ai phê duyệt? Khi nào nên rà lại/ bỏ?',
      'Làm sao phân biệt "thiếu abstraction" và "over-engineering" bằng số đo, không phải cảm tính?',
    ],
    tags: ['over-engineering', 'design pattern', 'YAGNI', 'decision', 'ADR', 'lead'],
    refs: [
      { type: 'article', title: 'Design Patterns Catalog (Refactoring.Guru)', url: 'https://refactoring.guru/design-patterns' },
      { type: 'article', title: 'Yagni (Martin Fowler)', url: 'https://www.martinfowler.com/bliki/Yagni.html' },
      { type: 'article', title: 'TechnicalDebt (Martin Fowler)', url: 'https://martinfowler.com/bliki/TechnicalDebt.html' },
    ],
  },
);

(window.QUESTIONS = window.QUESTIONS || []).push(
  {
    id: 'patterns-019',
    topic: 'patterns',
    level: 'senior',
    q: 'Abstract Factory, Factory Method và Builder khác nhau thế nào? Khi nào chọn mỗi mẫu, thêm biến thể/new sản phẩm khó ở đâu, và cho ví dụ trong cùng một hệ thống (ví dụ carrier/payment/export)?',
    a: `**Tóm tắt:** Factory Method tạo một sản phẩm, lớp con/delegate quyết định lớp cụ thể; Abstract Factory tạo một giai đoạn (family) nhiều sản phẩm liên quan phải khớp nhau, mỗi implementation factory là một bộ; Builder tách dựng một đối tượng phức tạp (nhiều bước/tham số tùy chọn, validation/mặc định) khỏi việc dùng đối tượng. Chọn theo "bao nhiêu sản phẩm, bao nhiêu lựa chọn, ai dựng": một sản phẩm -> Factory Method; nhiều sản phẩm phải khớp -> Abstract Factory; một đối tượng nhiều lựa chọn/tùy chọn -> Builder. Thêm biến thể: Factory Method thêm subclass; Abstract Factory thêm factory mới cho giai đoạn nhưng thêm loại sản phẩm là sửa interface và mọi factory; Builder thêm tham số tùy chọn thường dễ, đổi cấu trúc đối tượng có thể ảnh hưởng build/validation. Đừng dùng pattern chỉ để "có pattern"; Spring @Bean/config/builder sẵn thường đủ.

### Giải thích thuật ngữ lần đầu

- **Factory Method:** method tạo sản phẩm, lớp con/delegate quyết định lớp cụ thể. Mục tiêu là tách "tạo cái gì" khỏi "dùng nó"; thường một sản phẩm, nhiều biến thể.
- **Abstract Factory:** interface có nhiều method tạo một giai đoạn các sản phẩm liên quan; mỗi implementation factory là một bộ sản phẩm khớp nhau. Mục tiêu là nhất quán giữa các sản phẩm, không chỉ tạo một cái.
- **Builder:** đối tượng dựng một đối tượng phức tạp theo bước/tuỳ chọn, có {{build()}} kiểm tra và tạo kết quả. Mục tiêu là construction dễ đọc/kiểm soát, không phải tạo một giai đoạn sản phẩm.
- **Product:** đối tượng được tạo, ví dụ reader, button, request. **ConcreteCreator/ConcreteFactory:** lớp/implementation quyết định hoặc tạo product cụ thể. **Director:** lớp điều phối các bước dựng (Builder có thể không cần director riêng trong Java fluent).
- **Product family / giai đoạn:** tập sản phẩm phải dùng chung, ví dụ client/calculator/printer cho cùng carrier, hoặc button/checkbox cho cùng theme.
- **Class explosion (phình lớp):** nhiều subclass/implementation cho mỗi biến thể, khiến code dài và khó đi theo; là rủi ro của Factory Method/Abstract Factory khi biến thể nhiều.
- **Interface bloat:** interface Abstract Factory lớn vì phải có method cho mọi loại sản phẩm; thêm loại sản phẩm mới là sửa interface và mọi factory.
- **Immutable/validation:** sản phẩm/đối tượng dựng nên bất biến và kiểm tra tại build; Builder thường là nơi tập trung validation.

### Factory Method: một sản phẩm, lớp con quyết định

~~~java
interface DocumentReader {
    String read();
}

abstract class Document {
    abstract DocumentReader createReader();

    String parse() {
        return createReader().read();
    }
}

class PdfDocument extends Document {
    @Override
    DocumentReader createReader() {
        return new PdfReader();
    }
}
~~~

Client gọi {{Document.parse()}}; lớp con quyết định reader. Đây là một sản phẩm (reader) với biến thể theo loại document. Cơ chế là kế thừa/override; nếu không cần nhiều subclass, có thể dùng factory function/interface hoặc một factory đơn giản — nhãn pattern phụ thuộc cấu trúc, không bắt buộc phải có abstract class. Rủi ro: mỗi biến thể thường một subclass/class; nếu biến thể rất nhiều, class explosion và client phụ thuộc cây kế thừa.

### Abstract Factory: một giai đoạn sản phẩm khớp nhau

~~~java
interface UiFactory {
    Button createButton();
    Checkbox createCheckbox();
}

class MacFactory implements UiFactory {
    public Button createButton() { return new MacButton(); }
    public Checkbox createCheckbox() { return new MacCheckbox(); }
}

class WindowsFactory implements UiFactory {
    public Button createButton() { return new WindowsButton(); }
    public Checkbox createCheckbox() { return new WindowsCheckbox(); }
}
~~~

Client nhận một {{UiFactory}} và tạo cặp button/checkbox cùng theme; không ghép button Mac với checkbox Windows. Thêm theme = implementation factory mới; thêm một loại sản phẩm vào giao diện = đổi {{UiFactory}} và mọi factory, thường là thay đổi lớn. Trong Spring, một nhóm {{@Bean}} có thể dựng một giai đoạn, nhưng nếu chỉ có một giai đoạn/implementation, factory này có thể thừa; hãy hỏi "cần nhất quán giữa nhiều sản phẩm không?" trước khi gọi là Abstract Factory.

### Builder: một đối tượng phức tạp, nhiều tuỳ chọn

~~~java
class ExportRequest {
    private final String format;
    private final boolean includeHeader;
    private final int pageSize;

    private ExportRequest(Builder b) {
        this.format = b.format;
        this.includeHeader = b.includeHeader;
        this.pageSize = b.pageSize;
    }

    static Builder builder(String format) {
        return new Builder(format);
    }

    static final class Builder {
        private final String format;
        private boolean includeHeader = true;
        private int pageSize = 50;

        Builder(String format) {
            this.format = format;
        }

        Builder includeHeader(boolean value) {
            this.includeHeader = value;
            return this;
        }

        Builder pageSize(int value) {
            this.pageSize = value;
            return this;
        }

        ExportRequest build() {
            if (pageSize < 1 || pageSize > 1000) {
                throw new IllegalArgumentException("pageSize phải trong 1..1000");
            }
            return new ExportRequest(this);
        }
    }
}
~~~

{{ExportRequest}} là một đối tượng với format bắt buộc và các tuỳ chọn có mặc định; builder cho gọi tên, build validate. Không có director riêng; nếu construction phức tạp/được tái sử dụng nhiều bước, có thể thêm director, nhưng fluent builder thường đủ. Rủi ro: builder mutable không thread-safe, phải validate ở build, và không dùng cho entity JPA (xem patterns-017).

### So sánh để chọn

| Tiêu chí | Factory Method | Abstract Factory | Builder |
|---|---|---|---|
| Mục tiêu | Tạo một sản phẩm; lớp con chọn lớp | Tạo một giai đoạn sản phẩm khớp nhau | Dựng một đối tượng phức tạp |
| Sản phẩm | Một loại, nhiều biến thể | Nhiều loại liên quan | Một đối tượng, nhiều tuỳ chọn |
| Cơ chế | Kế thừa/override factory method | Interface factory + nhiều method, composition | Bước fluent + build() |
| Thêm biến thể | Thêm creator/subclass (mỗi biến thể một lớp) | Thêm factory cho giai đoạn mới (thường dễ); thêm loại sản phẩm khó (sửa interface + mọi factory) | Thêm tham số/tuỳ chọn thường dễ; đổi cấu trúc đối tượng có thể ảnh hưởng build/validation |
| Khi nào | Một sản phẩm, biến thể theo loại | Cần nhất quán giữa nhiều sản phẩm | Nhiều tham số tùy chọn/mặc định/kiểm tra chéo |
| Rủi ro | Class explosion, trói kế thừa | Interface bloat, khó thêm loại sản phẩm | Builder phình, không thread-safe, dễ dùng sai cho entity |

### Ví dụ trong cùng một hệ thống

Hệ thống xuất báo cáo và tích hợp vận chuyển có ba nhu cầu khác nhau:

- **Factory Method:** mỗi loại document (PDF/Excel/CSV) có reader riêng; {{Document.createReader()}} chọn reader theo loại. Một sản phẩm, nhiều biến thể.
- **Abstract Factory:** mỗi carrier (ví dụ GHN/GHTK) cần bộ {{RateClient}}, {{RateCalculator}}, {{LabelPrinter}} khớp nhau; {{CarrierFamily}} tạo cả bộ. Nhiều sản phẩm, phải nhất quán.
- **Builder:** {{ExportRequest}} cho báo cáo có format, header, pageSize, khoảng thời gian; một đối tượng phức tạp với tuỳ chọn/mặc định.

Ba nhu cầu này không thay thế nhau: reader là "tạo một sản phẩm theo loại", carrier là "tạo bộ sản phẩm khớp", export request là "dựng một đối tượng nhiều tuỳ chọn". Nếu chỉ có một carrier hoặc một loại document, factory/abstract factory có thể thừa; nếu export request chỉ hai trường, constructor/record đủ.

### Bẫy và rủi ro thực tế

- **Class explosion:** Factory Method/Abstract Factory với nhiều biến thể tạo nhiều lớp; nếu biến thể là dữ liệu/cấu hình, dùng map/strategy/parametric thay vì subclass cho mọi tổ hợp.
- **Abstract Factory interface bloat:** mỗi loại sản phẩm mới làm interface và mọi implementation phình; nếu sản phẩm không luôn dùng chung, tách interface nhỏ hơn hoặc dùng factory riêng.
- **Builder sai chỗ:** builder cho 2 tham số bắt buộc hoặc data ít trường thêm lớp; builder không phải nơi viết logic nghiệp vụ; builder không thread-safe/đừng lưu singleton; JPA entity cần vòng đời khác.
- **Nhầm nhãn:** một nhóm {{@Bean}} trong Spring có thể chỉ là factory, không cần gọi GoF Abstract Factory; JdbcTemplate là "template class" không hẳn Template Method; WebClient builder là builder nhưng không cần suy ra pattern từ tên. Hãy mô tả cơ chế và mục đích.
- **Thêm biến thể không đo được:** nếu không có biến thể thật/kế hoạch, abstraction chỉ thêm chi phí; dùng constructor/record/switch nếu phù hợp.

### Khi nào KHÔNG dùng mỗi mẫu

- Factory Method: chỉ một implementation/loại, hoặc biến thể là dữ liệu đơn giản; constructor/factory function đủ.
- Abstract Factory: chỉ một giai đoạn/implementation, hoặc sản phẩm không cần nhất quán; một factory/bean nhóm đủ.
- Builder: 2–3 tham số bắt buộc, data thuần ít trường, construction đơn giản; constructor/record.
- Cả ba: framework/ngôn ngữ đã cung cấp mechanism (Spring bean, builder sẵn, record) và pattern không thêm giá trị; dùng mechanism đó.

### Ví dụ đời thực

Một hệ thống có 6 loại document, 4 carrier, và nhiều cấu hình export. Trước đây mỗi carrier là một service tự lập client/calculator/printer, dễ ghép nhầm; mỗi document có logic tạo reader lặp; export request dùng constructor 7 tham số, chỗ gọi khó đọc và thiếu validation. Xử lý: tách {{CarrierFamily}} cho bộ sản phẩm khớp, {{Document.createReader()}} cho reader theo loại, và {{ExportRequest}} builder cho export; thêm test cho bộ carrier (client/calculator/printer cùng provider) và builder (pageSize ngoài 1..1000). Kết quả: thêm carrier thứ năm từ 3 ngày xuống khoảng 4 giờ (một family + cấu hình + test), thêm document loại mới chỉ thêm creator/reader, và cấu hình export sai bị chặn lúc build/lúc chạy đầu. Đo thêm: số chỗ phải sửa khi thêm biến thể giảm, và không còn lỗi ghép nhầm component giữa các carrier.

### Trả lời mẫu khi phỏng vấn

"Factory Method tạo một sản phẩm, lớp con/concreate creator chọn lớp; Abstract Factory tạo một giai đoạn nhiều sản phẩm phải khớp, ví dụ client/calculator/printer cho cùng carrier; Builder dựng một đối tượng phức tạp với tuỳ chọn/mặc định và validation ở build(). Tôi chọn theo số sản phẩm và biến thể: một sản phẩm -> Factory Method; nhiều sản phẩm phải nhất quán -> Abstract Factory; một đối tượng nhiều lựa chọn -> Builder. Thêm biến thể: Factory Method thêm subclass, Abstract Factory thêm factory mới cho giai đoạn nhưng thêm loại sản phẩm là sửa interface và mọi factory, Builder thêm tuỳ chọn thường dễ. Nếu chỉ một implementation, không cần nhất quán, hoặc ít tuỳ chọn, tôi dùng constructor/record/switch; pattern không phải mục tiêu. Tôi cũng luôn validate key trùng khi khởi động và viết test cho từng loại sản phẩm mới, vì lỗi cấu hình thường lộ ra ở production chứ không phải lúc dev."

### Senior tip: Chọn theo biến thể, không theo tên pattern: một sản phẩm -> Factory Method; giai đoạn khớp -> Abstract Factory; một đối tượng nhiều tùy chọn -> Builder. Nếu không có biến thể thật, constructor/record/switch thường gọn hơn; hãy viết lý do và điều kiện rút trong ADR/ghi chú.

### Lỗi hay gặp khi trả lời câu này

- Nhầm Abstract Factory với Factory Method: Abstract Factory là nhiều sản phẩm/family, không phải một sản phẩm.
- Dùng Abstract Factory cho một giai đoạn/implementation, hoặc thêm loại sản phẩm mà không thấy interface phình.
- Dùng Builder cho 2 tham số bắt buộc hoặc data ít trường, thêm class/lớp lồng không giảm độ phức tạp.
- Chỉ nêu định nghĩa, không nói thêm biến thể khó ở đâu và khi nào KHÔNG dùng.
`,
    follow: [
      'Factory Method và Abstract Factory khác nhau ở mức "một sản phẩm" hay "một giai đoạn"? Cho ví dụ dễ nhầm.',
      'Khi thêm một loại sản phẩm mới vào Abstract Factory, vì sao thường phải sửa nhiều factory? Khi nào chấp nhận?',
      'Builder có thể thay Abstract Factory/Factory Method trong trường hợp nào? Vì sao không phải lúc nào?',
    ],
    tags: ['Abstract Factory', 'Factory Method', 'Builder', 'pattern comparison', 'product family', 'design patterns'],
    refs: [
      { type: 'article', title: 'Factory Method Pattern (Refactoring.Guru)', url: 'https://refactoring.guru/design-patterns/factory-method' },
      { type: 'article', title: 'Abstract Factory Pattern (Refactoring.Guru)', url: 'https://refactoring.guru/design-patterns/abstract-factory' },
      { type: 'article', title: 'Builder Pattern (Refactoring.Guru)', url: 'https://refactoring.guru/design-patterns/builder' },
    ],
  },
  {
    id: 'patterns-020',
    topic: 'patterns',
    level: 'lead',
    q: 'Strategy trong Spring thực tế: chọn implementation theo cấu hình/profile/request, @Conditional/ObjectProvider/List, bẫy singleton stateful, key bean name vs business key, observability, test, và khi nào KHÔNG dùng Strategy?',
    a: `**Tóm tắt:** Strategy tách thuật toán/cách thực hiện thành các implementation cùng interface, và client chọn/đổi implementation. Trong Spring, mỗi strategy thường là một bean; chọn theo cấu hình/profile thì dùng conditional bean/router, chọn theo request thì resolver trong request; dùng {{List<T>}}/{{Map<String, T>}}/{{ObjectProvider<T>}}/{{@Qualifier}}/{{@Primary}} có mục đích khác nhau. Strategy chỉ đáng khi biến thể thật, thêm/sửa thường xuyên, cần test độc lập và không trộn nhiều trục biến đổi; với 2–3 giá trị đóng kín, enum/switch có thể đủ. Bẫy: bean singleton không giữ trạng thái theo request; {{Map<String, T>}} key là tên bean; thiếu strategy phải fail rõ; gọi ngoài trong transaction cần outbox/idempotency; cấu hình phải nhất quán qua instance; observability/test cần thiết.

### Giải thích thuật ngữ lần đầu

- **Strategy (chiến lược):** interface hành vi và nhiều implementation; client/context chọn implementation. Khác Template Method ở chỗ Strategy là composition, đổi được tham chiếu, không bắt buộc kế thừa.
- **Context / client:** lớp dùng strategy, ví dụ {{PaymentService}}; nó không cần biết chi tiết bên trong, chỉ gọi interface.
- **Trục biến đổi (variation axis):** chiều mà mãi mãi thay đổi và làm cho logic khác đi: nhà cung cấp, kênh thông báo, phương thức thuế, định dạng xuất. Nếu trộn nhiều trục trong một hierarchy, strategy explosion.
- **Bean:** object do Spring khởi tạo/quản lý; strategy thường là bean để Spring tiêm và chọn.
- **{{@ConditionalOnProperty}} / {{@Profile}}:** điều kiện cấu hình để chỉ tạo bean khi cấu hình/profile khớp; đánh giá lúc khởi tạo, không theo request.
- **{{ObjectProvider<T>}}:** truy cập bean lười/tùy chọn; hữu ích khi phụ thuộc có thể thiếu hoặc muốn tránh khởi tạo sớm; hiểu hành vi nhiều bean trước khi dùng.
- **{{List<T>}} / {{Map<String, T>}}:** tiêm tất cả bean cùng kiểu; Map key là **tên bean**, không phải key nghiệp vụ.
- **{{@Qualifier}} / {{@Primary}}:** chọn bean cụ thể / mặc định khi nhiều bean; không thay thế logic chọn theo input.
- **Singleton / stateless:** bean mặc định một instance dùng chung; strategy phải stateless nếu dùng chung, trừ khi state là infrastructure được quản lý (pool, client thread-safe) hoặc scope phù hợp.
- **Idempotency key (khóa chống gửi trùng):** khóa giúp thao tác lặp không gây hai tác động; cần cho retry/giao dịch có side effect.
- **Outbox:** bảng/event chờ phát trong cùng transaction DB, sau đó một tiến trình gửi broker; dùng để tránh lệch DB và message (xem patterns-009).
- **Observability:** khả năng quan hệ thống qua log/metric/trace; với strategy, cần biết provider/code, kết quả, latency, lỗi.

### Cơ chế: chọn theo cấu hình hoặc request

~~~java
public interface PaymentGateway {
    String code();
    ChargeResult charge(ChargeRequest request);
}

@Service
class PaymentRouter {
    private final Map<String, PaymentGateway> byCode;
    private final String defaultCode;

    PaymentRouter(List<PaymentGateway> gateways, PaymentProperties props) {
        this.byCode = gateways.stream()
            .collect(Collectors.toUnmodifiableMap(PaymentGateway::code, Function.identity()));
        this.defaultCode = props.defaultCode();
        if (!byCode.containsKey(defaultCode)) {
            throw new IllegalStateException("Thiếu gateway mặc định: " + defaultCode);
        }
    }

    PaymentGateway select(String requestedCode) {
        String code = requestedCode == null || requestedCode.isBlank() ? defaultCode : requestedCode;
        PaymentGateway gateway = byCode.get(code);
        if (gateway == null) throw new IllegalArgumentException("Chưa hỗ trợ cổng: " + code);
        return gateway;
    }
}
~~~

Spring tiêm {{List<PaymentGateway>}} tất cả bean cùng kiểu; router dựng Map theo key nghiệp vụ {{code()}} (không phải tên bean) và fail fast nếu trùng/mặc định thiếu. Chọn theo cấu hình: đọc default từ {{@ConfigurationProperties}}; theo request: truyền code từ input và validate. Gateway cần stateless (HTTP client/thread-safe, không lưu dữ liệu request trong field). Nếu strategy cần trạng thái phiên, dùng scope/request object hoặc service phù hợp, không nhét state vào bean singleton.

Điều kiện cấu hình:

~~~java
@Configuration
@ConditionalOnProperty(name = "payment.provider", havingValue = "bank-a")
class BankAConfig {
    @Bean
    PaymentGateway bankAGateway(BankAProperties props) {
        return new BankAGateway(props.client());
    }
}
~~~

Đây là chọn **lúc khởi tạo**: đổi property thường cần restart/deploy, không phải đổi theo từng request. Nếu chọn theo request, hãy để các strategy đã có trong context và dùng resolver; đừng dùng profile/request như điều kiện tạo bean. {{ObjectProvider<T>}} dùng khi phụ thuộc có thể thiếu/lazy; nhưng với strategy bắt buộc, một Map + validate rõ thường dễ debug hơn là che lỗi bằng getIfAvailable.

### Chọn công cụ Spring

- {{List<T>}}: tất cả strategy; cần key/định danh để chọn, vì thứ tự không phải nghĩa nghiệp vụ.
- {{Map<String, T>}}: tất cả strategy, key là tên bean; nếu public API dùng mã nghiệp vụ, tự dựng Map theo {{code()}} như trên.
- {{@Qualifier}}: chọn một bean cụ thể khi có nhiều; {{@Primary}}: mặc định, nhưng vẫn validate input/config.
- {{ObjectProvider<T>}}: lười/tùy chọn; dùng cho dependency không chắc có, không dùng để bỏ qua lỗi cấu hình quan trọng.
- {{@ConditionalOnProperty}}/{{@Profile}}/{{@ConditionalOnClass}}: lọc implementation theo môi trường/cấu hình; đánh giá lúc khởi tạo. Nếu implementation cần code mới, đó là deploy, không chỉ config.

### Bẫy và rủi ro thực tế

- **Singleton stateful:** strategy giữ field theo request/lưu trữ tạm -> hai request đồng thời ghi đè. Giữ strategy stateless; state theo yêu cầu truyền qua tham số/scope; infrastructure (client, pool) được quản lý riêng và phải thread-safe.
- **Bean name vs business key:** {{Map<String, T>}} key là tên bean; đổi tên bean vỡ logic. Nếu API dùng mã nghiệp vụ, có method {{code()}}/enum và map theo key đó; test trùng key.
- **Thiếu strategy / mặc định sai:** không để NPE/500 mơ hồ; validate config lúc khởi tạo (default tồn tại, ít nhất một strategy, không trùng), và request không hỗ trợ trả lỗi rõ. Mặc định nên là quyết định cấu hình, không phải "lấy cái đầu tiên" vô tình.
- **Conditional theo request:** profile/conditional không biết request; nếu cần chọn theo user/amount/kênh, dùng resolver/strategy sau khi có input. Đừng giả định @Profile theo request.
- **Gọi ngoài trong transaction:** charge có side effect ngoài DB; transaction DB rollback không hủy việc gọi ngoài. Cân nhắc outbox/idempotency, timeout, retry an toàn, và ranh giới transaction; patterns-009 bàn outbox/Kafka, đây là lỗi hay bị hỏi kèm.
- **Observability:** log provider/code/request id/kết quả, metric theo provider (thành công/latency/lỗi), trace; cảnh báo theo tỷ lệ lỗi provider, không chỉ tổng. Không log dữ liệu nhạy cảm (số thẻ, token).
- **Test:** unit test resolver với gateway fake (trả/không trả, timeout), test config default/thiếu/trùng, integration test với profile/conditional, contract test cho từng gateway nếu nhiều; mock HTTP, không gọi API thật trong unit test. Test thứ tự/retry nếu có.
- **Strategy explosion:** trộn nhiều trục (thanh toán + tiền tệ + rủi ro) trong một hierarchy; tách interface theo trục, compose, giữ interface hẹp; định nghĩa contract/version cho strategy; có đường migrate khi thêm implementation.

### Khi nào KHÔNG dùng Strategy

- Chỉ một implementation hiện tại và không có kế hoạch thay thế: class cụ thể/injection; thêm interface chỉ để "sẵn".
- 2–3 giá trị đóng kín, ít đổi, logic ngắn: enum/switch/direct bean (xem patterns-004); Strategy không mua thêm gì.
- Chỉ chọn theo cấu hình một switch duy nhất và không cần test độc lập/đổi runtime: một bean + @Profile/conditional có thể đủ; không cần hierarchy.
- Biến thể không phải thuật toán mà là dữ liệu/cấu hình: dùng tham số/properties, không strategy cho mỗi tổ hợp dữ liệu.
- Strategy cần lifecycle/state phức tạp: dùng service/infrastructure có vòng đời, không gán cho strategy stateless.
- Trục biến đổi chưa rõ/chưa đo: thêm interface có thể làm code khó hiểu; chờ có nhu cầu thật/đau thật.

### Ví dụ đời thực

Một nền tảng thanh toán có 2 cổng, khoảng 120.000 giao dịch/ngày; service cũ có if/else theo mã cổng, thêm cổng thứ ba phải sửa service và nhiều test, và từng có lỗi chọn cổng sai do tên bean đổi. Xử lý: {{PaymentGateway}} interface + bean từng cổng, router theo {{code()}} với default từ config, validate khởi động (default tồn tại, không trùng), stateless gateway, metric/log theo provider. Thêm cổng thứ tư: một implementation + cấu hình + test, khoảng 4 giờ thay vì 3 ngày; lỗi cấu hình/thiếu cổng lộ lúc khởi động thay vì 500 một phần giao dịch. Với thao tác có side effect, dùng idempotency key/outbox nếu cần retry; không retry thụt vào gateway không an toàn. Kết quả: thêm provider nhanh, chọn theo config/request rõ, và vận hành biết provider nào gây lỗi.

### Trả lời mẫu khi phỏng vấn

"Strategy trong Spring: mỗi implementation là bean cùng interface; router dựng Map theo key nghiệp vụ, không dùng tên bean nếu API dùng mã; chọn theo config default hoặc request, validate khởi động và fail rõ nếu thiếu/trùng. Conditional/profile chỉ chọn ở khởi tạo, không chọn theo request; ObjectProvider cho phụ thuộc lười/tùy chọn, nhưng strategy bắt buộc nên Map+validate rõ. Strategy phải stateless nếu bean singleton; state theo request truyền qua tham số/scope. Gọi ngoài trong transaction cần outbox/idempotency và ranh giới transaction rõ. Tôi log/metric theo provider và test resolver/config/thiếu strategy; nếu chỉ một cổng hoặc 2–3 giá trị đóng kín, enum/switch/class cụ thể thường đủ, Strategy chỉ khi biến thể thật, thêm/sửa thường xuyên và cần test độc lập. Tôi cũng luôn có fallback rõ khi provider lỗi và test retry an toàn, có metric theo provider để biết ai gây lỗi, và document các mã provider hỗ trợ."

### Senior tip: Strategy là trục biến đổi, không phải interface cho mọi helper. Hãy định nghĩa trục, interface hẹp, router fail fast, strategy stateless; nếu chỉ một implementation hoặc vài giá trị đóng kín, enum/switch/class cụ thể thường là câu trả lời tốt hơn. Đo thời gian thêm provider và lỗi chọn cổng để biết abstraction đang trả giá hay không.

### Lỗi hay gặp khi trả lời câu này

- Nhầm Map<String, T> theo bean name với key nghiệp vụ, hoặc dùng tên bean cho mã công khai.
- Cho strategy singleton giữ trạng thái request, gây lỗi khi chạy đồng thời.
- Dùng profile/conditional để chọn theo request/user, trong khi điều kiện chỉ đánh giá lúc khởi tạo.
- Không fail fast khi thiếu/trùng strategy, hoặc retry/gọi ngoài không có idempotency/outbox.
`,
    follow: [
      'Cách bạn tách nhiều trục biến đổi (thanh toán, tiền tệ, rủi ro) để không thành strategy explosion?',
      'Khi thêm một provider cần code mới, bạn quản lý release/canary thế nào? Config-only có đủ không?',
      'Làm sao test router và strategy trong Spring mà không gọi API thật, và vẫn kiểm tra conditional beans?',
    ],
    tags: ['Strategy', 'Spring', 'bean', 'conditional', 'observability', 'testing', 'lead'],
    refs: [
      { type: 'article', title: 'Strategy Pattern (Refactoring.Guru)', url: 'https://refactoring.guru/design-patterns/strategy' },
      { type: 'doc', title: 'Spring Framework Reference', url: 'https://docs.spring.io/spring-framework/reference/' },
    ],
  },
  {
    id: 'patterns-021',
    topic: 'patterns',
    level: 'mid',
    q: 'Hệ thống mới cần gọi API của hệ thống legacy cũ, nhưng API cũ dùng tên method và cấu trúc dữ liệu khác hoàn toàn. Bạn áp dụng Adapter pattern thế nào, và khi nào Adapter không đủ mà cần Facade?',
    a: `**Tóm tắt:** Adapter (bộ chuyển đổi) là mẫu thiết kế cấu trúc cho phép hai giao diện không tương thích làm việc cùng nhau, bằng cách bọc một bên trong một class có giao diện mà bên kia hiểu. Giống như đầu cắm điện: pin máy tính dạng hình oval không vừa ổ tròn thì cần một đầu chuyển đổi ở giữa. Trong code, adapter implements giao diện mà code mới mong đợi, bên trong giữ đối tượng hệ thống cũ (legacy), và dịch mỗi lời gọi cũng như dữ liệu, mã lỗi ngược lại theo cách code mới hiểu.

### Giải thích thuật ngữ lần đầu

- **Giao diện (interface):** hợp đồng liệt kê các method class cam kết cung cấp, không nói làm thế nào. Nhiều class khác nhau có thể implements cùng giao diện.
- **Không tương thích (incompatible):** hai bên dùng tên method và định dạng dữ liệu khác nhau, nên không gọi trực tiếp được. Ví dụ hệ thống cũ trả về XML, hệ thống mới dùng JSON.
- **Hệ thống legacy (legacy system):** hệ thống cũ đang chạy thật, ít tài liệu, người viết đầu tiên có thể đã nghỉ việc, và không ai dám sửa sâu vì sợ làm hỏng hệ thống đang chạy.
- **Client code (mã phía gọi):** đoạn code gọi tới một dịch vụ, ví dụ service đặt đơn gọi tới cổng thanh toán.

### Cái gì, tại sao cần, hoạt động thế nào

**Cái gì:** Adapter là một class implements giao diện mà client muốn dùng. Bên trong adapter giữ một tham chiếu tới đối tượng legacy. Khi client gọi method trên adapter, adapter dịch tham số sang định dạng legacy, gọi method legacy, rồi dịch kết quả ngược lại cho client.

**Tại sao cần:** Hai lý do. Thứ nhất, hệ thống legacy thường không được sửa (không có source code, hoặc sửa rủi ro làm hỏng hệ thống đang chạy). Thứ hai, client không muốn biết chi tiết legacy (tên method lạ, định dạng dữ liệu cũ); nếu sau này đổi hệ thống legacy, chỉ cần sửa adapter chứ không phải sửa mọi chỗ gọi.

**Hoạt động thế nào:** (1) Code mới gọi {{charge()}} trên adapter. (2) Adapter chuyển yêu cầu mới thành định dạng legacy, gọi method legacy tương ứng. (3) Legacy trả mã lỗi và dữ liệu cũ, adapter chuyển thành mã lỗi và đối tượng mà code mới hiểu, trả về. Client hoàn toàn không biết legacy tồn tại.

### Ví dụ code: tích hợp cổng thanh toán cũ

~~~java
// Hệ thống legacy: không được sửa, tên method và dữ liệu cũ
class LegacyPaymentGateway {
    LegacyResult chargeV1(String cardNo, long amountVnd, String currency) {
        // gọi cổng thanh toán thật của ngân hàng cũ
        return new LegacyResult("00", "Thành công");
    }
}

class LegacyResult {
    final String code;
    final String message;
    LegacyResult(String code, String message) { this.code = code; this.message = message; }
}

// Giao diện mà hệ thống mới mong đợi
interface PaymentGateway {
    ChargeResult charge(PaymentRequest request);
}

class PaymentRequest {
    final String cardNo;
    final long amountVnd;
    PaymentRequest(String cardNo, long amountVnd) { this.cardNo = cardNo; this.amountVnd = amountVnd; }
}

class ChargeResult {
    final boolean success;
    final String message;
    ChargeResult(boolean success, String message) { this.success = success; this.message = message; }
}

// Adapter: bọc legacy, implements giao diện mới
class LegacyPaymentAdapter implements PaymentGateway {
    private final LegacyPaymentGateway legacy; // giữ đối tượng legacy
    LegacyPaymentAdapter(LegacyPaymentGateway legacy) { this.legacy = legacy; }

    public ChargeResult charge(PaymentRequest request) {
        LegacyResult result = legacy.chargeV1(request.cardNo, request.amountVnd, "VND"); // dịch lời gọi
        return new ChargeResult("00".equals(result.code), result.message); // dịch kết quả ngược lại
    }
}

// Client dùng adapter như một PaymentGateway bình thường
PaymentGateway gateway = new LegacyPaymentAdapter(new LegacyPaymentGateway());
ChargeResult result = gateway.charge(new PaymentRequest("1234...", 297_000L));
~~~

### Lỗi hay gặp khi áp dụng Adapter

- Adapter vẫn để lộ đối tượng legacy ra client (trả đối tượng legacy trực tiếp): client lại phải biết legacy, mất nghĩa của adapter. Adapter phải hoàn toàn che legacy và chỉ trả đối tượng client hiểu.
- Adapter làm quá nhiều việc (dịch dữ liệu, kiểm tra nghiệp vụ, lưu log) thì đã trộn lẫn với Facade hoặc các mối quan tâm khác; hãy tách riêng.
- Không dịch mã lỗi legacy: legacy trả "99" có nghĩa thẻ hết hạn, adapter nhầm lấy là thành công vì không dịch mã lỗi.
- Adapter là Spring bean singleton nhưng giữ đối tượng legacy không an toàn luồng trong field: hai request cùng lúc sẽ bị trộn dữ liệu. Adapter nên stateless, hoặc đối tượng legacy phải thread-safe.

### Ví dụ đời thực

Hệ thống đơn hàng mới của một công ty bán lẻ cần kết nối cổng thanh toán của ngân hàng cũ: ngân hàng cung cấp API SOAP/XML, yêu cầu mã thẻ và số tiền dưới dạng chuỗi có dấu phẩy, trả mã lỗi "RC-00", "RC-01"... Team viết adapter {{LegacyPaymentAdapter}} chuyển request JSON mới sang XML cũ, chuyển mã lỗi ngân hàng sang mã chung của hệ thống mới, và không sửa một dòng code của hệ thống legacy. Kết quả: tích hợp xong trong 3 ngày thay vì 2 tuần (không phải đợi đội ngân hàng sửa API cũ), và 6 tháng sau khi ngân hàng thay API, chỉ cần sửa adapter, không chạm vào service đặt đơn.

### Trả lời mẫu khi phỏng vấn

"Khi hệ thống mới cần gọi hệ thống legacy mà giao diện không khớp, tôi dùng Adapter: một class implements giao diện mà code mới mong đợi, bên trong giữ đối tượng legacy, và dịch mỗi lời gọi cũng như dữ liệu, mã lỗi ngược lại theo cách code mới hiểu. Ví dụ hệ thống mới dùng JSON và gọi interface {{charge(PaymentRequest)}}, còn hệ thống legacy dùng XML với method {{chargeV1}} — adapter chuyển JSON thành XML, gọi legacy, rồi chuyển mã lỗi của ngân hàng về mã chung. Tôi chọn Adapter khi không được sửa hệ thống legacy (không có source hoặc sửa quá rủi ro), và khi không muốn code mới phải biết chi tiết legacy; sau này đổi legacy thì chỉ sửa adapter chứ không phải sửa mọi chỗ gọi. Trong phỏng vấn tôi nhắc thêm hai điểm: adapter phải che hoàn toàn legacy, không trả đối tượng legacy ra client, và phải dịch mã lỗi thay vì để mã lạ làm hỏng code mới. Nếu chỉ cần chuyển định dạng dữ liệu mà không đổi method, đôi khi một hàm chuyển tắt là đủ, không cần class adapter."

> Senior tip: Adapter bọc **một** đối tượng với mục đích biến giao diện; nếu bạn bọc **nhiều** subsystem để đơn giản hóa, đó đã là Facade. Adapter không đụng business logic legacy — chỉ dịch giao diện. Nếu adapter bắt đầu chứa logic kiểm tra nghiệp vụ, hãy tách phần đó ra service riêng.

### Lỗi hay gặp khi trả lời câu này

- Chỉ nói định nghĩa trừu tượng mà không ví dụ code và không nói được adapter che được gì, để lộ gì.
- Nói "adapter giúp test được" mà không giải thích adapter giả (mock legacy) giúp test client mà không cần hệ thống legacy thật.
- Quên nói về việc đổi mã lỗi và định dạng dữ liệu — đây là phần quan trọng nhất của adapter thực tế.

`,
  follow: [
    'Nếu hệ thống legacy có nhiều method, bạn viết một adapter cho từng method hay một adapter cho toàn bộ legacy?',
    'Adapter khác Facade ở điểm nào, và có thể dùng hai pattern cùng lúc không?',
    'Adapter được Spring tiêm vào service như bình thường không? Có điều gì cần lưu ý về singleton không?',
  ],
  tags: ['Adapter', 'structural pattern', 'legacy integration', 'interface'],
  refs: [
    { type: 'article', title: 'Adapter Pattern (Refactoring.Guru)', url: 'https://refactoring.guru/design-patterns/adapter' },
    { type: 'doc', title: 'Java SE 21 API Documentation', url: 'https://docs.oracle.com/en/java/javase/21/' },
  ],
  },
  {
    id: 'patterns-022',
    topic: 'patterns',
    level: 'mid',
    q: 'Hệ thống legacy gồm nhiều module (kho, thanh toán, gửi mail, tính thuế) mỗi module có mấy chục method. Code mới chỉ cần "đặt đơn hàng". Bạn áp dụng Facade pattern thế nào, và khác Adapter ở điểm nào?',
    a: `**Tóm tắt:** Facade (phiên diện đơn giản) là mẫu cung cấp một giao diện đơn giản, một cửa, che đi hệ thống phức tạp phía sau. Giống như lễ tân khách sạn: khách không cần gọi trực tiếp phòng giữ xe, nhà hàng, phòng gym, mà nói với lễ tân một câu, lễ tân sẽ điều phối mọi thứ trong khi khách không cần biết bên trong hoạt động thế nào.

### Giải thích thuật ngữ lần đầu

- **Subsystem (hệ thống con):** một phần của hệ thống lớn, tự trị về một chức năng, ví dụ module kho, module thanh toán, module gửi mail.
- **Facade (phiên diện):** lớp đơn giản hóa đứng trước các subsystem, cung cấp method ít, dễ gọi, khách/client không cần gọi trực tiếp subsystem.
- **Client code (mã phía gọi):** đoạn code dùng tính năng của hệ thống, ví dụ controller đặt đơn gọi facade.

### Cái gì, tại sao cần, hoạt động thế nào

**Cái gì:** Facade là class chứa một method đơn giản (ví dụ {{placeOrder()}}). Bên trong, facade gọi nhiều method của các subsystem theo đúng thứ tự: kiểm tra kho, thanh toán, lưu đơn, gửi mail xác nhận. Client chỉ gọi một method trên facade.

**Tại sao cần:** Code mới chỉ cần "đặt đơn hàng", không muốn gọi 5-6 method của 4 module theo đúng thứ tự và không muốn xử lý lỗi của từng module. Facade giảm số chỗ client phải biết, và nếu subsystem đổi, chỉ sửa facade chứ không phải sửa mọi client.

**Hoạt động thế nào:** (1) Client gọi {{placeOrder(request)}} trên facade. (2) Facade gọi {{inventory.check()}} kiểm tra kho, {{payment.charge()}} thanh toán, {{orderRepo.save()}} lưu đơn, {{email.send()}} gửi xác nhận. (3) Nếu một bước lỗi, facade rollback hoặc ném lỗi rõ ràng cho client. Client chỉ thấy kết quả cuối.

### Ví dụ code: đặt đơn qua hệ thống legacy

~~~java
// Các subsystem legacy, mỗi module có nhiều method riêng
class InventoryService {
    boolean checkStock(String productId, int qty) { return true; }
}
class PaymentService {
    boolean charge(String cardNo, long amount) { return true; }
}
class OrderRepository {
    void save(Order order) { /* lưu đơn */ }
}
class EmailService {
    void sendConfirmation(String email, long orderId) { /* gửi mail */ }
}

// Domain object đơn giản
class Order {
    final String id;
    Order(String id) { this.id = id; }
}

// Facade: một cửa đơn giản cho việc đặt đơn
class OrderFacade {
    private final InventoryService inventory;
    private final PaymentService payment;
    private final OrderRepository orders;
    private final EmailService email;

    OrderFacade(InventoryService inventory, PaymentService payment,
                OrderRepository orders, EmailService email) {
        this.inventory = inventory;
        this.payment = payment;
        this.orders = orders;
        this.email = email;
    }

    Order placeOrder(String productId, int qty, String cardNo, long amount, String email) {
        if (!inventory.checkStock(productId, qty)) {
            throw new IllegalArgumentException("Hết hàng");
        }
        if (!payment.charge(cardNo, amount)) {
            throw new IllegalArgumentException("Thanh toán thất bại");
        }
        Order order = new Order("ORD-" + System.currentTimeMillis());
        orders.save(order);
        this.email.sendConfirmation(email, order.id.hashCode());
        return order;
    }
}

// Client chỉ cần gọi một method
OrderFacade facade = new OrderFacade(new InventoryService(), new PaymentService(),
        new OrderRepository(), new EmailService());
Order order = facade.placeOrder("P001", 2, "4111...", 297_000L, "khach@example.com");
~~~

### Facade khác Adapter ở điểm nào

| Điểm | Adapter | Facade |
|---|---|---|
| Mục đích | Đổi giao diện của một đối tượng để khớp với client | Đơn giản hóa nhiều subsystem thành một giao diện |
| Số subsystem | Thường bọc một đối tượng | Gom nhiều subsystem |
| Client | Gọi adapter như gọi đối tượng đích | Gọi facade thay vì gọi từng subsystem |
| Ví dụ | XML legacy sang JSON mới | Đặt đơn qua kho, thanh toán, mail |

Cùng lúc sử dụng: có thể viết adapter cho từng subsystem legacy, rồi facade gọi các adapter đó — adapter biến giao diện, facade đơn giản hóa luồng gọi.

### Lỗi hay gặp khi áp dụng Facade

- Facade biến thành "làm hết mọi thứ" (god object): thêm method cho mọi nghiệp vụ mới, facade phình to và khó test. Mỗi facade nên phục vụ một luồng nghiệp vụ nhất định.
- Facade nuốt lỗi subsystem và trả về lỗi chung: client không biết lỗi do kho hay do thanh toán, không khắc phục được. Hãy để lỗi subsystem lan rõ ràng hoặc đóng gói với mã lỗi ý nghĩa.
- Client bypass facade: một số client gọi trực tiếp subsystem, sau này đổi subsystem thì những client đó vỡ. Hãy tuỳ chọn: hoặc subsystem không công khai (package-private), hoặc mọi client đều qua facade.
- Facade trả generic exception mất chi tiết: ghi lại lý do lỗi trong log với mã subsystem để điều tra sau.

### Ví dụ đời thực

Hệ thống đặt vé máy bay của một công ty travel combines năm subsystem: kiểm tra ghế, tính giá, thanh toán, xuất vé, gửi email. Trước đây code mới gọi từng subsystem theo thứ tự, thêm quy tắc mới (ví dụ kiểm tra visa) phải sửa mọi client. Team viết facade {{BookingFacade.placeBooking()}} gom năm subsystem, client chỉ gọi một method. Kết quả: thêm quy tắc mới chỉ sửa facade, không chạm client; thời gian hướng dẫn người mới từ 1 tuần xuống 2 ngày, và số lỗi gọi thiếu bước (ví dụ quên gửi email) giảm xuống không.

### Trả lời mẫu khi phỏng vấn

"Khi hệ thống legacy gồm nhiều subsystem và code mới chỉ cần một luồng nghiệp vụ, tôi dùng Facade: class một cửa cung cấp method đơn giản, bên trong gọi nhiều subsystem theo đúng thứ tự, ví dụ {{placeOrder()}} kiểm tra kho, thanh toán, lưu đơn, gửi mail. Client chỉ gọi một method, không cần biết thứ tự hay lỗi của từng subsystem; nếu subsystem đổi, chỉ sửa facade. Facade khác Adapter ở chỗ Adapter đổi giao diện của một đối tượng (XML legacy sang JSON mới), còn Facade gom nhiều subsystem thành một giao diện đơn giản; có thể dùng adapter cho từng subsystem rồi facade gọi các adapter. Lỗi hay gặp là facade phình to thành làm hết mọi thứ, nuốt lỗi subsystem, hoặc client gọi trực tiếp subsystem để bypass facade. Ví dụ hệ thống đặt vé: facade gom kiểm tra ghế, tính giá, thanh toán, xuất vé, gửi email; nếu luồng chỉ còn một bước hoặc chỉ có một subsystem, facade chỉ thêm một lớp và không cần thiết."

> Senior tip: Facade là bước vào hệ thống legacy; sau này, khi cần tách hệ thống ra thành các service riêng, facade có thể trở thành strangler fig — từng phần subsystem chuyển sang service mới, facade điều phối lần lượt, và client không hề biết gì.

### Lỗi hay gặp khi trả lời câu này

- Nói Facade là "lớp wrapper chung chung" mà không ví dụ luồng gọi cụ thể và không nói được khi nào dùng.
- Không phân biệt Facade và Adapter, hoặc cho rằng Facade chỉ dùng cho legacy (Facade dùng cho mọi hệ thống phức tạp, không chỉ legacy).
- Quên nhắc rủi ro facade nuốt lỗi và client bypass facade.

`,
  follow: [
    'Facade nên gọi trực tiếp subsystem hay qua adapter cho từng subsystem?',
    'Khi nào Facade bắt đầu trở thành God Object, và bạn nhận diện bằng dấu hiệu nào?',
    'Facade có thể giữ trạng thái của luồng gọi giữa các method không? Nên hay không?',
  ],
  tags: ['Facade', 'structural pattern', 'legacy integration', 'subsystem'],
  refs: [
    { type: 'article', title: 'Facade Pattern (Refactoring.Guru)', url: 'https://refactoring.guru/design-patterns/facade' },
    { type: 'doc', title: 'Java SE 21 API Documentation', url: 'https://docs.oracle.com/en/java/javase/21/' },
  ],
  },
  {
    id: 'patterns-023',
    topic: 'patterns',
    level: 'senior',
    q: 'Yêu cầu đặt đơn phải qua nhiều bước kiểm tra (đơn hợp lệ, kho đủ hàng, không gian lận), và có thể bỏ qua bước hoặc thêm bước mà không sửa code cũ. Bạn áp dụng Chain of Responsibility thế nào, ví dụ Spring Filter chain?',
    a: `**Tóm tắt:** Chain of Responsibility (chuỗi trách nhiệm) là mẫu chuyển một yêu cầu dọc qua một chuỗi các bộ xử lý (handler); mỗi handler xử lý nếu biết cách, ngược lại truyền yêu cầu qua handler tiếp theo, cho đến khi xử lý xong hoặc hết chuỗi. Giống như màn xin phép trong công ty: nhân viên → trưởng phòng → giám đốc, mỗi người duyệt nếu nằm trong thẩm quyền, ngược lại truyền lên trên.

### Giải thích thuật ngữ lần đầu

- **Handler (bộ xử lý):** class có phương thức xử lý yêu cầu và giữ tham chiếu tới handler tiếp theo trong chuỗi.
- **Request (yêu cầu):** đối tượng mô tả việc cần làm, ví dụ yêu cầu đặt đơn kèm thông tin khách hàng và đơn hàng.
- **Chain (chuỗi):** danh sách handler nối tiếp nhau, yêu cầu chạy dọc từ handler đầu đến handler cuối.
- **Spring Filter chain:** chuỗi các filter trong servlet container (môi trường chạy ứng dụng web Java), mỗi filter xử lý request rồi gọi {{chain.doFilter()}} để chuyển qua filter tiếp theo; Spring Security có filter chain riêng cho bảo mật.

### Cái gì, tại sao cần, hoạt động thế nào

**Cái gì:** Mỗi handler implement một giao diện chung với method {{handle(request)}}. Handler kiểm tra yêu cầu: nếu xử lý được thì xử lý và có thể dừng, ngược lại gọi {{next.handle(request)}} để truyền qua handler tiếp theo.

**Tại sao cần:** Thêm bước kiểm tra mới không sửa handler cũ (chỉ thêm handler và nối vào chuỗi); có thể bật/tắt bước bằng cấu hình; mỗi handler chỉ quan tâm một việc, dễ test riêng.

**Hoạt động thế nào:** (1) Client gửi yêu cầu cho handler đầu. (2) Handler đầu xử lý phần mình, truyền sang handler thứ hai. (3) Lần lượt qua từng handler cho đến khi xử lý xong hoặc hết chuỗi. (4) Kết quả cuối trả về client.

### Ví dụ code: chuỗi kiểm tra đơn hàng

~~~java
interface OrderHandler {
    void setNext(OrderHandler next);
    ValidationResult handle(Order order);
}

class ValidationResult {
    final boolean ok;
    final String message;
    ValidationResult(boolean ok, String message) { this.ok = ok; this.message = message; }
}

class Order {
    final String id;
    final long customerId;
    final boolean isNewCustomer;
    Order(String id, long customerId, boolean isNewCustomer) {
        this.id = id; this.customerId = customerId; this.isNewCustomer = isNewCustomer;
    }
}

// Handler cơ bản: giữ handler tiếp theo
abstract class BaseOrderHandler implements OrderHandler {
    private OrderHandler next;
    public void setNext(OrderHandler next) { this.next = next; }
    protected ValidationResult pass(Order order) {
        return next == null ? new ValidationResult(true, "OK") : next.handle(order);
    }
}

// Bước kiểm tra đơn hợp lệ
class NullCheckHandler extends BaseOrderHandler {
    public ValidationResult handle(Order order) {
        if (order == null) return new ValidationResult(false, "Đơn trống");
        return pass(order);
    }
}

// Bước kiểm tra khách mới cần xác thực thêm
class NewCustomerCheckHandler extends BaseOrderHandler {
    public ValidationResult handle(Order order) {
        if (order.isNewCustomer) {
            System.out.println("Xác thực khách mới: " + order.customerId);
        }
        return pass(order);
    }
}

// Lắp chuỗi: null check -> kiểm tra khách mới -> hết chuỗi
OrderHandler chain = new NullCheckHandler();
OrderHandler step2 = new NewCustomerCheckHandler();
chain.setNext(step2);

ValidationResult result = chain.handle(new Order("ORD-1", 100L, true));
// result.ok == true, thông điệp "OK"
~~~

### Ví dụ Spring Filter chain

Trong Spring Boot, các filter servlet (ví dụ CORS, bảo mật, ghi log) được xếp thành chain. Mỗi filter nhận {{request}}, {{response}}, và {{FilterChain}}; filter xử lý phần mình rồi gọi {{chain.doFilter(request, response)}} để qua filter tiếp theo. Spring Security xây dựng một filter chain dài: filter CORS → filter CSRF → filter xác thực JWT → filter phân quyền → servlet thật. Thêm filter mới là đăng ký một bean {{Filter}}, Spring thêm vào đúng vị trí trong chain, không cần sửa filter cũ.

### Lỗi hay gặp khi áp dụng Chain of Responsibility

- Handler quên gọi {{next.handle()}}: yêu cầu bị hứng ở giữa, các bước sau không chạy (ví dụ quên kiểm tra gian lận).
- Thứ tự handler quan trọng: kiểm tra null phải trước khi truy cập trường của đơn; kiểm tra kho phải sau khi thanh toán hoặc trước, tùy quy tắc nghiệp vụ, sai thứ tự dẫn lỗi logic.
- Mỗi handler bắt hết exception và trả lỗi mờ: client không biết bước nào lỗi, khó điều tra. Hãy để lỗi lan ra hoặc gắn mã lỗi rõ ràng.
- Debug khó: lỗi xuất hiện ở handler cuối nhưng nguyên nhân có thể ở handler đầu; hãy log mã handler và yêu cầu ở mỗi bước.

### Ví dụ đời thực

Ứng dụng đặt vé của một hãng hàng không dùng chuỗi kiểm tra trước khi đặt vé: kiểm tra định dạng yêu cầu → kiểm tra khách hàng bị cấm → kiểm tra ghế còn trống → kiểm tra hạn mức thẻ → đặt vé. Khi mở wide-body máy bay mới, team thêm handler kiểm tra loại máy bay vào chuỗi mà không sửa các handler cũ. Kết quả: thêm quy tắc kiểm tra mới từ 1 ngày xuống 2 giờ, và trong 6 tháng không có trường hợp đặt vé trên máy bay hết ghế do bỏ sót bước kiểm tra.

### Trả lời mẫu khi phỏng vấn

"Khi một yêu cầu cần qua nhiều bước kiểm tra và muốn thêm, bớt, sắp xếp bước mà không sửa code cũ, tôi dùng Chain of Responsibility: mỗi handler xử lý phần mình rồi gọi handler tiếp theo, ví dụ null check, kiểm tra khách mới, kiểm tra kho. Trong Spring, filter chain làm đúng điều này: mỗi filter xử lý request rồi gọi chain.doFilter() qua filter tiếp theo; Spring Security có chain bảo mật dài từ CORS đến phân quyền. Tôi chọn pattern này khi nhiều handler có thể xử lý cùng yêu cầu và thứ tự cố định; nếu chỉ một handler xử lý, if-else đơn giản hơn. Lỗi hay gặp là handler quên gọi next làm yêu cầu bị hứng, thứ tự handler sai gây lỗi logic, và mỗi handler nuốt exception khiến client không biết bước nào lỗi. Tôi cũng phân biệt CoR với pipeline: pipeline chạy tất cả bước theo thứ tự và không cho dừng sớm, còn CoR cho phép bước nào dừng cũng được tùy quyết định; nếu yêu cầu phải qua đủ mọi bước chắc chắn thì pipeline trực tiếp dễ hiểu hơn."

> Senior tip: Chain of Responsibility phù hợp khi nhiều handler có thể xử lý cùng yêu cầu, thứ tự cố định, và muốn thêm/bớt bước linh hoạt. Nếu chỉ một handler xử lý yêu cầu, hoặc yêu cầu phải qua tất cả handler theo thứ tự nghiêm ngặt không thể bỏ qua, thì pipeline trực tiếp hoặc if-else rõ ràng hơn.

### Lỗi hay gặp khi trả lời câu này

- Chỉ nêu định nghĩa mà không ví dụ code và không nói được thứ tự handler quan trọng thế nào.
- Nhầm Chain of Responsibility và pipeline/decorator: CoR mỗi handler quyết định xử lý hay truyền tiếp, decorator bọc và thêm hành vi trước/sau, pipeline chạy tất cả bước theo thứ tự cố định.
- Quên nhắc rủi ro handler quên gọi next và handler bắt exception làm mất thông tin lỗi.

`,
  follow: [
    'Handler nào nên đứng đầu chuỗi kiểm tra đơn hàng và tại sao?',
    'Có thể bỏ qua toàn bộ chuỗi (không handler nào xử lý) thì client nhận kết quả gì?',
    'Spring Security filter chain khác chuỗi kiểm tra đơn hàng tùy viết ở điểm nào?',
  ],
  tags: ['Chain of Responsibility', 'behavioral pattern', 'filter chain', 'Spring Security'],
  refs: [
    { type: 'article', title: 'Chain of Responsibility Pattern (Refactoring.Guru)', url: 'https://refactoring.guru/design-patterns/chain-of-responsibility' },
    { type: 'doc', title: 'Spring Framework Reference', url: 'https://docs.spring.io/spring-framework/reference/' },
  ],
  },
  {
    id: 'patterns-024',
    topic: 'patterns',
    level: 'senior',
    q: 'Proxy pattern là gì, và các loại proxy (tạo đối tượng tốn kém, gọi qua mạng, kiểm tra quyền, lưu đệm) khác nhau thế nào? Trong Spring, @Transactional tạo proxy như thế nào, và khác biệt Proxy, Decorator, Adapter, Facade nằm ở đâu?',
    a: `**Tóm tắt:** Proxy (đại diện) là mẫu cung cấp một object đại diện thay cho object thật, giữ cùng giao diện, và kiểm soát quyền truy cập vào object thật trước khi gọi. Có nhiều loại: virtual proxy tạo đối tượng tốn kém chỉ khi thực sự cần, remote proxy gọi đối tượng trên máy khác qua mạng, protection proxy kiểm tra quyền trước khi cho gọi, caching proxy lưu kết quả để không gọi lại object thật. Trong Spring, bean có annotation {{@Transactional}} được Spring bọc bằng proxy: client gọi proxy, proxy mở transaction rồi gọi method thật (lời gọi {{this.method()}} trong cùng class bypass proxy — xem chi tiết tại câu patterns-005).

### Giải thích thuật ngữ lần đầu

- **Proxy (đại diện):** object đứng trước object thật, cùng giao diện, client gọi proxy chứ không gọi trực tiếp object thật.
- **Real subject (object thật):** object chứa business logic thật, proxy kiểm soát quyền truy cập vào nó.
- **Dynamic proxy (proxy động):** Java tạo proxy lúc chạy bằng {{java.lang.reflect.Proxy}}, không cần viết class proxy tay cho từng interface.
- **CGLIB:** thư viện Spring dùng để tạo proxy khi class không implements interface (tạo subclass lúc chạy); tên class proxy thường có hậu tố {{$$SpringCGLIB$$}}.
- **Client code (mã phía gọi):** đoạn code gọi dịch vụ, không cần biết mình đang gọi proxy hay object thật.

### Cái gì, tại sao cần, hoạt động thế nào

**Cái gì:** Proxy implements cùng giao diện với object thật, giữ tham chiếu tới object thật. Khi client gọi method trên proxy, proxy chạy thêm việc (ví dụ kiểm tra quyền, tạo đối tượng, gọi mạng, lưu đệm) trước/sau khi chuyển lời gọi cho object thật.

**Tại sao cần:** Che chi tiết khởi tạo tốn kém, che chi tiết gọi qua mạng, kiểm tra quyền tập trung, hoặc tránh gọi object thật khi đã có kết quả trong đệm. Client không cần đổi code khi thêm proxy.

**Hoạt động thế nào:** (1) Client gọi method trên proxy. (2) Proxy làm việc bổ sung (ví dụ kiểm tra quyền). (3) Nếu được phép, proxy chuyển lời gọi cho object thật. (4) Proxy nhận kết quả, có thể làm thêm việc (ví dụ lưu đệm), trả về client.

### Các loại proxy chính

| Loại proxy | Mục đích | Ví dụ |
|---|---|---|
| Virtual proxy | Tạo đối tượng tốn kém chỉ khi cần | Proxy đại diện cho báo cáo lớn, chỉ đọc file khi client hỏi dữ liệu |
| Remote proxy | Gọi đối tượng trên máy khác qua mạng | Stub gọi dịch vụ thanh toán qua HTTP/gRPC |
| Protection proxy | Kiểm tra quyền trước khi cho gọi | Proxy kiểm tra vai trò nhân viên trước khi gọi method xóa đơn |
| Caching proxy | Lưu kết quả, không gọi lại object thật | Proxy tra cứu mã ngân hàng, lưu kết quả 5 phút |
| Smart reference proxy | Công việc bổ sung khi tham chiếu object | Đếm số lần gọi, khóa object khi đang dùng |

### Ví dụ code: protection proxy kiểm tra quyền

~~~java
interface OrderService {
    void cancelOrder(String orderId, String staffRole);
}

class RealOrderService implements OrderService {
    public void cancelOrder(String orderId, String staffRole) {
        System.out.println("Hủy đơn thật: " + orderId);
    }
}

// Protection proxy: chỉ cho phép role "MANAGER" hủy đơn
class OrderServiceProxy implements OrderService {
    private final OrderService real; // object thật
    OrderServiceProxy(OrderService real) { this.real = real; }

    public void cancelOrder(String orderId, String staffRole) {
        if (!"MANAGER".equals(staffRole)) {
            throw new SecurityException("Chỉ quản lý mới được hủy đơn");
        }
        real.cancelOrder(orderId, staffRole); // gọi object thật
    }
}

// Client dùng proxy như OrderService bình thường
OrderService service = new OrderServiceProxy(new RealOrderService());
service.cancelOrder("ORD-1", "MANAGER"); // thành công
service.cancelOrder("ORD-2", "STAFF");   // ném SecurityException
~~~

### Proxy trong Spring với @Transactional

Spring khởi tạo bean có annotation AOP (ví dụ {{@Transactional}}, {{@Cacheable}}, {{@Async}}) bằng cách bọc bean bằng proxy. Nếu bean implements interface, Spring dùng JDK dynamic proxy; nếu không, Spring dùng CGLIB tạo subclass. Client nhận proxy từ Spring container, gọi method → proxy mở transaction → gọi method thật → commit hoặc rollback. Lưu ý quan trọng: gọi {{this.method()}} trong cùng class là đi thẳng vào object thật, không qua proxy, nên {{@Transactional}} trên method được gọi bị bỏ qua (xem chi tiết cách khắc phục tại câu patterns-005).

### Bảng so sánh Proxy, Decorator, Adapter, Facade

| Pattern | Mục đích chính | Giữ giao diện? | Số đối tượng |
|---|---|---|---|
| Proxy | Kiểm soát quyền truy cập vào object thật | Có | Một object thật |
| Decorator | Thêm trách nhiệm mới cho object | Có | Nhiều lớp bọc |
| Adapter | Đổi giao diện của một đối tượng | Không (đổi giao diện) | Một đối tượng |
| Facade | Đơn giản hóa nhiều subsystem | Có (giao diện mới đơn giản) | Nhiều subsystem |

### Lỗi hay gặp khi áp dụng Proxy

- Proxy Spring chỉ hoạt động khi client gọi qua bean được tiêm từ container; gọi {{this.method()}} bypass proxy, annotation AOP không chạy.
- Method {{private}} hoặc {{final}} không bị proxy (proxy không thể ghi đè), nên annotation AOP trên method đó không có hiệu lực.
- Proxy thêm chi phí nhỏ (một lời gọi method thêm) và làm stack trace dài hơn khi lỗi; không nên đặt proxy ở những chỗ gọi hàng triệu lần mỗi giây nếu không cần.
- Protection proxy kiểm tra quyền nhưng quên kiểm tra trên mọi method: attacker gọi method không có proxy.

### Ví dụ đời thực

Hệ thống thanh toán của một ngân hàng dùng protection proxy cho method {{transfer()}}: proxy kiểm tra vai trò nhân viên và giới hạn số tiền từng lần giao dịch trước khi gọi service thật. Kết quả: không nhân viên cấp dưới nào có thể chuyển quá 500 triệu đồng mỗi lần, và các vụ cố tình sai hệ thống giảm từ 4 vụ/tháng xuống không trong 6 tháng. Cùng hệ thống cũng dùng caching proxy cho tra cứu mã ngân hàng (không đổi thường), giảm khoảng 70% gọi truy vấn cơ sở dữ liệu cho bảng tra cứu này.

### Trả lời mẫu khi phỏng vấn

"Proxy là object đại diện đứng trước object thật, cùng giao diện, kiểm soát quyền truy cập trước khi gọi: virtual proxy tạo đối tượng tốn kém khi cần, remote proxy gọi qua mạng, protection proxy kiểm tra quyền, caching proxy lưu kết quả, smart reference proxy đếm số lần tham chiếu. Trong Spring, bean có {{@Transactional}} được Spring bọc bằng proxy (JDK dynamic proxy nếu bean implements interface, CGLIB nếu không); client gọi proxy, proxy mở transaction rồi gọi method thật, nhưng gọi this.method() trong cùng class bypass proxy — xem chi tiết tại câu patterns-005. Proxy khác Decorator (thêm trách nhiệm), Adapter (đổi giao diện), Facade (đơn giản hóa nhiều subsystem). Lỗi hay gặp: gọi this bypass proxy, method private/final không bị proxy, và proxy làm stack trace dài hơn. Một điểm dễ sai: Spring Boot mặc định dùng JDK proxy khi bean implements interface; CGLIB chỉ khi bật spring.aop.proxy-target-class=true hoặc bean không có interface. Và proxy chỉ chặn gọi qua bean, không chặn gọi nội bộ trong class."

> Senior tip: Khi thấy tên class bean chứa {{$$SpringCGLIB$$}} nghĩa là bean đang chạy qua proxy CGLIB. Nếu method là {{private}} hoặc {{final}}, annotation AOP như {{@Transactional}} hay {{@Cacheable}} không áp dụng vì proxy không thể ghi đè method đó; hãy đổi thành {{public}} không final hoặc tách method sang bean riêng.

### Lỗi hay gặp khi trả lời câu này

- Chỉ nói định nghĩa abstract mà không ví dụ từng loại proxy và không nói được Spring tạo proxy thế nào.
- Nhầm Proxy với Decorator: cả hai bọc object, nhưng Proxy kiểm soát truy cập (có thể không gọi object thật), Decorator luôn gọi object thật và thêm hành vi.
- Quên nhắc việc gọi this.method() trong Spring bypass proxy, gây @Transactional không chạy.

`,
  follow: [
    'Khi nào chọn JDK dynamic proxy và khi nào chọn CGLIB trong Spring?',
    'Proxy khác Decorator ở điểm nào, và có thể kết hợp hai pattern không?',
    'Nếu protection proxy quên kiểm tra trên một method mới, attacker tấn công thế nào?',
  ],
  tags: ['Proxy', 'structural pattern', 'Spring AOP', 'dynamic proxy', 'CGLIB'],
  refs: [
    { type: 'article', title: 'Proxy Pattern (Refactoring.Guru)', url: 'https://refactoring.guru/design-patterns/proxy' },
    { type: 'doc', title: 'Java SE 21 API Documentation', url: 'https://docs.oracle.com/en/java/javase/21/' },
  ],
  },
  {
    id: 'patterns-025',
    topic: 'patterns',
    level: 'senior',
    q: 'Đơn hàng có trạng thái NEW, PAID, SHIPPED, DELIVERED, CANCELLED, mỗi trạng thái cho phép hành động khác nhau (hủy đơn, giao hàng, xác nhận thanh toán). Bạn áp dụng State pattern thế nào để tránh switch lớn, và khác Strategy ở điểm nào?',
    a: `**Tóm tắt:** State (trạng thái) là mẫu cho phép một object thay đổi hành vi khi trạng thái bên trong đổi, như thể object đổi class. Mỗi trạng thái là một class cùng giao diện, object chính (context) phân công việc cho state object hiện tại. Giống như máy bán tự động: ở trạng thái "hết hàng" thì nhấn nút không phát thức gì, ở trạng thái "có hàng" thì nhấn nút mới phát thức; máy không đổi class, chỉ trạng thái bên trong thay đổi.

### Giải thích thuật ngữ lần đầu

- **State (trạng thái):** tình trạng của object tại một thời điểm, ví dụ đơn hàng ở trạng thái NEW hay PAID.
- **Context (bối ngữ):** object chính giữ trạng thái hiện tại và ủy quyền việc làm cho state object, ví dụ class Order.
- **Transition (chuyển trạng thái):** chuyển từ trạng thái này sang trạng thái khác, ví dụ NEW → PAID khi khách thanh toán.
- **Finite state machine (máy trạng thái hữu hạn):** mô hình có số trạng thái hữu hạn, chuyển theo quy tắc rõ ràng; đơn hàng với các trạng thái NEW, PAID, SHIPPED... là một finite state machine.
- **Terminal state (trạng thái cuối cùng):** trạng thái không chuyển sang trạng thái nào khác nữa, ví dụ DELIVERED hoặc CANCELLED.

### Cái gì, tại sao cần, hoạt động thế nào

**Cái gì:** Thay vì viết switch trên trạng thái trong mọi method, mỗi trạng thái thành một class implements giao diện State với các method như {{pay()}}, {{ship()}}, {{cancel()}}. Order giữ tham chiếu tới state hiện tại; gọi {{order.pay()}} thực chất gọi {{state.pay(order)}} của state hiện tại, và state đó có thể chuyển Order sang state mới.

**Tại sao cần:** Tránh switch lớn rải rác ở nhiều chỗ; khi thêm trạng thái mới chỉ thêm class state, không sửa các state cũ (giảm rủi ro làm vỡ trạng thái cũ); mỗi state test riêng dễ dàng.

**Hoạt động thế nào:** (1) Order khởi tạo với state NEW. (2) Client gọi {{order.pay()}} → Order chuyển gọi cho {{NewState.pay(order)}} → NewState kiểm tra điều kiện, nếu hợp lệ chuyển Order thành state PAID. (3) Lần sau gọi {{order.ship()}} → PaidState xử lý, chuyển sang SHIPPED. Mỗi state chỉ cho phép các hành động hợp lý của chính nó.

### Ví dụ code: trạng thái đơn hàng

~~~java
interface OrderState {
    void pay(Order order);
    void ship(Order order);
    void cancel(Order order);
}

class Order {
    private OrderState state;
    private String id;
    Order(String id) {
        this.id = id;
        this.state = new NewState(); // bắt đầu từ NEW
    }
    void setState(OrderState state) { this.state = state; }
    void pay() { state.pay(this); }
    void ship() { state.ship(this); }
    void cancel() { state.cancel(this); }
}

class NewState implements OrderState {
    public void pay(Order order) {
        System.out.println("Thanh toán đơn " + order.id + ", chuyển sang PAID");
        order.setState(new PaidState());
    }
    public void ship(Order order) {
        throw new IllegalStateException("Chưa thanh toán, không thể giao hàng");
    }
    public void cancel(Order order) {
        System.out.println("Hủy đơn " + order.id + ", chuyển sang CANCELLED");
        order.setState(new CancelledState());
    }
}

class PaidState implements OrderState {
    public void pay(Order order) {
        throw new IllegalStateException("Đã thanh toán rồi");
    }
    public void ship(Order order) {
        System.out.println("Giao hàng đơn " + order.id + ", chuyển sang SHIPPED");
        order.setState(new ShippedState());
    }
    public void cancel(Order order) {
        throw new IllegalStateException("Đã thanh toán, cần quy trình hoàn trả");
    }
}

class ShippedState implements OrderState {
    public void pay(Order order) { throw new IllegalStateException("Đã giao, không thanh toán thêm"); }
    public void ship(Order order) { throw new IllegalStateException("Đã giao rồi"); }
    public void cancel(Order order) { throw new IllegalStateException("Đã giao, không hủy được"); }
}

class CancelledState implements OrderState {
    public void pay(Order order) { throw new IllegalStateException("Đã hủy, không thanh toán được"); }
    public void ship(Order order) { throw new IllegalStateException("Đã hủy, không giao được"); }
    public void cancel(Order order) { throw new IllegalStateException("Đã hủy rồi"); }
}

// Dùng
Order order = new Order("ORD-1");
order.pay();   // NEW -> PAID
order.ship();  // PAID -> SHIPPED
order.cancel();// SHIPPED -> ném lỗi: đã giao, không hủy được
~~~

### State khác Strategy ở điểm nào

| Điểm | State | Strategy |
|---|---|---|
| Ai chọn | Context tự chọn state tùy trạng thái bên trong | Client chọn strategy trực tiếp |
| Đổi lúc chạy | State có thể tự chuyển context sang state mới | Strategy cố định trong lúc dùng, client đổi nếu muốn |
| Mối quan hệ | State có transition giữa các trạng thái | Strategies độc lập nhau, không chuyển qua lại |
| Ví dụ | Trạng thái đơn hàng NEW → PAID | Chọn phương thức thanh toán: tiền mặt hoặc thẻ |

### Lỗi hay gặp khi áp dụng State

- Logic chuyển trạng thái rải rác ở nhiều class state, khó nhìn toàn bộ quy tắc chuyển (NEW→PAID, PAID→SHIPPED...). Hãy để chuyển trạng thái tập trung ở một chỗ (ví dụ context kiểm tra bảng chuyển, hoặc state chỉ gọi method chuyển trên context).
- State object giữ dữ liệu của đơn hàng thì không chia sẻ được giữa nhiều đơn. State nên stateless: chỉ chứa logic, dữ liệu đơn hàng nằm trong Order, truyền qua tham số method.
- Hai luồng xử lý cùng một đơn hàng đồng thời gây race condition trên state; hãy khóa order hoặc đảm bảo một đơn chỉ xử lý một lúc.
- Quên trạng thái terminal: DELIVERED hoặc CANCELLED không cho phép chuyển nữa, phải ném lỗi rõ ràng nếu client gọi lại.

### Ví dụ đời thực

Hệ thống đơn hàng của một siêu thị online có khoảng 50.000 đơn/giờ, trạng thái NEW, PAID, SHIPPED, DELIVERED, CANCELLED. Trước đây mỗi method (hủy, giao, xác nhận) đều có switch trên trạng thái, thêm trạng thái "HOAN_TRA" phải sửa 4 method và có lần quên một nhánh dẫn đến giao hàng cho đơn đã hủy. Team refactor sang State: mỗi trạng thái một class, thêm trạng thái mới chỉ thêm class. Kết quả: thêm trạng thái hoàn trả từ 1 ngày xuống 2 giờ, và trong 6 tháng không còn trường hợp thực hiện hành động trên đơn ở trạng thái không hợp lệ.

### Trả lời mẫu khi phỏng vấn

"Khi một object hành vi khác nhau tùy trạng thái và muốn tránh switch lớn trên trạng thái, tôi dùng State: mỗi trạng thái là một class cùng giao diện, context phân công việc cho state hiện tại, ví dụ đơn hàng NEW chỉ cho phép thanh toán và hủy, PAID chỉ cho phép giao hàng. Khi gọi order.pay(), context chuyển gọi cho state hiện tại, state đó có thể chuyển context sang trạng thái mới. State khác Strategy ở chỗ context tự chọn state tùy trạng thái bên trong, còn Strategy là client chọn trực tiếp; state có chuyển qua lại giữa các trạng thái, strategies độc lập. State nên stateless để chia sẻ giữa nhiều đơn, dữ liệu đơn nằm trong context. Lỗi hay gặp là logic chuyển trạng thái rải rác, state lưu dữ liệu đơn gây race condition, và quên chặn hành động trên trạng thái terminal."

> Senior tip: State object nên stateless (chỉ chứa logic, không dữ liệu đơn hàng) để có thể dùng chung như singleton cho mọi đơn; dữ liệu đơn hàng nằm trong Order và truyền vào qua tham số method. Nếu trạng thái phức tạp với nhiều quy tắc chuyển, hãy vẽ bảng chuyển trạng thái và thêm test cho mọi cặp trạng thái có thể chuyển, không chỉ đường chính.

### Lỗi hay gặp khi trả lời câu này

- Chỉ nêu định nghĩa mà không ví dụ code và không nói được cách context chuyển state như thế nào.
- Nhầm State với Strategy: cả hai dùng interface, nhưng State là context tự thay đổi state bên trong, Strategy là client chọn strategy.
- Quên nhắc state nên stateless và rủi ro khi nhiều luồng xử lý cùng một đơn.

`,
  follow: [
    'State object nên stateless hay có trạng thái? Vì sao?',
    'Thêm trạng thái mới (ví dụ HOAN_TRA) cần sửa class nào trong thiết kế trên?',
    'State pattern khác finite state machine trong lý thuyết đâu?',
  ],
  tags: ['State', 'behavioral pattern', 'state machine', 'finite state machine'],
  refs: [
    { type: 'article', title: 'State Pattern (Refactoring.Guru)', url: 'https://refactoring.guru/design-patterns/state' },
    { type: 'doc', title: 'Java SE 21 API Documentation', url: 'https://docs.oracle.com/en/java/javase/21/' },
  ],
  },
  {
    id: 'patterns-026',
    topic: 'patterns',
    level: 'lead',
    q: 'Một class làm hết mọi thứ (lưu DB, gửi mail, tính tiền, kiểm tra quyền) và mọi class khác phụ thuộc nó. Đây là God Object, và bạn giải quyết thế nào khi làm lead?',
    a: `**Tóm tắt:** God Object (đối tượng thần) là anti-pattern: một class quá lớn, phụ trách quá nhiều việc không liên quan với nhau, khiến mọi thay đổi đều phải chạm vào nó và khó test. Giống như một nhân viên đồng thời là kế toán, giao hàng, chăm sóc khách hàng, và bảo vệ — mọi việc đều đổ về cùng một người, ai nghỉ hoặc làm sai thì cả hệ thống bị ảnh hưởng.

### Giải thích thuật ngữ lần đầu

- **God Object (đối tượng thần):** class quá lớn, làm quá nhiều việc không liên quan, các class khác đều phụ thuộc vào nó.
- **SRP (Single Responsibility Principle - nguyên tắc trách nhiệm đơn lẻ):** một class nên có một, và chỉ một, lý do để thay đổi. Ví dụ class tính tiền chỉ thay đổi khi quy tắc tính tiền đổi, không thay đổi khi giao diện gửi mail đổi.
- **Cohesion (tính gắn kết):** mức độ các method trong class phục vụ cùng một mục đích. Cohesion cao là tốt; class có cohesion thấp (làm nhiều chuyện khác nhau) là dấu hiệu God Object.
- **Coupling (tính liên kết):** mức độ class này phụ thuộc vào class khác. Coupling cao với God Object nghĩa là sửa God Object làm vỡ nhiều class.

### Cái gì, tại sao cần, hoạt động thế nào

**Cái gì:** God Object thường có vài trăm đến vài nghìn dòng, nhiều field, và method phục vụ nhiều lĩnh vực khác nhau (lưu DB, gửi mail, tính tiền, kiểm tra quyền...). Các class khác gọi God Object cho hầu hết mọi việc.

**Tại sao cần:** Sửa một chỗ trong God Object dễ làm vỡ chỗ khác (regression/hoàn ngược); test phải khởi tạo nhiều thứ giả không cần thiết; người mới vào team cần nhiều tuần mới hiểu God Object; nhiều developer sửa cùng God Object gây xung đột merge.

**Hoạt động thế nào:** (1) Nhận diện God Object: class trên 300-400 dòng, hơn 10-12 method, field nhiều, method phục vụ nhiều domain không liên quan. (2) Tách từng nhóm method liên quan thành class riêng, mỗi class một interface. (3) God Object trở thành facade gọi các class nhỏ, hoặc xóa hoàn toàn. (4) Tiêm các class nhỏ vào client qua constructor thay vì gọi God Object.

### Ví dụ code: trước và sau tách God Object

~~~java
// TRƯỚC: God Object làm quá nhiều việc
class OrderManager {
    void saveOrder(Order order) { /* lưu DB */ }
    void sendEmail(String email, String content) { /* gửi mail */ }
    Money calculateFee(Order order) { /* tính tiền */ }
    boolean checkPermission(String staff, String action) { /* kiểm tra quyền */ }
    void exportExcel(List<Order> orders) { /* xuất file */ }
    // ... hơn 20 method khác
}

// SAU: tách theo trách nhiệm, mỗi class một interface
interface OrderRepository {
    void save(Order order);
}
class OrderRepositoryImpl implements OrderRepository {
    public void save(Order order) { /* lưu DB */ }
}

interface EmailService {
    void send(String email, String content);
}
class EmailServiceImpl implements EmailService {
    public void send(String email, String content) { /* gửi mail */ }
}

interface FeeCalculator {
    Money calculate(Order order);
}
class FeeCalculatorImpl implements FeeCalculator {
    public Money calculate(Order order) { /* tính tiền */ }
}

// Facade đơn giản cho client (tùy chọn)
class OrderFacade {
    private final OrderRepository orders;
    private final EmailService email;
    private final FeeCalculator fee;
    OrderFacade(OrderRepository orders, EmailService email, FeeCalculator fee) {
        this.orders = orders; this.email = email; this.fee = fee;
    }
    void placeOrder(Order order, String customerEmail) {
        orders.save(order);
        email.send(customerEmail, "Đơn hàng đã nhận");
    }
}
~~~

### Lỗi hay gặp khi giải quyết God Object

- Tách theo class nhưng vẫn chèn logic chung vào mỗi class (tách hình thức, không giảm thật sự được phức tạp).
- Tách quá nhiều tạo rất nhiều class nhỏ (over-engineering): class chỉ 2-3 method, khó đi theo hơn God Object.
- Không có test khi tách: tách xong không biết hành vi có đổi không; hãy viết characterization test (test ghi lại hành vi hiện tại) trước khi tách (xem câu patterns-002).
- Giữ God Object làm facade nhưng client vẫn gọi trực tiếp các class nhỏ một cách không nhất quán; hãy quyết định client qua facade hay gọi trực tiếp, và giữ nguyên một cách.

### Ví dụ đời thực

Hệ thống bán lẻ có class {{OrderService}} khoảng 1.200 dòng làm hết: lưu đơn, tính phí, gửi mail, kiểm tra kho, xuất báo cáo. Mỗi lần thêm loại phí mới phải sửa class này, và một lỗi trong hàm tính phí làm ảnh hưởng 12 service con gọi chung. Team tách thành 6 class theo trách nhiệm: {{OrderRepository}}, {{FeeCalculator}}, {{EmailService}}, {{InventoryService}}, {{OrderValidator}}, {{OrderFacade}}. Kết quả: thêm loại phí mới từ 5 ngày xuống 1 ngày, thời gian hướng dẫn người mới từ 2 tuần xuống 3 ngày, và lỗi tính phí lan truyền giảm khoảng 80%.

### Trả lời mẫu khi phỏng vấn

"Khi gặp một class làm quá nhiều việc không liên quan và mọi class phụ thuộc vào nó, đó là God Object — anti-pattern vi phạm nguyên tắc trách nhiệm đơn lẻ. Tôi nhận diện bằng các dấu hiệu: class trên 300-400 dòng, hơn 10 method, method phục vụ nhiều domain khác nhau. Cách giải quyết: viết characterization test để khóa hành vi hiện tại, rồi tách từng nhóm method liên quan thành class riêng, mỗi class một interface, tiêm vào client qua constructor; God Object có thể trở thành facade đơn giản hoặc bị xóa hoàn toàn. Lỗi hay gặp là tách hình thức không giảm phức tạp, tách quá nhiều thành nhiều class nhỏ, và tách mà không có test bảo vệ. Trong kinh nghiệm, class OrderService 1.200 dòng tách thành 6 class giúp thêm loại phí mới từ 5 ngày xuống 1 ngày và giảm lỗi tính phí khoảng 80%."

> Senior tip: Đo trước khi quyết định: số file phải sửa cho một thay đổi điển hình, số method của class, và thời gian người mới hiểu luồng. Class trên 300-400 dòng hoặc hơn 10-12 method là tín hiệu nên xem xét tách; nhưng đừng tách class 2 method chỉ vì "theo quy tắc" — phải có bằng chứng là class đang gây đau thật (sửa nhiều chỗ, test khó, bug lan truyền).

### Lỗi hay gặp khi trả lời câu này

- Chỉ nói "God Object xấu, hãy tách ra" mà không ví dụ và không nói được cách tách, test, và khi nào dừng.
- Không phân biệt SRP và "tách class để tách": tách class 2-3 method không cần thiết là over-engineering, khác tách God Object có bằng chứng đau thật.
- Quên nhắc việc viết test trước khi tách (characterization test) để đảm bảo không đổi hành vi.

`,
  follow: [
    'Class trên bao nhiêu dòng thì được coi là God Object? Số này có quy tắc cứng không?',
    'Tách God Object xong, client gọi qua facade hay gọi trực tiếp từng class nhỏ?',
    'Làm sao biết đã tách đủ, chưa over-engineering?',
  ],
  tags: ['God Object', 'anti-pattern', 'SRP', 'refactoring'],
  refs: [
    { type: 'article', title: 'God Object (Wiki C2)', url: 'https://wiki.c2.com/?GodObject' },
    { type: 'doc', title: 'Java SE 21 API Documentation', url: 'https://docs.oracle.com/en/java/javase/21/' },
  ],
  },
  {
    id: 'patterns-027',
    topic: 'patterns',
    level: 'lead',
    q: 'Làm sao Spring bean mặc định singleton và nếu lưu trạng thái yêu cầu vào field của bean thì sao? Lạm dụng Singleton là gì, và khi nào singleton là ổn?',
    a: `**Tóm tắt:** Singleton là mẫu đảm bảo chỉ có một instance của class trong toàn ứng dụng, và cung cấp điểm truy cập toàn cục tới instance đó. Lạm dụng Singleton là dùng Singleton để lưu trạng thái toàn cục (global state), đặc biệt là trạng thái theo từng yêu cầu, gây lỗi khi nhiều yêu cầu chạy đồng thời và khó test. Trong Spring, bean mặc định là singleton, nên service/controller không được lưu dữ liệu yêu cầu vào field.

### Giải thích thuật ngữ lần đầu

- **Singleton (mẫu đơn thể):** đảm bảo chỉ có một instance của class, cung cấp phương thức truy cập toàn cục (ví dụ {{getInstance()}}).
- **Instance (thể hiện):** một đối tượng được tạo từ class, có trạng thái riêng (trong Java, field của instance).
- **Global state (trạng thái toàn cục):** dữ liệu được chia sẻ ở một chỗ mà mọi phần code đều truy cập được, ví dụ biến static; dễ gây lỗi vì mọi nơi đều có thể đọc/ghi.
- **Stateless (không trạng thái):** object không lưu dữ liệu thay đổi theo từng lần gọi; mọi dữ liệu cần thiết truyền qua tham số method. Stateless object an toàn khi dùng chung giữa nhiều luồng.
- **Thread safety (an toàn luồng):** nhiều luồng truy cập cùng dữ liệu mà không gây kết quả sai; singleton lưu trạng thái yêu cầu thường không thread-safe.
- **Scope (phạm vi):** trong Spring, quy định instance bean được tạo bao nhiêu và tồn tại bao lâu (singleton = một instance, request = một instance cho mỗi yêu cầu HTTP).

### Cái gì, tại sao cần, hoạt động thế nào

**Cái gì:** Classic Singleton có constructor private, field static giữ instance duy nhất, method static {{getInstance()}} trả instance đó. Mọi client dùng cùng một instance.

**Tại sao cần:** Singleton thích hợp cho đối tượng chỉ cần một bản và không lưu trạng thái yêu cầu (kết nối database, HTTP client, cache cấu hình). Sai dùng singleton để lưu trạng thái yêu cầu (ví dụ đơn hàng hiện tại của nhân viên) thì hai yêu cầu cùng lúc ghi đè lẫn nhau — lỗi race condition rất khó tìm.

**Hoạt động thế nào:** (1) Lần đầu gọi {{getInstance()}} tạo instance, lưu vào field static. (2) Các lần sau trả instance đã có. (3) Nếu instance lưu {{currentOrder}}, yêu cầu A ghi đơn A, yêu cầu B ghi đơn B vào cùng field → đơn A đọc được đơn B, dữ liệu bị trộn.

### Ví dụ code: singleton ổn và singleton hỏng

~~~java
// SỬ DỤNG SINGLETON ĐÚNG: cache tỷ giá, chỉ đọc, không trạng thái theo yêu cầu
class ExchangeRateCache {
    private static final ExchangeRateCache INSTANCE = new ExchangeRateCache();
    private ExchangeRateCache() {}
    static ExchangeRateCache getInstance() { return INSTANCE; }
    // chỉ đọc, hoặc có cơ chế đồng bộ khi ghi
    double getRate(String from, String to) { return 24000.0; }
}

// SỬ DỤNG SINGLETON SAI: lưu trạng thái theo yêu cầu vào field
class OrderContext {
    private static final OrderContext INSTANCE = new OrderContext();
    private OrderContext() {}
    static OrderContext getInstance() { return INSTANCE; }
    private Order currentOrder; // TRÁNH: trạng thái theo yêu cầu trong singleton
    void setCurrentOrder(Order order) { this.currentOrder = order; }
    Order getCurrentOrder() { return currentOrder; }
}
// Yêu cầu A: setCurrentOrder(orderA); yêu cầu B: setCurrentOrder(orderB);
// Lúc A đọc getCurrentOrder() có thể nhận orderB -> dữ liệu bị trộn
~~~

### Trong Spring: bean singleton và scope

Spring bean mặc định là singleton: một instance dùng chung cho toàn ứng dụng. Do đó:

- Bean stateless (không lưu trạng thái yêu cầu) là ổn: service tính toán, repository, client gọi API ngoài.
- Bean lưu dữ liệu yêu cầu vào field là hỏng: hai request cùng lúc sẽ trộn dữ liệu.
- Giải pháp khi cần trạng thái theo yêu cầu: truyền dữ liệu qua tham số method, hoặc dùng bean có scope {{request}} (tạo instance cho mỗi yêu cầu HTTP), hoặc {{ThreadLocal}} (nhớ xóa trong {{finally}} để tránh rò rỉ bộ nhớ). Mỗi cách có chi phí: scope request tạo thêm proxy, {{ThreadLocal}} dễ quên xóa gây rò rỉ.

### Lỗi hay gặp khi sử dụng Singleton

- Singleton kết nối database/HTTP client là ổn (không trạng thái, thread-safe); singleton lưu {{List<Order>}} của người dùng hiện tại là hỏng.
- Test dùng Singleton thì các test ảnh hưởng lẫn nhau (chia sẻ instance); hãy tiêm dependency thay vì gọi {{getInstance()}} trong test.
- Singleton trong Spring là bean quản lý bởi container, không phải viết {{getInstance()}} tay; hãy tiêm qua constructor.
- Quên xóa {{ThreadLocal}} sau dùng: dữ liệu yêu cầu cũ còn lưu, request sau đọc được dữ liệu của request trước.

### Ví dụ đời thực

Service tính phí vận chuyển của một hệ thống logistics lưu {{lastCalculatedFee}} vào field của singleton bean. Hai đơn hàng cùng lúc được tính: đơn A phí 30.000, đơn B phí 80.000; do hai đơn dùng cùng bean, fee của đơn A bị ghi bởi fee của đơn B, khoảng 1,2% đơn hàng bị tính sai phí trên 10.000 đơn/giờ. Team refactor: trả phí qua giá trị trả về của method thay vì lưu field, bean không trạng thái. Kết quả: không còn trường hợp tính sai phí do trộn dữ liệu, và hệ thống tiếp tục xử lý 10.000 đơn/giờ mà không cần thêm instance bean.

### Trả lời mẫu khi phỏng vấn

"Singleton đảm bảo chỉ có một instance của class trong ứng dụng, dùng cho đối tượng chỉ cần một bản và không lưu trạng thái yêu cầu, ví dụ cache, kết nối database. Lạm dụng Singleton là lưu trạng thái toàn cục, đặc biệt trạng thái theo yêu cầu vào field singleton; vì Spring bean mặc định là singleton, hai request cùng lúc sẽ ghi đè dữ liệu lẫn nhau, gây race condition khó tìm. Ví dụ service tính phí lưu phí vào field singleton khiến 1,2% đơn bị tính sai. Cách sửa: trả kết quả qua tham số method, hoặc dùng bean scope request, hoặc ThreadLocal nhớ xóa sau dùng. Khi phỏng vấn, tôi nhấn mạnh singleton stateless là ổn, singleton stateful theo yêu cầu là hỏng; test dùng singleton thì các test ảnh hưởng lẫn nhau, nên tiêm dependency thay vì gọi getInstance(). Singleton đúng khi là cache cấu hình, HTTP client, connection pool; sai khi là giỏ hàng, ngân sách phiên, trạng thái người dùng."

> Senior tip: Khi cần trạng thái theo yêu cầu trong singleton bean Spring, đừng đóng vào field. Ba lựa chọn: truyền context object qua tham số method (sạch nhất), dùng bean @Scope("request") (tạo thêm proxy, phù hợp dữ liệu phức tạp), hoặc ThreadLocal (nhớ xóa trong finally, dễ gây rò rỉ nếu quên). Mỗi cách có chi phí, hãy chọn theo mức độ phức tạp của dữ liệu yêu cầu.

### Lỗi hay gặp khi trả lời câu này

- Chỉ nói "Singleton xấu" mà không phân biệt singleton stateless (ổn) và singleton stateful theo yêu cầu (hỏng).
- Không nói rõ rủi ro race condition khi nhiều request cùng lúc ghi vào field singleton.
- Quên nhắc việc test khó khi dùng Singleton, và các giải pháp thay thế (scope request, tham số method, ThreadLocal).

`,
  follow: [
    'Bean stateless trong Spring có thể chia sẻ giữa nhiều request không? Vì sao?',
    'ThreadLocal và bean scope request khác nhau thế nào, chọn cái nào khi nào?',
    'Test unit service singleton cần mock dependency hay tạo bean mới mỗi test?',
  ],
  tags: ['Singleton', 'anti-pattern', 'global state', 'thread safety', 'Spring scope'],
  refs: [
    { type: 'article', title: 'Singleton Pattern (Refactoring.Guru)', url: 'https://refactoring.guru/design-patterns/singleton' },
    { type: 'doc', title: 'Java SE 21 API Documentation', url: 'https://docs.oracle.com/en/java/javase/21/' },
  ],
  },
  {
    id: 'patterns-028',
    topic: 'patterns',
    level: 'mid',
    q: 'Code cũ có switch lớn theo loại thông báo (email/SMS/push) trong một method, thêm kênh mới phải sửa method và test lại các kênh cũ. Bạn refactor thành pattern nào, bước nào, và đảm bảo không vỡ hành vi?',
    a: `**Tóm tắt:** Refactor code bẩn sang pattern là việc thay đổi cấu trúc code mà không đổi hành vi bên ngoài, áp dụng mẫu thiết kế thích hợp để code dễ mở rộng và test hơn. Quy trình chuẩn: viết test bảo vệ (characterization test) trước khi động code → tách nhỏ từng bước (extract method) → áp dụng pattern (ví dụ Strategy cho switch theo loại) → chạy test lại sau mỗi bước. Không bao giờ refactor và thêm tính năng mới trong cùng một lần sửa.

### Giải thích thuật ngữ lần đầu

- **Refactoring (tái cấu trúc):** đổi cấu trúc bên trong code để dễ đọc, dễ sửa, dễ test, nhưng không đổi hành vi bên ngoài. Ví dụ đời thường: xếp lại tủ quần áo cho gọn, quần áo vẫn dùng được như cũ.
- **Characterization test (test đặc trưng):** test ghi lại hành vi hiện tại của code (đúng hay sai chưa xét), nhiệm vụ là phát hiện nếu sau refactor kết quả đổi. Giống như trước khi sửa đồng hồ cũ, ghi lại kim giờ đang lệch bao nhiêu.
- **Switch lớn:** câu switch hoặc if-else dài theo loại đối tượng, mỗi nhánh làm một việc; thêm loại mới phải sửa switch và test lại các loại cũ.
- **Strategy (chiến lược):** mẫu đóng gói mỗi cách làm thành một class cùng giao diện; client chọn class phù hợp, thêm cách làm mới không sửa class cũ.

### Cái gì, tại sao cần, hoạt động thế nào

**Cái gì:** Code cũ có switch trên loại thông báo trong một method gửi thông báo. Refactor thành Strategy: interface {{NotificationSender}} với method {{send()}}, mỗi kênh (email, SMS, push) là một class; service giữ danh sách sender và chọn theo loại qua Map.

**Tại sao cần:** Thêm kênh mới không sửa method gửi cũ, không phải test lại các kênh cũ; mỗi kênh test riêng rất nhanh; code dễ đọc hơn vì mỗi class chỉ làm một việc.

**Hoạt động thế nào:** (1) Viết test cho method gửi hiện tại (characterization test). (2) Tách switch thành method riêng, test lại. (3) Tạo interface và class cho từng kênh, chuyển code từng nhánh vào class. (4) Service dùng Map chọn sender theo loại, xóa switch. (5) Chạy test toàn bộ, đảm bảo kết quả không đổi.

### Ví dụ code: refactor switch thành Strategy

~~~java
// TRƯỚC: switch lớn theo loại, thêm kênh phải sửa method này
class NotificationService {
    void send(String type, String to, String text) {
        switch (type) {
            case "EMAIL": sendEmail(to, text); break;
            case "SMS": sendSms(to, text); break;
            case "PUSH": sendPush(to, text); break;
            default: throw new IllegalArgumentException("Kênh không hỗ trợ: " + type);
        }
    }
    private void sendEmail(String to, String text) { /* gửi email */ }
    private void sendSms(String to, String text) { /* gửi SMS */ }
    private void sendPush(String to, String text) { /* gửi push */ }
}

// SAU: Strategy, mỗi kênh là một class
interface NotificationSender {
    String channel();
    void send(String to, String text);
}

class EmailSender implements NotificationSender {
    public String channel() { return "EMAIL"; }
    public void send(String to, String text) { /* gửi email */ }
}

class SmsSender implements NotificationSender {
    public String channel() { return "SMS"; }
    public void send(String to, String text) { /* gửi SMS */ }
}

class PushSender implements NotificationSender {
    public String channel() { return "PUSH"; }
    public void send(String to, String text) { /* gửi push */ }
}

class NotificationServiceV2 {
    private final java.util.Map<String, NotificationSender> byChannel;
    NotificationServiceV2(java.util.List<NotificationSender> senders) {
        this.byChannel = new java.util.HashMap<>();
        for (NotificationSender s : senders) {
            byChannel.put(s.channel(), s);
        }
    }
    void send(String type, String to, String text) {
        NotificationSender sender = byChannel.get(type);
        if (sender == null) throw new IllegalArgumentException("Kênh không hỗ trợ: " + type);
        sender.send(to, text);
    }
}
~~~

### Các bước refactor an toàn

1. **Viết characterization test:** chạy method gửi hiện tại với các loại EMAIL, SMS, PUSH, ghi lại kết quả (có thể là log ra console hoặc file), khóa hành vi hiện tại.
2. **Extract method:** tách switch thành method riêng, chạy test sau mỗi lần tách, đỏ thì chỉ sửa nhánh vừa tách.
3. **Tạo Strategy:** tạo interface {{NotificationSender}}, chuyển từng nhánh switch vào class riêng.
4. **Dùng Map chọn sender:** service tiêm danh sách sender, dựng Map theo kênh trong constructor, xóa switch.
5. **Chạy test lại:** toàn bộ test phải xanh và kết quả giống trước khi refactor.

### Lỗi hay gặp khi refactor sang pattern

- Refactor mà không test: sau khi tách, không biết hành vi có đổi không; hãy có test bảo vệ trước khi động.
- Refactor và đổi quy tắc nghiệp vụ cùng lúc: nếu sau refactor kết quả đổi, không biết lỗi do refactor hay do quy tắc mới; chỉ làm một việc mỗi lần.
- Tách quá sớm: 2-3 kênh ít đổi thì if-else/switch ngắn là đủ, không cần Strategy; thêm pattern khi bắt đầu đau (thêm kênh phải sửa nhiều chỗ, test khó).
- Quên xử lý loại không có trong Map: phải ném lỗi rõ ràng thay vì để {{null}} gây {{NullPointerException}}.

### Ví dụ đời thực

Hệ thống thông báo của một sàn thương mại điện tử có switch gửi email/SMS/push trong một method, thêm kênh ZALO phải sửa method và test lại cả ba kênh cũ. Team refactor sang Strategy như ví dụ trên. Kết quả: thêm kênh ZALO từ 1 ngày (sửa và test lại method lớn) xuống khoảng 30 phút (một class mới và một test riêng), và trong 6 tháng không có lỗi gửi thông báo kênh cũ bị ảnh hưởng khi thêm kênh mới.

### Trả lời mẫu khi phỏng vấn

"Khi code cũ có switch lớn theo loại và thêm loại mới phải sửa method cũ, tôi refactor sang Strategy: viết characterization test để khóa hành vi hiện tại, tách switch thành method riêng, tạo interface và một class cho mỗi loại, rồi service dùng Map chọn class theo loại và xóa switch. Mỗi bước chạy test để đảm bảo không vỡ hành vi. Tôi chỉ refactor khi bắt đầu đau (thêm loại phải sửa nhiều chỗ, test khó), không refactor cho đẹp, và không refactor cùng lúc với đổi quy tắc nghiệp vụ. Trong kinh nghiệm, thêm kênh thông báo mới từ 1 ngày xuống 30 phút và không ảnh hưởng các kênh cũ. Trong ví dụ sàn thương mại, thêm kênh ZALO chỉ cần một class ZaloSender và một test riêng; service không sửa. Nếu switch chỉ 2–3 kênh ít thay đổi, giữ if-else là đủ và Strategy chỉ là over-engineering."

> Senior tip: Trước khi refactor, hãy có test; nếu không có test, hãy viết characterization test khóa hành vi hiện tại (đúng hay sai) trước khi động code — xem chi tiết tại câu patterns-002. Và nhớ: refactor để giảm đau thật, không phải để áp dụng pattern vì "pattern nghe hay".

### Lỗi hay gặp khi trả lời câu này

- Chỉ nói tên pattern mà không ví dụ bước refactor và không nói cách đảm bảo không vỡ hành vi.
- Không phân biệt refactor (đổi cấu trúc, không đổi hành vi) và thêm tính năng (đổi hành vi); trộn hai việc trong cùng một lần sửa khiến lỗi khó truy nguồn.
- Quên nhắc khi nào KHÔNG refactor: switch ngắn, ít loại, ít đổi thì if-else đã đủ, thêm Strategy là over-engineering.

`,
  follow: [
    'Thêm kênh mới sau refactor cần sửa class nào?',
    'Switch ngắn (2-3 kênh) thì refactor sang Strategy có đáng không? Vì sao?',
    'Characterization test ghi lại cái gì, và nó khác test thông thường ở điểm nào?',
  ],
  tags: ['refactoring', 'Strategy', 'switch', 'clean code'],
  refs: [
    { type: 'article', title: 'Strategy Pattern (Refactoring.Guru)', url: 'https://refactoring.guru/design-patterns/strategy' },
    { type: 'article', title: 'Refactoring Catalog (Refactoring.Guru)', url: 'https://refactoring.guru/refactoring/catalog' },
  ],
  },

  {
    id: 'patterns-029',
    topic: 'patterns',
    level: 'mid',
    q: 'API tìm kiếm đơn hàng có 12 trường, trong đó 8 trường tuỳ chọn và vài ràng buộc chéo (ví dụ minPrice <= maxPrice, chọn giao nhanh thì bắt buộc có địa chỉ chi tiết). Bạn dùng Builder thế nào để kiểm tra invariant (bất biến) và vì sao Builder khác constructor nhiều tham số kiểu telescoping hay setter? Khi nào không nên dùng Builder?',
    a: `**Tóm tắt:** Builder dựng một object phức tạp qua các method đặt tên, gom mọi kiểm tra vào {{build()}} rồi trả về object bất biến; nhờ đó tránh constructor dài kiểu telescoping và tránh object nửa vời của setter. Với request/query nhiều trường tuỳ chọn, Builder cho phép đặt mặc định hợp lý, gọi tên rõ nghĩa và kiểm tra ràng buộc chéo tại một điểm; không nên dùng khi chỉ có 2–4 trường bắt buộc (record/constructor gọn hơn) hoặc khi dữ liệu chỉ để map JSON và Bean Validation đã đủ.

### Giải thích thuật ngữ lần đầu

- **Builder:** mẫu tạo object theo từng bước; mỗi method đặt tên trả về chính builder để gọi nối tiếp (fluent API), cuối cùng gọi {{build()}} để tạo object. Ví dụ đời thường: phiếu đặt xe có nhiều tuỳ chọn (điểm đón, mã giảm giá, ghi chú); bạn tích từng ô rồi mới bấm "đặt", thay vì điền một biểu mẫu 12 ô không nhãn.
- **Telescoping constructor (constructor xếp tầng):** viết nhiều constructor nhận 2, 3, 4... tham số, cái sau gọi cái trước với giá trị mặc định. Ví dụ đời thường: đồng phục có cỡ S, M, L, XL; muốn chọn "áo đỏ, tay dài, có mũ" thì phải nhớ thứ tự các tuỳ chọn.
- **Setter / JavaBean:** cách tạo object rỗng rồi gọi từng setter để gán trường. Object có thể tồn tại ở trạng thái dở dang giữa hai lời gọi và bị sửa sau khi đã dùng.
- **Invariant (bất biến):** điều kiện luôn phải đúng với một object hợp lệ, ví dụ {{minPrice <= maxPrice}} hay {{1 <= size <= 100}}. Invariant chéo phụ thuộc nhiều trường nên chỉ kiểm tra được khi đã có đủ giá trị.
- **Immutable (bất biến):** object không đổi sau khi tạo; mọi field là {{final}} (hoặc record), không có setter. Bất biến giúp biết chắc object không bị sửa khi đang truyền qua nhiều tầng.
- **Defensive copy (sao chép phòng thủ):** với collection, sao chép danh sách vào trong và trả bản sao ra ngoài để người khác không sửa được nội bộ. Ví dụ: nhận {{List<String> tags}} thì lưu {{List.copyOf(tags)}}.
- **Validation (kiểm tra dữ liệu):** Bean Validation dùng annotation như {{@NotNull}}, {{@Min}} trên DTO (Spring Boot 3.x dùng gói {{jakarta.validation.*}}, Boot 2.x dùng {{javax.validation.*}}); nó kiểm từng trường và một số ràng buộc chéo, nhưng không thay thế được kiểm tra nghiệp vụ phức tạp trong {{build()}}.
- **Record:** kiểu dữ liệu bất biến ngắn gọn từ Java 16; constructor gọn (compact constructor) có thể chứa kiểm tra invariant. Record hợp cho object ít trường, còn Builder hợp khi trường nhiều hoặc có bước cấu hình.

### Cái gì và vì sao cần Builder cho request nhiều trường

Giả sử request tìm kiếm có 12 trường: 4 bắt buộc (keyword, page, size, sort) và 8 tuỳ chọn (minPrice, maxPrice, status, createdFrom, createdTo, warehouseId, priorityOnly, includeDeleted).

- **Telescoping:** để hỗ trợ 8 tuỳ chọn theo kiểu constructor, bạn cần tới 2^8 = 256 tổ hợp, hoặc một constructor 12 tham số. Gọi {{new Search(1, "ao", true, null, false, ...)}} khiến người đọc không biết {{true}} là gì; đổi thứ tự một tham số cùng kiểu thì compiler vẫn vui vẻ và bug chỉ lộ ra khi chạy.
- **Setter:** nhìn dễ hơn, nhưng tồn tại khoảng thời gian object dở dang; ví dụ set {{minPrice = 500}} rồi quên set {{maxPrice}} hoặc set ngược lại {{minPrice = 500, maxPrice = 100}}. Setter cũng cho phép sửa request sau khi đã đưa vào queue/cache, làm kết quả không đoán được.
- **Builder:** tên method tự giải thích ý định ({{priceRange(min, max)}}, {{sortBy("createdAt").desc()}}), mặc định đặt một chỗ, và mọi ràng buộc chéo được kiểm tra duy nhất trong {{build()}}. Object trả về là bất biến nên an toàn khi truyền sang tầng khác.

### Hoạt động thế nào: từng bước

~~~flow
title: Luồng tạo SearchRequest bằng Builder
dir: TB
caller[Controller hoặc service]
builder[Builder đặt giá trị có tên]
build[build() - kiểm tra invariant]
ok{Kiểm tra đạt?}
req[SearchRequest bất biến]
err[IllegalArgumentException]
caller -> builder: keyword, priceRange, paging
builder -> build: build()
build -> ok: page, size, minPrice <= maxPrice
ok -> req: Có - tạo object bất biến
ok -> err: Không - nêu rõ trường sai
req --> caller: object dùng chung an toàn
~~~

Ở bước {{build()}}, thứ tự kiểm tra nên đi từ đơn giản tới phức tạp: (1) giá trị bắt buộc hoặc định dạng; (2) miền giá trị như {{size}} từ 1 đến 100, {{page}} không âm; (3) ràng buộc chéo như {{minPrice <= maxPrice}} và {{createdFrom <= createdTo}}; (4) điều kiện phụ thuộc như chọn giao nhanh thì địa chỉ chi tiết không được rỗng, chọn thanh toán trả sau thì phải có hạn mức. Mọi lỗi ném ra kèm tên trường để tầng API map thành HTTP 400 (Bad Request) thay vì để lọt thành HTTP 500.

### Code minh hoạ (Java 17)

~~~java
record SearchRequest(String keyword, int page, int size,
                     Integer minPrice, Integer maxPrice, List<String> tags) {
    SearchRequest {                          // compact constructor: chặn dữ liệu sai kể cả khi new trực tiếp
        if (keyword == null || keyword.isBlank()) throw new IllegalArgumentException("keyword bắt buộc");
        if (size < 1 || size > 100) throw new IllegalArgumentException("size 1..100");
        if (page < 0) throw new IllegalArgumentException("page >= 0");
        if (minPrice != null && minPrice < 0) throw new IllegalArgumentException("minPrice >= 0");
        if (minPrice != null && maxPrice != null && minPrice > maxPrice)
            throw new IllegalArgumentException("minPrice <= maxPrice");
        tags = List.copyOf(tags == null ? List.of() : tags);   // defensive copy
    }
    static Builder builder() { return new Builder(); }

    static final class Builder {
        private String keyword; private int page = 0, size = 20;
        private Integer minPrice, maxPrice; private List<String> tags = List.of();
        Builder keyword(String v) { this.keyword = v; return this; }
        Builder page(int v) { this.page = v; return this; }
        Builder size(int v) { this.size = v; return this; }
        Builder priceRange(Integer min, Integer max) { this.minPrice = min; this.maxPrice = max; return this; }
        Builder tags(List<String> v) { this.tags = v == null ? List.of() : v; return this; }
        SearchRequest build() { return new SearchRequest(keyword, page, size, minPrice, maxPrice, tags); }
    }
}
~~~

Điểm quan trọng: kiểm tra invariant nằm trong constructor gọn của record, nên dù ai đó gọi {{new SearchRequest(...)}} trực tiếp hay qua {{build()}} thì object vẫn hợp lệ. Nếu không dùng record, hãy đặt toàn bộ kiểm tra trong {{build()}} và chỉ tạo object sau khi mọi điều kiện đã đạt; đừng để constructor public nhận dữ liệu chưa kiểm.

### So sánh các cách tạo object

| Cách tạo | Ưu điểm | Nhược điểm | Khi nào chọn |
|---|---|---|---|
| Constructor thường / record | Ngắn, rõ với ít trường, bất biến sẵn | Nhiều tham số khó đọc; nhiều optional sinh telescoping | 2–4 trường, hầu hết bắt buộc |
| Setter | Dễ thêm trường, hợp framework bind dữ liệu | Object nửa vời, sửa được sau khi tạo, invariant chéo khó kiểm | DTO nội bộ ngắn hạn, cấu hình framework cần setter |
| Builder | Tên rõ, mặc định tập trung, validate ở build(), object cuối bất biến | Thêm class/hàm, dễ viết dài; builder mutable | Nhiều tuỳ chọn, ràng buộc chéo, cần đọc code dễ |
| Map / JSON object | Linh hoạt tối đa | Mất kiểu, lỗi chỉ lộ lúc chạy, khó tìm kiếm | Gần như không dùng cho request nghiệp vụ |

### Bẫy production

- **Kiểm tra quá sớm trong setter:** không kiểm được ràng buộc chéo vì chưa đủ trường; hơn nữa setter từng phần tạo trạng thái trung gian mà test không bao phủ. Hãy kiểm trong {{build()}} hoặc constructor gọn.
- **Builder bị dùng chung như singleton:** builder mutable; nếu để static hoặc inject dùng chung giữa các request thì hai luồng ghi đè trường của nhau. Luôn tạo builder mới mỗi request hoặc mỗi lần dùng.
- **Quên copy collection:** dùng {{List.copyOf}} khi nhận vào và khi trả ra để caller không sửa được list bên trong object bất biến.
- **Validation ném exception không được map:** {{IllegalArgumentException}} thoát ra REST layer có thể thành HTTP 500; với Spring dùng {{@RestControllerAdvice}} để đổi thành 400 kèm mã lỗi và tên trường (Boot 3.x có thể dùng {{ProblemDetail}} theo chuẩn RFC 7807).
- **Lạm dụng Builder cho mọi thứ:** class 3 trường cũng viết Builder làm code dài gấp ba; người đọc phải nhảy qua builder mới thấy dữ liệu. Hãy dùng record/constructor cho object nhỏ.
- **Không thống nhất nullable:** với field optional như {{Integer minPrice}}, null nghĩa là "không lọc"; cần ghi rõ và test cả trường hợp null thay vì để vô tình gọi {{intValue()}} gây {{NullPointerException}}.
- **Boolean flag khó đọc:** {{builder.includeDeleted(true)}} tốt hơn {{builder.deleted(true)}}; với nhiều cờ kết hợp, cân nhắc enum thay vì nhiều boolean để tránh tổ hợp vô nghĩa.

### Khi nào không nên dùng Builder

- Object chỉ có vài trường bắt buộc (2–4), không có tuỳ chọn: record hoặc constructor có validation là đủ.
- DTO JSON thuần: Jackson map vào record/DTO và Bean Validation kiểm từng trường; viết Builder thủ công cho mọi DTO là dư thừa.
- Entity JPA/Hibernate: entity cần constructor không tham số và field không final theo yêu cầu của JPA; Builder cho entity dễ tạo cảm giác bất biến trong khi Hibernate vẫn cần setter hoặc truy cập field. Hãy dùng Builder cho object giá trị/domain, không cho entity.
- Builder có quá nhiều bước tuỳ tiện: hãy tách nhóm nhỏ như {{Address}}, {{TimeRange}} hoặc dùng object lồng nhau thay vì một builder 20 method.
- Cấu hình Spring: {{@ConfigurationProperties}} bind vào record/constructor hoặc class có setter; không cần Builder tự viết.

### Ví dụ đời thực

Một hệ thống bán hàng có endpoint tìm đơn {{/orders/search}} nhận 12 tham số, trong đó 8 tham số tuỳ chọn, lưu lượng trung bình 250 request/giây, p99 (99% request nhanh hơn mức này) khoảng 1,2 giây. DTO cũ dùng setter; trong 6 tuần có 3 sự cố: client gửi {{minPrice > maxPrice}} vẫn vào DB sinh truy vấn rỗng nhưng vẫn quét nhiều index, và một request có {{size = 0}} làm service hiểu nhầm là lấy toàn bộ đơn, trả về 50.000 dòng, khiến DB CPU (bộ xử lý của máy chủ cơ sở dữ liệu) tăng từ 40% lên 75%. Điều tra cho thấy setter không có chỗ nào kiểm ràng buộc chéo và mặc định {{size}} không được kiểm. Team chuyển sang {{SearchRequest}} dạng record + Builder: kiểm {{page >= 0}}, {{1 <= size <= 100}}, {{minPrice <= maxPrice}}, {{createdFrom <= createdTo}} trong constructor gọn; controller map {{IllegalArgumentException}} thành HTTP 400. Kết quả đo sau 2 tuần: 1,8% request bị từ chối ngay ở biên với thông báo lỗi rõ (khoảng 4,5 request/giây), p99 tìm kiếm giảm từ 1,2 giây xuống 380ms, CPU DB giảm còn 42%, và 6 tháng tiếp theo không còn sự cố quét toàn bảng do tham số sai. Một bẫy phát sinh khi triển khai: ban đầu một bean giữ builder như field dùng chung; khi tải cao, hai request ghi đè {{minPrice}} của nhau, test tải phát hiện; sửa bằng cách luôn gọi {{SearchRequest.builder()}} mới trong mỗi request.

### Trả lời mẫu khi phỏng vấn

"Với request có nhiều trường tuỳ chọn, tôi dùng Builder khi số trường lớn và có ràng buộc chéo. Builder có ba lợi ích: method đặt tên cho dễ đọc, mặc định gom một chỗ, và kiểm tra invariant duy nhất trong build(). Ví dụ tìm đơn có 12 trường, 8 tuỳ chọn; nếu dùng telescoping constructor thì 8 tuỳ chọn sinh tới 256 tổ hợp hoặc một constructor 12 tham số, còn setter tạo ra object nửa vời và cho phép sửa sau khi tạo. Tôi trả về object bất biến, copy collection để không ai sửa được, kiểm page không âm, size từ 1 đến 100, minPrice không lớn hơn maxPrice. Builder bản thân nó mutable nên tôi luôn tạo mới mỗi request, không dùng chung như singleton; lỗi validation phải được map thành HTTP 400 thay vì 500. Tôi không dùng Builder cho object chỉ hai, ba trường bắt buộc hay DTO JSON đơn giản: record hoặc constructor với Bean Validation gọn hơn. Trong thực tế, sau khi chuyển sang Builder, các request sai như minPrice lớn hơn maxPrice bị chặn trước DB, p99 giảm từ 1,2 giây xuống 380ms và không còn sự cố quét bảng."

> Senior tip: Đừng để Builder biến thành nơi nhét mọi if: nếu phần kiểm tra trong build() dài hơn 15–20 dòng, hãy tách validator nhỏ theo nhóm trường hoặc dùng Bean Validation cho phần từng trường, chỉ giữ ràng buộc chéo ở build(). Luôn có test cho từng invariant: tôi thường viết bảng các cặp (min, max, size, page) kỳ vọng ném lỗi; bug Builder hay nằm ở trường hợp biên 0 hoặc null chứ không ở happy path.

### Lỗi hay gặp khi trả lời câu này

- Chỉ nói Builder để code đẹp mà không nói validation ở build() và object bất biến.
- Không so sánh với telescoping constructor và setter.
- Quên rằng builder mutable, không thread-safe, và collection cần defensive copy.

`,
    follow: [
      'Builder nên nằm ở tầng nào, và làm sao controller trả về lỗi 400 rõ trường sai khi build() ném IllegalArgumentException?',
      'Record compact constructor hay Builder, khi nào chọn cái nào cho request tìm kiếm?',
      'Builder dùng cho JPA entity có ổn không? Vì sao?',
    ],
    tags: ['Builder', 'immutable', 'validation', 'invariant', 'telescoping constructor', 'setter', 'Java record'],
    refs: [
      { type: 'article', title: 'Builder Pattern (Refactoring.Guru)', url: 'https://refactoring.guru/design-patterns/builder' },
      { type: 'doc', title: 'Records (Oracle Java 17 Language Guide)', url: 'https://docs.oracle.com/en/java/javase/17/language/records.html' },
    ],
  },

  {
    id: 'patterns-030',
    topic: 'patterns',
    level: 'senior',
    q: 'Hệ thống tính phí thanh toán có nhiều quy tắc độc lập: phí nền, khuyến mãi giảm %, trần phí, VAT, phí cố định. Bạn thiết kế pipeline bằng Decorator thế nào để tránh bùng nổ kế thừa, và phân biệt Decorator với Proxy? Khi nào thứ tự bọc làm sai số tiền, và khi nào không nên dùng Decorator?',
    a: `**Tóm tắt:** Decorator là mẫu cấu trúc cho phép bọc một đối tượng bằng các lớp cùng giao diện (interface), mỗi lớp thêm hoặc biến đổi hành vi rồi ủy quyền (delegate) vào lớp bên trong; bọc nhiều lớp tạo thành pipeline. Với tính phí, mỗi quy tắc như khuyến mãi, trần phí, VAT là một decorator, nên n quy tắc chỉ cần n lớp thay vì tới 2^n lớp con khi dùng kế thừa; nhưng thứ tự trong chuỗi là một phần hợp đồng nghiệp vụ, phải cố định có kiểm thử và làm tròn tiền ở một chỗ. Decorator khác Proxy ở ý định: Decorator thêm hành vi nghiệp vụ và do người dùng cấu thành chuỗi, còn Proxy kiểm soát truy cập hoặc vòng đời/kỹ thuật (phân quyền, lazy, remote, giao dịch) và thường do framework tự tạo.

### Giải thích thuật ngữ lần đầu

- **Decorator (trang trí viên):** lớp bọc ngoài một object cùng interface, giữ tham chiếu tới object bên trong (component), gọi nó rồi thêm việc trước/sau hoặc biến đổi kết quả. Ví dụ đời thường: một chiếc bánh mì cơ bản được thêm trứng, rồi thêm pate, rồi thêm rau; mỗi lần vẫn là "bánh mì kẹp" nhưng giá và thành phần thay đổi.
- **Component / giao diện chung:** interface mà cả object gốc và mọi decorator đều tuân thủ, ví dụ {{FeeCalculator}} với method {{fee(amount)}}. Người gọi chỉ biết {{fee}}, không cần biết bên trong có bao nhiêu lớp bọc.
- **Composition (ghép thành phần) và delegation (ủy quyền):** class có một object khác làm field (composition) và chuyển việc cho nó (delegation), thay vì kế thừa. Decorator dựa vào composition nên thứ tự và số lớp chọn được lúc runtime.
- **Bùng nổ kế thừa (inheritance explosion):** khi có n thuộc tính tuỳ chọn độc lập, mỗi tổ hợp cần một lớp con, dẫn tới 2^n lớp; ví dụ 4 tuỳ chọn là 16 lớp, 6 tuỳ chọn là 64 lớp, thêm một quy tắc mới phải sửa hoặc sinh thêm rất nhiều class.
- **Proxy (đại diện):** lớp bọc cùng interface với object thật nhưng mục tiêu chính là kiểm soát truy cập: chặn/cho phép trước khi gọi, tải chậm (lazy), gọi qua mạng, lưu đệm, hoặc mở/đóng transaction. Proxy thường bọc một object đích duy nhất và do framework tạo.
- **Spring AOP proxy và {{@Transactional}}:** AOP (lập trình hướng khía cạnh) của Spring tạo một proxy quanh bean để chèn code trước/sau method; {{@Transactional}} biến method thành một giao dịch bằng proxy đó. Muốn có hành vi giao dịch ở method thì phải gọi qua proxy, tự gọi nội bộ trong cùng bean sẽ không đi qua proxy.
- **Pipeline (chuỗi xử lý):** dãy bước nối nhau, đầu ra của bước trước là đầu vào của bước sau. Trong Decorator, gọi lớp ngoài cùng sẽ lần lượt gọi vào trong rồi trả kết quả ngược ra ngoài.
- **BigDecimal và RoundingMode:** {{BigDecimal}} là kiểu số thập phân chính xác dùng cho tiền, tránh sai số nhị phân của {{double}}; {{RoundingMode}} quy định cách làm tròn (ví dụ {{HALF_UP}} là làm tròn lên tại 0,5). Phải chọn scale (số chữ số sau dấu phẩy) và thời điểm làm tròn rõ ràng.
- **Các quy tắc không giao hoán:** đổi thứ tự hai bước làm đổi kết quả, ví dụ "trần phí rồi cộng VAT" khác "cộng VAT rồi trần phí".
- **VAT:** thuế giá trị gia tăng; trần phí là mức phí tối đa thu được; khuyến mãi giảm % là giảm giá trên phí.

### Cái gì và vì sao cần Decorator cho pipeline tính phí

Giả sử mỗi giao dịch thanh toán phải chịu lần lượt bốn quy tắc độc lập: phí nền 1,2%, giảm giá 10%, trần phí 25.000 đồng, VAT 8%. Mỗi quy tắc có thể bật/tắt theo cửa hàng hoặc chiến dịch.

- **Nếu dùng kế thừa:** mỗi tổ hợp quy tắc cần một lớp con như {{BaseFee}}, {{BasePromoFee}}, {{BasePromoCapFee}}, {{BasePromoCapVatFee}}, {{BaseCapVatFee}}... Với 4 quy tắc đã có 2^4 = 16 lớp; thêm quy tắc phí cố định 1.000 đồng thì gấp đôi lên 32 lớp; các lớp chia sẻ một phần công thức nên sửa công thức gốc phải sửa nhiều nơi, dễ lệch.
- **Nếu dùng Decorator:** mỗi quy tắc là một lớp nhỏ độc lập, và tổ hợp được ghép lúc runtime bởi cấu hình; 4 quy tắc là 1 lớp nền + 4 decorator = 5 lớp; thêm quy tắc mới là thêm 1 lớp, không đụng lớp cũ.

### Hoạt động thế nào: một lần gọi đi xuyên chuỗi

Ví dụ với số tiền 5.000.000 đồng, thứ tự bọc từ ngoài vào trong là VatFee -> CapFee -> PromoFee -> BaseFee:

~~~seq
title: Một lần tính phí đi qua chuỗi decorator
actors: Client | VatFee | CapFee | PromoFee | BaseFee
Client -> VatFee: fee(5.000.000)
VatFee -> CapFee: fee(5.000.000)
CapFee -> PromoFee: fee(5.000.000)
PromoFee -> BaseFee: fee(5.000.000)
BaseFee --> PromoFee: 60.000
PromoFee --> CapFee: 54.000
CapFee --> VatFee: 25.000
VatFee --> Client: 27.000
~~~

Đọc từ trong ra ngoài: {{BaseFee}} tính 1,2% của 5.000.000 là 60.000; {{PromoFee}} giảm 10% còn 54.000; {{CapFee}} chặn ở 25.000; {{VatFee}} cộng 8% thành 27.000. Mỗi decorator không biết bên trong là lớp gì, chỉ biết component cùng interface {{FeeCalculator}}; vì vậy bạn có thể bỏ CapFee cho một cửa hàng nhỏ hoặc thêm FixedFee ở một vị trí cấu hình mà không sửa công thức lớp khác.

~~~java
interface FeeCalculator { BigDecimal fee(BigDecimal amount); }

class BaseFee implements FeeCalculator {          // phí nền 1,2%
    public BigDecimal fee(BigDecimal amount) { return amount.multiply(new BigDecimal("0.012")); }
}

abstract class FeeDecorator implements FeeCalculator {   // mọi decorator cùng kiểu "bọc" inner
    protected final FeeCalculator inner;
    FeeDecorator(FeeCalculator inner) { this.inner = inner; }
}

class PromoFee extends FeeDecorator {              // giảm 10% phí hiện có
    public BigDecimal fee(BigDecimal amount) { return inner.fee(amount).multiply(new BigDecimal("0.9")); }
}

class CapFee extends FeeDecorator {                // trần phí 25.000 đồng
    private final BigDecimal cap;
    CapFee(FeeCalculator inner, BigDecimal cap) { super(inner); this.cap = cap; }
    public BigDecimal fee(BigDecimal amount) { return inner.fee(amount).min(cap); }
}

class VatFee extends FeeDecorator {                // cộng VAT 8% trên phí sau các bước trước
    public BigDecimal fee(BigDecimal amount) { return inner.fee(amount).multiply(new BigDecimal("1.08")); }
}
~~~

Lưu ý trong code thật: dùng {{BigDecimal}} với chuỗi như {{"0.012"}} thay vì {{new BigDecimal(0.012)}} vì số double 0.012 không biểu diễn chính xác trong nhị phân; làm tròn ở biên cuối bằng {{setScale(0, RoundingMode.HALF_UP)}} nếu đơn vị tiền là đồng, hoặc theo quy định kế toán, và ghi rõ thời điểm làm tròn. Mỗi decorator nên là object bất biến, không giữ trạng thái theo request; chuỗi được dựng bởi một factory từ danh sách rule có thứ tự.

### Vì sao thứ tự bọc là hợp đồng nghiệp vụ

Các phép biến đổi phí không giao hoán. Hai ví dụ có số liệu cụ thể:

| Chuỗi | Công thức với amount 5.000.000 | Kết quả |
|---|---|---|
| Cap ngoài Vat: Cap(Vat(Base)) | Vat(60.000) = 64.800, cap 25.000 | 25.000 |
| Vat ngoài Cap: Vat(Cap(Base)) | cap 60.000 về 25.000, cộng VAT 8% | 27.000 |
| Promo ngoài Fixed: Promo(Fixed(Base)) | (60.000 + 1.000) x 0,9 | 54.900 |
| Fixed ngoài Promo: Fixed(Promo(Base)) | 60.000 x 0,9 + 1.000 | 55.000 |

Chênh 2.000 đồng mỗi giao dịch ở chênh lệch đầu tiên nghe nhỏ, nhưng với 18.000 giao dịch vượt trần mỗi ngày thì thành 36 triệu đồng/ngày. Vì vậy thứ tự phải được quyết định bởi nghiệp vụ, ghi thành cấu hình có phiên bản, và khóa bằng test bảng (bảng input -> kỳ vọng) cho các tổ hợp tiêu biểu. Đừng để thứ tự phụ thuộc vào thứ tự Spring tìm thấy bean hoặc người viết code tình cờ bọc lớp nào trước.

### Decorator khác Proxy ở đâu

Về hình dạng code, Decorator và Proxy gần như giống nhau: đều implement cùng interface, giữ một tham chiếu và gọi qua nó. Khác biệt nằm ở ý định và cách dùng:

| Tiêu chí | Decorator | Proxy |
|---|---|---|
| Mục đích | Thêm/ghép hành vi nghiệp vụ (phí, giảm giá, log, retry) | Kiểm soát truy cập, vòng đời, phân quyền, lazy, remote, giao dịch |
| Ai dựng chuỗi | Client hoặc factory theo cấu hình nghiệp vụ, có thể bọc nhiều lớp | Thường framework tạo một proxy quanh một target, client không tự xếp chuỗi |
| Có thể từ chối/không gọi target | Thường luôn ủy quyền vào trong rồi biến đổi kết quả | Có thể chặn hẳn, không gọi target (hết quyền, cache hit) |
| Ví dụ | PromoFee, CapFee, VatFee nối nhau | Spring AOP proxy cho {{@Transactional}}, {{@Cacheable}}, remote client, lazy loader |
| Người biết nhau | Decorator biết interface component, không biết lớp cụ thể bên trong | Proxy biết target cụ thể hoặc tạo target khi cần |

Ranh giới không tuyệt đối: một caching decorator có thể bỏ qua lời gọi bên trong khi cache hit, gần với Proxy. Khi phỏng vấn, hãy trả lời bằng ý định và cách cấu thành: phí tính toán nghiệp vụ được ghép theo cửa hàng/chiến dịch là Decorator; khung giao dịch bao quanh một method Spring là Proxy. Đừng gọi {{@Transactional}} là Decorator nghiệp vụ.

### Khi nào không nên dùng Decorator

- Chỉ có 1–2 quy tắc cố định, ít đổi: một method với thứ tự rõ ràng và vài test dễ đọc hơn 5 class nhỏ.
- Quy tắc phụ thuộc toàn cục, ví dụ bậc thuế theo tổng giá trị nhiều dòng hàng hoặc cần xem toàn bộ giỏ: hãy truyền một object ngữ cảnh (context) hoặc dùng Strategy/rule engine thay vì cố ép mọi thứ thành hàm một biến {{amount -> amount}}.
- Cần báo cáo breakdown từng bước cho khách hàng: interface chỉ trả về một số tiền sẽ mất chi tiết; hãy thiết kế kết quả trả về gồm tổng và danh sách dòng {{rule, amountBefore, amountAfter}} hoặc ghi audit trail ngay trong từng bước.
- Hành vi là quan tâm xuyên suốt kỹ thuật (log, metric, transaction): framework như Spring AOP/Filter đã có cơ chế; tự bọc tay dễ trùng lặp và khó kiểm soát thứ tự.
- Cần cấu hình động từ xa mà không có kiểm soát: chuỗi decorator dựng từ chuỗi tên rule dễ tạo thứ tự sai hoặc vòng lặp; phải validate danh sách rule, chống trùng, giới hạn độ sâu và có phiên bản cấu hình.

### Bẫy production

- **Decorator có trạng thái và được chia sẻ:** nếu decorator là singleton Spring bean và giữ amount/merchant trong field, request đồng thời sẽ ghi đè nhau. Hãy để decorator không trạng thái, nhận amount qua tham số và trả kết quả mới.
- **Làm tròn ở từng bước:** làm tròn 3 lần có thể lệch 1–2 đồng mỗi giao dịch; với 1 triệu giao dịch/ngày là triệu đồng mỗi ngày. Chỉ làm tròn tại biên theo quy định, hoặc ghi rõ scale trung gian.
- **Dùng double cho tiền:** sai số nhị phân tích lũy; dùng {{BigDecimal}} hoặc số nguyên đồng nếu mọi quy tắc là số nguyên.
- **Vòng lặp hoặc độ sâu bất thường:** ai đó vô tình bọc một decorator vào chính nó hoặc nối chuỗi vô hạn gây {{StackOverflowError}}; hãy dựng chuỗi từ danh sách hữu hạn và kiểm tra không trùng/không vòng.
- **Khó debug khi chuỗi sâu:** thêm khả năng trả breakdown hoặc log ở mức debug có tên rule và số tiền trước/sau; không log toàn bộ dữ liệu nhạy cảm.
- **Cache kết quả phí:** khi thuế hoặc khuyến mãi đổi, cache cũ trả sai tiền; nếu cache, đưa phiên bản cấu hình vào key hoặc xóa cache khi cập nhật.

### Ví dụ đời thực

Một cổng thanh toán xử lý khoảng 900.000 giao dịch/ngày, mỗi giao dịch chịu 4 quy tắc độc lập (phí nền 1,2%, khuyến mãi giảm 10%, trần 25.000 đồng, VAT 8%). Code cũ dùng kế thừa với 16 lớp con cho các tổ hợp; 2% giao dịch (18.000/ngày) vượt trần. Một bản sửa thêm phí cố định 1.000 đồng phải đụng nhiều lớp con và mất 5 ngày test. Trong lúc đó, hai lớp con áp VAT trước trần còn hai lớp khác áp trần trước VAT, gây lệch 2.000 đồng trên mỗi giao dịch vượt trần; sau 12 ngày đối soát phát hiện chênh 432 triệu đồng. Điều tra chỉ ra công thức bị nhân bản ở 16 lớp và thứ tự bước không được test. Team refactor thành {{BaseFee}} + 4 decorator, dựng chuỗi theo cấu hình có phiên bản, làm tròn một lần ở biên bằng {{BigDecimal}} và {{HALF_UP}}, thêm test bảng cho 16 tổ hợp trong đó có ca vượt trần. Kết quả: còn 5 lớp thay vì 16, thêm quy tắc phí cố định mất 1 ngày thay vì 5 ngày, chênh lệch đối soát về 0 trong 90 ngày liên tiếp, và p99 thời gian tính phí không thay đổi đáng kể (chi phí vài lời gọi method nhỏ so với lời gọi mạng tới cổng thanh toán). Một bài học phụ: lớp PromoFee ban đầu để trạng thái mã khuyến mãi trong field của singleton, gây rò rỉ khuyến mãi giữa các request khi tải cao; sửa bằng cách truyền mã khuyến mãi qua tham số mỗi lần tính.

### Trả lời mẫu khi phỏng vấn

"Với pipeline tính phí, tôi dùng Decorator vì các quy tắc như khuyến mãi, trần phí, VAT là độc lập và có thể kết hợp; nếu dùng kế thừa thì 4 quy tắc sinh tới 16 lớp con, thêm quy tắc thành 32, còn Decorator chỉ cần một lớp nền và một lớp cho mỗi quy tắc. Mỗi decorator cùng interface, giữ tham chiếu tới lớp bên trong, gọi vào rồi biến đổi kết quả; chuỗi được dựng theo cấu hình cửa hàng. Điều quan trọng là thứ tự không giao hoán: trần phí trước VAT cho 25.000, VAT trước trần cho 27.000 trên cùng giao dịch 5 triệu; nên thứ tự phải là cấu hình có phiên bản và có test bảng. Tôi dùng BigDecimal, làm tròn một lần ở biên, decorator không giữ trạng thái. Decorator khác Proxy ở ý định: Decorator thêm hành vi nghiệp vụ và do mình ghép chuỗi, Proxy kiểm soát truy cập hoặc vòng đời và thường do framework tạo như proxy của @Transactional. Tôi không dùng Decorator khi chỉ một hai quy tắc cố định, hoặc khi quy tắc cần nhìn toàn bộ giỏ hàng; lúc đó method rõ ràng hoặc Strategy/rule engine phù hợp hơn."

> Senior tip: Phí là tiền, nên mọi bước tính phí nên trả về breakdown có tên quy tắc và số tiền trước/sau; khi khách khiếu nại bạn có bằng chứng thay vì phải chạy lại code. Tôi từng thấy lệch 2.000 đồng mỗi giao dịch vì đặt trần trước hay sau VAT, và số lệch cộng dồn thành hàng trăm triệu đồng trước khi bị phát hiện; hãy biến thứ tự quy tắc thành cấu hình có phiên bản và test golden cho các tổ hợp quan trọng ngay từ đầu.

### Lỗi hay gặp khi trả lời câu này

- Kể Decorator nhưng không nói thứ tự bọc quyết định kết quả và phải test thứ tự.
- Không phân biệt Decorator với Proxy, hoặc nói Proxy cũng chỉ là Decorator đổi tên.
- Quên các chi tiết tiền tệ: BigDecimal, làm tròn một lần, không dùng double.
- Không nêu khi nào Decorator là over-engineering (1–2 quy tắc cố định, hoặc quy tắc phụ thuộc toàn cục).

`,
    follow: [
      'Nếu thứ tự quy tắc phí lấy từ database hoặc cấu hình xa, bạn validate và version thế nào?',
      'Decorator và Chain of Responsibility khác nhau ở điểm nào khi cả hai đều là chuỗi xử lý?',
      'Bạn làm gì để có breakdown từng bước phí mà không phá interface FeeCalculator?',
    ],
    tags: ['Decorator', 'Proxy', 'fee pipeline', 'BigDecimal', 'inheritance explosion', 'Spring AOP', 'VAT', 'structural pattern'],
    refs: [
      { type: 'article', title: 'Decorator Pattern (Refactoring.Guru)', url: 'https://refactoring.guru/design-patterns/decorator' },
      { type: 'article', title: 'Proxy Pattern (Refactoring.Guru)', url: 'https://refactoring.guru/design-patterns/proxy' },
    ],
  },

  {
    id: 'patterns-031',
    topic: 'patterns',
    level: 'senior',
    q: 'Một quy trình đặt hàng gồm các bước cố định: kiểm tra giỏ, giữ kho, tính phí, thu tiền, xác nhận. Phần giữ kho và thu tiền khác nhau theo kênh (thẻ, ví, COD, chuyển khoản). Khi nào bạn chọn Template Method (khung ở lớp cha), khi nào chọn Strategy (ghép thành phần)? Cho ví dụ và nói rõ lỗi hay gặp của mỗi cách.',
    a: `**Tóm tắt:** Template Method và Strategy đều cho phép thay đổi một phần hành vi, nhưng khác nhau ở cơ chế và điểm mở rộng: Template Method đặt khung thứ tự các bước trong một lớp cha và để lớp con điền các bước con bằng kế thừa; Strategy tách phần biến đổi thành interface riêng và ghép implementation vào context bằng composition. Chọn Template Method khi thứ tự và các bước chung là hợp đồng cố định, chỉ vài bước nhỏ thay đổi ổn định theo lớp con; chọn Strategy khi cả thuật toán hoặc nhiều bước thay đổi theo kênh, tenant, cấu hình, cần chọn lúc runtime hoặc ghép nhiều biến thể. Thực tế tốt nhất thường là kết hợp: một khung cố định nhỏ và Strategy cho những bước thay đổi.

### Giải thích thuật ngữ lần đầu

- **Template Method (phương thức mẫu):** mẫu hành vi trong đó lớp cha định nghĩa một method khung chứa thứ tự các bước của thuật toán; method khung gọi các bước trừu tượng (abstract) hoặc hook để lớp con cài đặt. Ví dụ đời thường: công thức nấu phở có thứ tự cố định (luộc xương, nêm nước dùng, trụng bánh, thêm thịt), còn mỗi quán khác nhau ở cách nêm và loại bánh.
- **Strategy (chiến lược):** mẫu hành vi định nghĩa một interface cho họ thuật toán, mỗi implementation là một thuật toán cụ thể; context giữ tham chiếu tới interface và gọi nó. Ví dụ đời thường: một chuyến giao hàng không cần biết thuật toán tìm đường, chỉ gọi {{planRoute}}; thuật toán có thể đổi giữa "nhanh nhất", "rẻ nhất", "ít phát thải" mà không đổi chuyến xe.
- **Inheritance (kế thừa) và composition (ghép thành phần):** kế thừa là quan hệ "là-một" (CardCheckout là một CheckoutFlow), ghép thành phần là quan hệ "có-một" (CheckoutService có một ChargeStrategy). Mỗi class Java chỉ kế thừa được một lớp cha, còn ghép nhiều thành phần thì thoải mái.
- **Abstract method và hook:** abstract method là method không có thân, lớp con bắt buộc ghi đè; hook là method có cài đặt mặc định, lớp con có thể ghi đè nếu muốn (ví dụ {{confirm}} mặc định ghi nhận bình thường, kênh đặc biệt có thể chèn bước kiểm tra thêm).
- **final method:** method không cho phép lớp con ghi đè. Trong Template Method, method khung thường là {{final}} để khóa thứ tự các bước, lớp con chỉ được thay đổi từng bước con.
- **Hollywood principle:** "Đừng gọi chúng tôi, chúng tôi gọi bạn" — trong Template Method, lớp cha gọi ngược lại các method mà lớp con cài đặt; lớp con không tự điều khiển trình tự.
- **Fragile base class (lớp cha dễ vỡ):** thay đổi nhỏ trong lớp cha có thể làm vỡ nhiều lớp con vì chúng phụ thuộc vào chi tiết hoặc thứ tự bên trong lớp cha dù không ghi trong hợp đồng.
- **Functional interface / lambda:** interface có đúng một method trừu tượng; từ Java 8 có thể viết implementation ngắn bằng lambda, hữu ích khi Strategy chỉ một method và ít phức tạp. Ví dụ {{Function<Order, ChargeResult>}}.
- **Dependency Injection (DI):** Spring tạo bean và truyền phụ thuộc vào constructor thay cho việc class tự gọi {{new}}; nhờ vậy context có thể nhận Strategy theo cấu hình hoặc theo kênh.
- **COD và BNPL:** COD (cash on delivery) là thanh toán khi nhận hàng, chưa thu tiền lúc đặt; BNPL (buy now pay later) là mua trước trả sau, thường chưa có tiền ngay nhưng cần xác nhận bằng đơn vị tài chính.
- **p95:** chỉ số 95% request nhanh hơn mức này; hữu ích để biết độ trễ thực tế thay vì chỉ nhìn trung bình.

### Cái gì và vì sao cần chọn đúng

Quy trình đặt hàng có 5 bước cố định: kiểm tra giỏ, giữ kho, tính phí, thu tiền, xác nhận. Có hai loại biến đổi khác nhau cần phân biệt:

- **Thứ tự/thành phần khung cố định:** luôn phải kiểm tra giỏ trước khi thu tiền, luôn phải ghi nhận đơn sau khi thu tiền; các bước này là hợp đồng nghiệp vụ, không được cho kênh tự đổi.
- **Cài đặt từng bước:** giữ kho cho thẻ có thể khác giữ kho cho COD (có thể không giữ hàng cho COD tới khi gọi khách), thu tiền qua cổng thẻ khác trừ ví, COD không gọi cổng mà ghi nợ.

Template Method giải quyết loại thứ nhất bằng cách nhét thứ tự vào lớp cha; Strategy giải quyết loại thứ hai bằng cách tách phần cài đặt khỏi context. Nếu trộn lẫn hai điều này, bạn dễ có lớp cha phình to hoặc nhiều class con phải kế thừa lại phần khung chỉ để đổi một bước.

### Template Method hoạt động thế nào

~~~java
abstract class CheckoutFlow {
    final CheckoutResult placeOrder(Order o) {   // final: khóa thứ tự bước, lớp con không đổi được
        validate(o);                             // luật chung
        reserve(o);                              // bước thay đổi
        charge(o);                               // bước thay đổi
        return confirm(o);                       // hook có mặc định
    }
    private void validate(Order o) { /* kiểm tra giỏ, giá, tồn kho theo luật chung */ }
    protected abstract void reserve(Order o);
    protected abstract void charge(Order o);
    protected CheckoutResult confirm(Order o) { return CheckoutResult.ok(o.id()); }
}

class CardCheckout extends CheckoutFlow {
    protected void reserve(Order o) { /* giữ hàng cho thẻ */ }
    protected void charge(Order o) { /* gọi cổng thẻ */ }
}
~~~

Khi gọi {{new CardCheckout().placeOrder(order)}}, method {{placeOrder}} nằm ở lớp cha chạy trước; đến dòng {{reserve(o)}} thì JVM dùng cơ chế dynamic dispatch (gọi method theo kiểu thật của object lúc chạy) nên gọi bản ghi đè ở {{CardCheckout}}. Lớp cha kiểm soát trình tự, lớp con chỉ điền bước. JDK và Spring có nhiều ví dụ: {{HttpServlet.service()}} phân luồng sang {{doGet}}/{{doPost}}; {{AbstractApplicationContext.refresh()}} của Spring chạy chuỗi bước cố định và gọi hook {{onRefresh()}} cho subclass; {{AbstractList}} cài sẵn nhiều method dựa trên {{get}} và {{size}} mà lớp con phải cung cấp.

Ưu điểm: không lặp thứ tự ở từng kênh, thêm luật chung một chỗ, lớp con ngắn. Nhược điểm: lớp con dính chặt vào lớp cha; thêm một biến thể mới là thêm một lớp con kế thừa toàn bộ; lớp cha đổi có thể làm vỡ các lớp con; Java chỉ cho kế thừa một lớp nên nếu sau này cần biến đổi cả cách giữ kho lẫn cách tính phí theo nhiều trục thì cây kế thừa phình ra.

### Strategy hoạt động thế nào

~~~java
interface ChargeStrategy { ChargeResult charge(Order o); }

class CardCharge implements ChargeStrategy {
    public ChargeResult charge(Order o) { /* gọi cổng thẻ */ return ChargeResult.ok(); }
}
class CodCharge implements ChargeStrategy {
    public ChargeResult charge(Order o) { /* ghi nợ, chưa thu tiền */ return ChargeResult.pending(); }
}

class CheckoutService {
    private final ChargeStrategy charge;          // ghép lúc tạo, đổi theo kênh hoặc cấu hình
    CheckoutService(ChargeStrategy charge) { this.charge = charge; }
    CheckoutResult placeOrder(Order o) {
        validate(o);
        reserve(o);
        ChargeResult r = charge.charge(o);        // chỉ bước biến đổi được tách ra
        return confirm(o, r);
    }
}
~~~

Ở đây {{CheckoutService}} chỉ "có một" {{ChargeStrategy}}, không kế thừa. Có thể chọn implementation lúc runtime theo kênh thanh toán, theo tenant, theo môi trường; trong Spring, tiêm {{Map<String, ChargeStrategy>}} hoặc danh sách bean và chọn theo mã kênh, thêm kênh mới là thêm một bean, không sửa context. Nhược điểm: nhiều class nhỏ hơn, phải có chỗ chọn implementation (nếu chọn bằng switch thì lại tái sinh switch cũ), và bản thân Strategy không đảm bảo thứ tự các bước; context phải giữ trình tự hoặc kết hợp với một khung.

### Bảng so sánh Template Method và Strategy

| Tiêu chí | Template Method | Strategy |
|---|---|---|
| Cơ chế | Kế thừa: lớp cha giữ khung, lớp con ghi đè bước con | Ghép thành phần: context giữ interface, nhận implementation |
| Khóa thứ tự bước | Có, nếu method khung là final | Không tự có; context hoặc pipeline phải giữ |
| Thêm biến thể | Thêm lớp con kế thừa lớp cha | Thêm implementation mới, không đụng context |
| Đổi lúc runtime | Hạn chế: thường chọn subclass lúc tạo; có thể đổi bằng cách tạo object khác | Dễ: đổi implementation theo request/cấu hình/tenant |
| Số trục biến đổi | Một trục (cây kế thừa), kế thừa bị giới hạn một lớp cha | Nhiều trục: ghép nhiều Strategy độc lập, dễ phối hợp |
| Test | Phải test cả lớp con và hành vi khung; khó test riêng nếu khung lớn | Test từng implementation độc lập, context test với fake strategy |
| Nhược điểm chính | Fragile base class, lớp cha phình to, con dính cha | Nhiều object, cần cơ chế chọn, dễ tản mát luồng nếu không có khung |
| Khi nên dùng | Thứ tự cố định, nhiều code dùng chung, vài bước nhỏ thay đổi ổn định | Thuật toán/biến thể thay đổi nhiều, cần chọn lúc runtime, nhiều trục biến đổi |

~~~flow
title: Chọn Template Method hay Strategy
dir: TB
change{Phần biến đổi là gì?}
fixed{Thứ tự các bước cố định?}
tm[Template Method - khung lớp cha]
st[Strategy - ghép thành phần]
hybrid[Khung cố định + Strategy cho bước đổi]
change -> fixed: Cả quy trình
fixed -> tm: Có, chỉ vài bước con đổi
fixed -> st: Không, quy trình đổi theo kênh
change -> st: Một bước độc lập
change -> hybrid: Nhiều bước rời, có bước cố định
~~~

Thực tế thường không chọn một trong hai một cách cực đoan: giữ một method khung nhỏ, final trong một service (không cần subclass) để bảo đảm thứ tự, và dùng Strategy cho những bước thật sự biến đổi như giữ kho, thu tiền, tính phí. Cách kết hợp này có ưu điểm của cả hai: khóa thứ tự mà không tạo cây kế thừa. Nếu quy trình chỉ có một biến thể hoặc rất ít thay đổi, đừng tạo interface/strategy nào cả; một method với các bước rõ ràng và test là đủ.

### Lỗi hay gặp của Template Method

- **Gọi method overridable trong constructor:** lớp cha gọi {{init()}} hoặc một hook trong constructor; JVM dispatch vào bản ghi đè của lớp con trước khi field của lớp con được khởi tạo, nên field bằng null hoặc 0. Ví dụ lớp con có {{String channel = "CARD";}} nhưng {{channel}} còn null khi hook chạy. Quy tắc: constructor chỉ gán dữ liệu, không gọi method có thể bị ghi đè; hãy hoàn tất khởi tạo rồi mới gọi {{placeOrder}}.
- **Quá nhiều hook và boolean flag:** 10–15 protected method cộng các cờ như {{isWallet}}, {{isCod}} biến lớp cha thành nơi chứa mọi logic của mọi kênh; thêm kênh mới phải sửa lớp cha, đúng thứ cần tránh. Khi số hook tăng hoặc xuất hiện cờ theo kênh, đó là tín hiệu chuyển phần biến đổi sang Strategy.
- **Lớp con quên gọi {{super}}: hoặc ghi đè sai contract:** nếu lớp cha trông chờ lớp con gọi {{super.confirm()}} thì rất dễ quên; tốt hơn là giữ các bước chung trong method không ghi đè được và chỉ mở đúng điểm cần mở.
- **Đặt annotation Spring lên method final:** CGLIB proxy được Spring dùng để thực hiện {{@Transactional}}, {{@Cacheable}} không thể ghi đè method final, nên annotation trên method khung final có thể bị bỏ qua âm thầm. Hãy đặt giao dịch ở method public không final hoặc ở object gọi vào.
- **Kế thừa trái nghiệp vụ:** kênh thanh toán không phải là một loại "CheckoutFlow" theo nghĩa là-một; ép nó kế thừa khiến đổi cách giữ kho và cách thu tiền cùng lúc phải tạo cây lớp con tổ hợp.

### Lỗi hay gặp của Strategy

- **Tái sinh switch khi chọn Strategy:** tạo interface rồi vẫn viết {{switch (channel)}} để chọn implementation; hãy dùng Map từ mã kênh tới bean, kiểm tra trùng/thiếu lúc khởi động để fail fast.
- **Strategy singleton giữ trạng thái:** bean Spring mặc định là singleton dùng chung; nếu giữ số tiền, mã đơn trong field thì request đồng thời ghi đè nhau. Strategy nên không trạng thái, dữ liệu theo request truyền qua tham số.
- **Annotation không có hiệu lực:** nếu Strategy được tạo bằng {{new}} hoặc gọi nội bộ trong cùng bean, proxy của Spring không đi qua nên {{@Transactional}} bị bỏ qua; implementation phải là bean được inject hoặc gọi qua proxy.
- **Không ai giữ trình tự:** nhiều Strategy cho nhiều bước nhưng context gọi sai thứ tự hoặc kênh tự gọi lẫn nhau; hãy giữ một method điều phối/pipeline rõ ràng.
- **Quá nhiều interface cho một method đơn giản:** Strategy nhỏ có thể thay bằng lambda/functional interface hoặc vài dòng if; đừng tạo hệ thống class cho bài toán 2 biến thể cố định.

### Ví dụ đời thực

Một sàn thương mại điện tử có 5 kênh thanh toán: thẻ, ví điện tử, COD, chuyển khoản và BNPL (mua trước trả sau), dùng chung một quy trình 7 bước. Code cũ là lớp cha {{BaseCheckoutService}} khoảng 900 dòng với 14 protected hook và 5 boolean flag; mỗi lần thêm kênh phải sửa lớp cha và ít nhất 2 lớp con, thời gian release khoảng 6 ngày. Tháng 3/2025, một thay đổi cho BNPL trong lớp cha giả định hook {{charge()}} luôn trả về kết quả khác null; lớp con COD ghi đè {{charge()}} rỗng và trả null, nên bước {{confirm()}} ném {{NullPointerException}}. Khoảng 1.500 đơn COD/ngày bị treo ở trạng thái chờ thanh toán trong 4 giờ trước khi rollback, khoảng 250 khách phải đặt lại. Điều tra cho thấy lớp con phụ thuộc vào giả định ngầm của lớp cha, và không có test nào chạy riêng từng kênh qua thay đổi đó. Team refactor: giữ thứ tự 7 bước trong một method final của {{CheckoutService}} (không dùng subclass), tách hai bước biến đổi thành {{ReserveStrategy}} và {{ChargeStrategy}}; 5 kênh là 5 bean {{ChargeStrategy}}, COD trả rõ {{ChargeResult.pending()}} thay vì rỗng; bỏ cả 5 boolean flag. Kết quả: hook từ 14 xuống 2, thêm kênh BNPL trước đây 6 ngày còn 2 ngày, bộ test gồm 40 test strategy cộng 10 test luồng thay cho 180 integration test chạy chậm, 6 tháng tiếp theo không còn regression dây chuyền, p95 đặt hàng giảm từ 240ms xuống 190ms nhờ bỏ chuỗi if-else kênh lặp trong từng bước.

### Trả lời mẫu khi phỏng vấn

"Tôi phân biệt bằng hai câu hỏi: thứ tự các bước có phải hợp đồng nghiệp vụ cố định không, và phần biến đổi là cả quy trình hay chỉ vài bước. Nếu thứ tự cố định và chỉ vài điểm nhỏ thay đổi theo kênh, tôi dùng Template Method: lớp cha giữ method final điều khiển thứ tự, gọi các abstract method hoặc hook; lớp con chỉ điền bước. Nếu cả thuật toán hoặc nhiều bước thay đổi theo kênh, tenant, hoặc cần chọn runtime hay ghép nhiều biến thể, tôi dùng Strategy: interface nhỏ, các implementation độc lập, context nhận qua constructor, Spring tiêm bean theo kênh để thêm kênh chỉ thêm class. Thực tế tôi thường kết hợp: giữ khung thứ tự trong một orchestrator ổn định, tách bước biến đổi thành Strategy; như vậy không cần kế thừa. Bẫy của Template Method là lớp cha phình to vì quá nhiều hook, fragile base class, và gọi method overridable trong constructor. Bẫy của Strategy là tạo lại switch chọn strategy hoặc để state trong singleton bean. Tôi luôn test thứ tự bước và từng strategy; khi refactor 5 kênh thanh toán từ base 14 hook xuống 2 strategy, thời gian thêm kênh giảm từ 6 ngày xuống 2 ngày."

> Senior tip: Template Method khóa thứ tự nên hãy để method khung là final, nhưng nhớ CGLIB của Spring không proxy được method final: đừng đặt @Transactional hay @Cacheable lên chính method khung final đó. Khi số hook vượt quá 3 hoặc bắt đầu xuất hiện boolean flag theo kênh, đó là tín hiệu chuyển phần biến đổi sang Strategy. Tôi đã thấy một lớp cha 14 hook gây regression cho kênh không liên quan, mất 4 giờ và ảnh hưởng 1.500 đơn/ngày; từ đó quy ước của team là hook phải có lý do nghiệp vụ rõ và mỗi strategy phải có test riêng.

### Lỗi hay gặp khi trả lời câu này

- Chỉ mô tả định nghĩa hai pattern mà không nói tiêu chí chọn và ví dụ kết hợp.
- Nói Template Method luôn tốt hơn hoặc Strategy luôn tốt hơn, không nói đánh đổi.
- Quên bẫy gọi method overridable trong constructor hoặc annotation trên method final.
- Không nhắc Strategy vẫn có thể tái sinh switch ở chỗ chọn implementation.

`,
    follow: [
      'Template Method và Strategy có thể kết hợp trong cùng một service như thế nào?',
      'Vì sao gọi method overridable trong constructor lại nguy hiểm trong Java? Cho ví dụ.',
      'Với Spring bean, chọn Strategy theo kênh thanh toán thế nào để không sinh lại switch?',
    ],
    tags: ['Template Method', 'Strategy', 'inheritance', 'composition', 'fragile base class', 'polymorphism', 'Spring AOP'],
    refs: [
      { type: 'article', title: 'Template Method Pattern (Refactoring.Guru)', url: 'https://refactoring.guru/design-patterns/template-method' },
      { type: 'article', title: 'Strategy Pattern (Refactoring.Guru)', url: 'https://refactoring.guru/design-patterns/strategy' },
    ],
  },

  {
    id: 'patterns-032',
    topic: 'patterns',
    level: 'lead',
    q: 'Tầng nghiệp vụ đang rối vì OrderService gọi trực tiếp InventoryService, PaymentGateway, MailService, LoyaltyService và tự viết SQL; nhiều service gọi chéo nhau. Bạn dùng Mediator, Repository và Unit of Work thế nào để giảm phụ thuộc trực tiếp, và đánh đổi của từng mẫu khi áp dụng ở quy mô team lớn?',
    a: `**Tóm tắt:** Ba mẫu giải ba vấn đề khác nhau: Mediator gom tương tác giữa nhiều cộng tác viên vào một điểm điều phối để chúng không gọi chéo nhau; Repository che chi tiết lưu trữ sau interface hướng nghiệp vụ; Unit of Work gom nhiều thay đổi của một use case vào một giao dịch, chỉ commit một lần. Trong backend Java, một use case (application service) thường đóng vai trò mediator, có biên Unit of Work, gọi các Repository/Port và để domain aggregate giữ invariant. Đánh đổi chính: mediator dễ thành God Service, Repository dễ rò rỉ JPA/lazy/N+1 và thêm mapping, Unit of Work dễ làm transaction dài, giữ kết nối và khóa quá lâu nếu gọi mạng bên ngoài trong giao dịch.

### Giải thích thuật ngữ lần đầu

- **Mediator (hòa giải viên):** mẫu hành vi đưa một object trung tâm điều phối tương tác giữa nhiều object "đồng nghiệp" để chúng không tham chiếu trực tiếp lẫn nhau. Ví dụ đời thường: điều phối viên ở sân bay nhận yêu cầu từ hãng bay, khách và an ninh rồi điều phối; các bên không gọi nhau trực tiếp. Trong backend, use case orchestrator là một dạng mediator thực dụng.
- **Facade và Mediator khác nhau:** Facade chỉ che một hệ thống con theo một chiều (client gọi vào, hệ thống con không biết Facade); Mediator điều phối tương tác giữa các đồng nghiệp, có thể hai chiều và có quyết định luồng xử lý.
- **Repository (kho lưu trữ):** abstraction cung cấp giao diện giống collection cho object nghiệp vụ, ẩn SQL/JPA/HTTP bên dưới. Ví dụ đời thường: bạn nói với thủ thư "tìm quyển sách mã X", thủ thư tự vào kho tìm; bạn không cần biết sách nằm kệ nào hay kho dùng máy gì.
- **DAO và Repository:** DAO (data access object) thường gắn với bảng/row và thao tác dữ liệu thô như {{insertOrderRow}}; Repository gắn với domain/aggregate, ví dụ {{save(order)}} lưu cả đơn và dòng hàng như một đơn vị nghiệp vụ. Repository có thể dùng DAO/ORM bên trong.
- **Aggregate và aggregate root:** aggregate là cụm object nghiệp vụ phải luôn nhất quán cùng nhau (ví dụ Order và các OrderLine); aggregate root là object đại diện đứng ngoài cụm (Order). Mọi thay đổi đi qua root, mọi người bên ngoài chỉ được giữ id của root.
- **DDD (Domain-Driven Design):** cách thiết kế phần mềm lấy mô hình nghiệp vụ làm trung tâm, chia hệ thống thành các miền và giữ nhất quán theo aggregate; không phải thư viện hay framework, chỉ là tập nguyên tắc thiết kế.
- **Anemic domain model (mô hình miền thiếu máu):** entity chỉ có getter/setter, toàn bộ logic nghiệp vụ nằm ở service; dễ sinh mediator/God Service ôm hết logic và dữ liệu không tự bảo vệ invariant.
- **Unit of Work (đơn vị công việc):** object theo dõi các thay đổi trên nhiều object trong một giao dịch nghiệp vụ và commit một lần ở cuối, hoặc rollback tất cả nếu có lỗi. Ví dụ đời thường: một phiếu thu ghi nhiều khoản, cuối ca kế toán đối soát và chốt một lần chứ không chốt từng dòng.
- **Transaction (giao dịch) và ACID:** giao dịch DB đảm bảo tất cả hoặc không (atomicity), giữ trạng thái hợp lệ (consistency), cô lập giữa các giao dịch (isolation) và bền sau commit (durability). Commit là chốt, rollback là huỷ.
- **JPA, Hibernate, ORM:** JPA là chuẩn Java cho ánh xạ object sang bảng; Hibernate là implementation phổ biến mà Spring Boot 3.x dùng mặc định; ORM (object-relational mapping) là kỹ thuật ánh xạ object sang bảng. Đọc thêm về Hibernate 6.x nếu phỏng vấn sâu.
- **Persistence context, identity map, dirty checking, flush:** persistence context là vùng nhớ Hibernate quản lý entity trong một giao dịch; identity map đảm bảo mỗi dòng bảng chỉ có một object trong vùng; dirty checking so entity với snapshot để tự sinh câu UPDATE khi phát hiện thay đổi; flush là lúc các câu SQL được gửi xuống DB (thường trước commit).
- **Spring @Transactional:** annotation đánh dấu method chạy trong giao dịch; Spring bọc bean bằng proxy để mở transaction trước method và commit/rollback sau. Mặc định chỉ rollback với RuntimeException và Error; checked exception phải khai báo {{rollbackFor}} nếu muốn rollback.
- **AOP proxy và self-invocation:** Spring AOP tạo proxy quanh bean; nếu method trong cùng bean tự gọi method khác của chính nó (self-invocation), lời gọi không đi qua proxy nên @Transactional có thể mất tác dụng.
- **Connection pool và HikariCP:** pool là tập kết nối DB được mở sẵn và dùng lại; HikariCP là pool mặc định trong Spring Boot. Nếu mọi kết nối đều bị giữ bởi transaction chậm, request mới phải chờ và có thể hết giờ.
- **Little's Law:** số việc đang xử lý đồng thời xấp xỉ tốc độ đến nhân thời gian xử lý (ví dụ 50 request/giây nhân 0,5 giây = 25 request đồng thời).
- **Port và adapter:** port là interface đặt ở lõi nghiệp vụ (ví dụ {{OrderRepository}}); adapter là implementation công nghệ ở ngoài (JPA, HTTP, Kafka). Lõi phụ thuộc vào port, adapter phụ thuộc vào lõi, nhờ đó thay DB hay test bằng fake không sửa nghiệp vụ.
- **Idempotency (tính bất biến của thao tác):** gửi cùng một yêu cầu nhiều lần chỉ có tác dụng một lần nhờ khóa chống trùng (idempotency key). Ví dụ gửi lại yêu cầu trừ tiền với cùng mã khóa sẽ không bị trừ hai lần.
- **Outbox pattern:** ghi việc cần gửi (ví dụ lệnh gọi cổng thanh toán hoặc sự kiện) vào một bảng trong cùng transaction DB, sau đó worker đọc bảng và gửi ra ngoài; đảm bảo không mất việc dù commit DB thành công rồi tiến trình chết.
- **OSIV (open session in view):** thuộc tính của Spring Boot giữ EntityManager mở suốt quá trình render response để lazy loading chạy được; nó che lỗi thiết kế và kéo dài thời gian giữ kết nối, Spring Boot mặc định bật và có cảnh báo khi khởi động.

### Cái gì và vì sao cần ba mẫu này

Khi {{OrderService}} gọi trực tiếp 5 thành phần, tự viết SQL và các service gọi chéo nhau, có ba loại phụ thuộc bị trộn lẫn:

- **Phụ thuộc giữa các cộng tác viên:** OrderService biết InventoryService, InventoryService lại biết OrderService, MailService được gọi từ nhiều chỗ; đồ thị phụ thuộc dày, khó test và dễ sinh phụ thuộc vòng (circular dependency). Mediator đưa tương tác về một use case trung gian.
- **Phụ thuộc vào cơ chế lưu trữ:** service biết tên bảng, câu SQL, kiểu dữ liệu của DB; đổi schema hoặc viết test không cần DB trở nên khó. Repository tách nghiệp vụ khỏi chi tiết lưu trữ.
- **Phụ thuộc về nhất quán dữ liệu:** một use case sửa đơn, trừ kho, ghi thanh toán; nếu mỗi repository tự commit thì có thể xong một phần rồi lỗi phần sau. Unit of Work gom toàn bộ thay đổi DB vào một giao dịch.

Ba mẫu bổ sung cho nhau, không thay thế nhau: Mediator trả lời "ai điều phối ai làm việc gì", Repository trả lời "lưu dữ liệu ở đâu mà nghiệp vụ không cần biết", Unit of Work trả lời "các thay đổi đó có nhất quán hay không".

### Kiến trúc kết hợp: use case là Mediator, biên là Unit of Work

Luồng dưới đây cố ý tách hai giao dịch DB (tx1 và tx2) và gọi cổng thanh toán ở giữa, sau khi tx1 đã commit, để không giữ kết nối DB trong lúc chờ mạng:

~~~seq
title: Một use case đặt hàng qua Mediator và Unit of Work
actors: Client | OrderUseCase | InventoryRepo | PaymentPort | OrderRepo
Client -> OrderUseCase: placeOrder(cmd)
note OrderUseCase: tx1 (Unit of Work): reserve + save PENDING
OrderUseCase -> InventoryRepo: reserve(items)
InventoryRepo --> OrderUseCase: đã giữ kho
OrderUseCase -> OrderRepo: save(order PENDING)
OrderRepo --> OrderUseCase: id, PENDING
note OrderUseCase: commit tx1
OrderUseCase -> PaymentPort: charge(idempotencyKey, amount)
PaymentPort --> OrderUseCase: mã giao dịch
note OrderUseCase: tx2 cập nhật PAID hoặc hủy nếu lỗi
OrderUseCase -> OrderRepo: markPaid(id)
OrderUseCase --> Client: 201 Created
~~~

~~~java
interface OrderRepository { Order save(Order order); Optional<Order> findById(OrderId id); }
interface InventoryPort { void reserve(OrderId id, List<Item> items); }
interface PaymentPort { PaymentResult charge(OrderId id, Money amount); }

@Service
class PlaceOrderUseCase {                       // Mediator: điều phối một use case, không gọi chéo service
    private final OrderRepository orders;
    private final InventoryPort inventory;
    private final PaymentPort payment;
    private final TransactionTemplate tx;       // biên Unit of Work cho DB
    PlaceOrderUseCase(OrderRepository o, InventoryPort i, PaymentPort p, TransactionTemplate tx) {
        this.orders = o; this.inventory = i; this.payment = p; this.tx = tx;
    }
    OrderId handle(PlaceOrderCommand cmd) {
        OrderId id = tx.execute(status -> {      // tx1: tất cả hoặc không cho DB
            Order order = Order.create(cmd);     // invariant nằm trong aggregate Order
            inventory.reserve(order.id(), cmd.items());
            orders.save(order);                  // order ở trạng thái PENDING
            return order.id();
        });
        // Gọi mạng SAU commit, không giữ connection/lock DB trong lúc chờ cổng thanh toán
        PaymentResult result = payment.charge(id, cmd.amount());
        tx.executeWithoutResult(status -> orders.findById(id).orElseThrow().markPaid(result));
        // Production cần nhánh lỗi: charge lỗi -> tx2 đánh FAILED, nhả kho, retry cùng idempotency key
        return id;
    }
}
~~~

Giải thích các quyết định trong code:

- Ba interface {{OrderRepository}}, {{InventoryPort}}, {{PaymentPort}} là port ở lõi nghiệp vụ; implementation JPA gọi REST hoặc message queue là adapter ở ngoài. Đổi DB hoặc cổng thanh toán không sửa {{PlaceOrderUseCase}}; test use case dùng fake repository ghi vào {{HashMap}}.
- {{PlaceOrderUseCase}} là mediator: nó là nơi duy nhất biết thứ tự của use case đặt hàng; Inventory, Payment, Order không biết nhau. Mỗi use case một lớp (đặt hàng, hủy, hoàn tiền) để tránh một mediator khổng lồ.
- {{TransactionTemplate}} (hoặc {{@Transactional}} trên một bean public riêng) là biên Unit of Work. {{tx1}} chỉ chứa việc DB: reserve, save; nếu một bước ném RuntimeException, toàn bộ tx1 rollback. {{tx2}} cập nhật trạng thái sau khi cổng thanh toán trả về.
- Trong JPA/Hibernate, entity {{Order}} được load trong tx2 và {{markPaid}} đổi field; dirty checking tự sinh UPDATE khi flush/commit, không cần gọi {{save}} lần nữa. Nếu dùng JDBC thuần hoặc MyBatis thì phải gọi câu UPDATE rõ ràng trong cùng tx.
- Không đặt lời gọi HTTP/REST vào trong {{tx1}}: giao dịch DB không thể rollback việc cổng thanh toán đã trừ tiền, và giữ kết nối DB trong lúc chờ mạng sẽ làm cạn connection pool. Khi cần bảo đảm không mất việc, ghi ý định vào bảng outbox trong tx1 rồi worker gửi sau; khi gửi lại dùng idempotency key để không trừ tiền hai lần.

### Mediator: giảm mạng phụ thuộc giữa các service

**Cơ chế:** thay vì 5 service gọi nhau tạo tối đa N x (N-1) mũi tên, mỗi cộng tác viên chỉ nhận việc từ mediator/use case và không giữ tham chiếu tới cộng tác viên khác. Khi quy trình cần thêm bước (ví dụ kiểm tra gian lận trước khi giữ kho), bạn sửa một mediator thay vì sửa nhiều service và tránh vòng phụ thuộc.

**Đánh đổi:**

- Mediator dễ phình thành God Service (lớp làm quá nhiều việc, biết quá nhiều class) nếu một lớp điều phối cả chục use case; hãy tách theo use case và giữ mediator mỏng, chỉ điều phối thứ tự và transaction, còn invariant để aggregate đảm nhiệm.
- Mediator có thể làm mô hình miền thiếu máu nếu mọi logic bị kéo từ entity lên mediator; hãy để {{Order}} tự kiểm tra trạng thái hợp lệ khi {{markPaid}} hoặc {{cancel}}.
- Mediator là điểm nóng thay đổi và điểm nghẽn khi review; team lớn nên có quy ước mỗi use case một file, giới hạn số phụ thuộc (ví dụ 4–5) và không cho mediator gọi mediator khác.
- Với luồng phân tán nhiều bước qua microservice, mediator in-memory không đủ; cần orchestrator bền (saga/state machine) có lưu trạng thái và bước bù trừ, cái giá là hạ tầng và độ phức tạp vận hành lớn hơn nhiều.

### Repository: giảm phụ thuộc vào chi tiết lưu trữ

**Cơ chế:** định nghĩa interface tại tầng lõi theo ngôn ngữ nghiệp vụ, ví dụ {{OrderRepository}} với {{findById}}, {{save}}; implementation ở tầng hạ tầng dùng JPA, JDBC hoặc gọi service khác. Mỗi aggregate root có một repository, {{save(order)}} lưu cả cụm Order và OrderLine trong một đơn vị nhất quán.

**Đánh đổi:**

- Thêm interface và lớp mapping giữa domain object và JPA entity; với CRUD đơn giản, mapping thủ công tốn công. Có thể dùng entity JPA làm domain nếu team chấp nhận phụ thuộc JPA trong domain, nhưng phải biết cái giá: lazy proxy, constructor, annotation rò rỉ vào nghiệp vụ.
- Spring Data JPA cho phép viết {{interface OrderRepo extends JpaRepository<OrderEntity, Long>}} và tự sinh implementation, rất nhanh cho CRUD; nhưng nó trả về entity/Page của JPA, dễ kéo lazy association ra ngoài transaction gây {{LazyInitializationException}} hoặc N+1 query khi map sang DTO. Hãy đo số câu SQL, dùng fetch join hoặc {{@EntityGraph}}, hoặc projection cho màn hình đọc.
- Repository generic kiểu {{BaseRepository<T, ID>}} cho mọi bảng làm mất ngôn ngữ nghiệp vụ và khuyến khích truy vấn chéo aggregate; ưu tiên repository theo aggregate, còn báo cáo phức tạp dùng query service/read model riêng.
- Repository không nên tự mở transaction riêng cho từng lệnh khi nằm trong một use case nhiều bước; nếu mỗi {{save}} commit ngay thì bước sau lỗi để lại dữ liệu nửa vời. Transaction thuộc về use case/Unit of Work. Lưu ý trong Spring Data JPA, method ghi của repository mặc định có transaction riêng khi không có transaction bao ngoài.
- Test: use case test bằng fake repository (nhanh, không cần DB); integration test repository nên chạy với DB thật cùng phiên bản, thường dùng Testcontainers (thư viện khởi động database thật trong container cho test) để bắt khác biệt SQL giữa H2 và PostgreSQL.

### Unit of Work: gom thay đổi vào một giao dịch

**Cơ chế:** mở giao dịch ở đầu use case, mọi thay đổi trên aggregate được ghi nhận; cuối use case gọi flush/commit một lần; lỗi xảy ra thì rollback toàn bộ thay đổi DB. Với JPA/Hibernate, {{EntityManager}} chính là Unit of Work: persistence context giữ identity map (mỗi dòng một object), dirty checking (tự phát hiện field đổi) và flush (sinh SQL) khi commit. Với JDBC thuần hoặc muốn kiểm soát rõ, dùng {{TransactionTemplate}} bọc các lệnh.

**Đánh đổi và bẫy:**

- Transaction dài giữ kết nối DB và khóa dòng; càng nhiều request đồng thời càng dễ cạn connection pool. Công thức Little's Law: số kết nối bị giữ xấp xỉ throughput nhân thời gian giữ transaction. Ví dụ 55 request/giây, mỗi transaction giữ 0,7 giây thì cần khoảng 38,5 kết nối; pool đặt 30 là chắc chắn có request phải chờ.
- Không gọi mạng bên ngoài (HTTP, email, message queue đồng bộ) trong transaction DB; hãy gọi sau commit và dùng idempotency, outbox hoặc bước bù trừ. Nếu gọi trong transaction, DB rollback không lấy lại được tiền đã trừ ở cổng thanh toán.
- Phát sự kiện trước commit có thể gửi email/thông báo cho đơn hàng cuối cùng bị rollback; dùng {{@TransactionalEventListener(phase = AFTER_COMMIT)}} hoặc ghi outbox trong cùng transaction.
- {{@Transactional}} mất tác dụng khi self-invocation (method này gọi method khác cùng bean) hoặc khi bean được tạo bằng {{new}}; và mặc định không rollback với checked exception, phải khai báo {{rollbackFor}}.
- Lazy loading ngoài transaction ném {{LazyInitializationException}}; bật OSIV để che lỗi là cái bẫy vì EntityManager bị giữ suốt request, dễ sinh N+1 và kéo dài connection. Nên tắt OSIV và fetch dữ liệu cần dùng trong transaction.
- Transaction không phải công cụ chống mất cập nhật (lost update) khi hai người sửa cùng dòng; dùng khóa lạc quan {{@Version}} hoặc khóa bi quan tùy tình huống, và giữ transaction đủ ngắn.
- Thay đổi đồng thời trên nhiều aggregate: một Unit of Work không nên ôm quá nhiều aggregate khác nhau nếu chúng không cần nhất quán tức thời; cân nhắc sự kiện/outbox hoặc saga để tránh lock chéo.

### Bảng đánh đổi tổng hợp

| Mẫu | Giảm phụ thuộc gì | Đánh đổi chính | Dấu hiệu lạm dụng | Nên dùng khi |
|---|---|---|---|---|
| Mediator | Phụ thuộc chéo giữa các cộng tác viên; gom thứ tự luồng | Thêm lớp trung gian; dễ thành God Service; điểm nóng thay đổi | Một lớp 1.000 dòng điều phối 20 use case; mediator gọi mediator khác | Luồng có nhiều cộng tác viên, cần thứ tự rõ, tránh vòng phụ thuộc |
| Repository | Phụ thuộc SQL/JPA/DB trong nghiệp vụ | Mapping, interface; nguy cơ rò rỉ lazy/N+1; generic hóa quá mức | Repository cho từng bảng, trả entity lộ ra ngoài, query báo cáo nhét vào | Cần đổi lưu trữ, test nhanh bằng fake, giữ domain sạch |
| Unit of Work | Phụ thuộc vào việc tự commit từng lệnh; đảm bảo nhất quán | Transaction dài, lock, cạn pool; bẫy proxy/lazy | Transaction bọc HTTP call, method @Transactional gọi nội bộ, OSIV bật | Một use case sửa nhiều dữ liệu DB cần tất cả hoặc không |

### Lỗi hay gặp khi áp dụng

- **Mediator thành God Service:** gộp mọi use case vào một {{OrderService}} 1.000 dòng; hãy tách {{PlaceOrderUseCase}}, {{CancelOrderUseCase}}, {{RefundOrderUseCase}} và giữ mỗi lớp vài chục dòng điều phối.
- **Repository không tách khỏi transaction:** service gọi {{orders.save}} rồi {{inventory.decrease}}, mỗi lệnh commit riêng; lệnh thứ hai lỗi để lại đơn không có hàng đã trừ. Đặt biên giao dịch ở use case.
- **Gọi cổng thanh toán trong transaction:** giữ kết nối DB trong lúc chờ HTTP và không rollback được giao dịch ngoài; gọi sau commit kèm idempotency.
- **Gửi thông báo trước commit:** rollback xong khách vẫn nhận email xác nhận; dùng sau commit hoặc outbox.
- **Quên self-invocation:** method public {{@Transactional}} gọi method khác trong cùng class; lời gọi không qua proxy nên không có transaction; tách sang bean khác hoặc gọi qua chính proxy.
- **Tin vào OSIV và lazy:** mọi thứ chạy ở môi trường dev nhưng production bật/tắt khác nhau gây {{LazyInitializationException}} hoặc N+1; đo SQL và tắt OSIV có chủ đích.
- **Không có trạng thái nghiệp vụ rõ:** cổng thanh toán lỗi sau khi DB đã ghi PENDING, cần state machine (PENDING -> PAID/FAILED/CANCELLED), retry với cùng idempotency key và bước bù nhả kho; đừng để trạng thái treo vô hạn.

### Ví dụ đời thực

Một nền tảng bán hàng online có {{OrderService}} 1.100 dòng, constructor nhận 9 phụ thuộc, trong đó {{OrderService}} và {{InventoryService}} gọi nhau vòng tròn. Khi nâng Spring Boot 2.5 lên 3.2, ứng dụng không khởi động được vì từ Spring Boot 2.6 mặc định cấm tham chiếu vòng (trước đó team bật tạm {{spring.main.allow-circular-references=true}} để che). Cùng lúc, method đặt hàng đánh dấu {{@Transactional}} và gọi cổng thanh toán HTTP mất trung bình 700ms bên trong giao dịch; SQL chỉ chiếm 9ms. HikariCP đặt tối đa 30 kết nối; giờ cao điểm 55 request/giây, theo Little's Law cần khoảng 55 x 0,7 = 38,5 kết nối nên pool luôn đầy, request phải chờ và báo lỗi hết giờ lấy kết nối ("Connection is not available, request timed out after 30000ms"). Khoảng 2% đơn thất bại giờ cao điểm, p99 đặt hàng 3,1 giây, APM (công cụ theo dõi thời gian từng request) cho thấy transaction kéo dài 720ms trong khi SQL chỉ 9ms. Team mất 6 tuần refactor: định nghĩa 3 port cho kho, thanh toán, đơn; tách 3 use case làm mediator; đưa invariant vào aggregate Order; repository JPA mỗi aggregate một cái; dùng {{TransactionTemplate}} cho biên Unit of Work; gọi thanh toán sau commit với idempotency key và worker retry/outbox; thông báo gửi sau commit; viết ADR (tài liệu ghi quyết định kiến trúc) để cả team thống nhất quy ước. Kết quả đo: constructor nhiều nhất 4 phụ thuộc, không còn vòng, nâng lên Spring Boot 3.2 khởi động bình thường; thời gian giữ transaction trung bình từ 700ms xuống 12ms; kết nối HikariCP cao nhất giảm từ 30/30 xuống 6; p99 đặt hàng từ 3,1 giây xuống 260ms; hệ thống chịu được 300 request/giây với cùng pool; lỗi hết giờ lấy kết nối từ 2% xuống 0 trong 6 tháng; 120 test use case chạy bằng fake repository mất khoảng 1 giây thay vì phải dựng DB. Cái giá: 6 tuần công sức, khoảng 12 file/interface mới phải bảo trì, và phải đào tạo team về quy ước transaction.

### Trả lời mẫu khi phỏng vấn

"Tôi tách ba vấn đề. Mediator giảm phụ thuộc giữa các đối tượng: mỗi use case là một mediator mỏng điều phối kho, thanh toán, đơn hàng; các cộng tác viên không gọi nhau nên hết vòng phụ thuộc, mỗi use case một lớp tránh God Service. Repository che chi tiết lưu trữ: interface ở lõi theo aggregate, adapter JPA hoặc HTTP ở ngoài; test use case bằng fake repository; tránh generic repository theo bảng và trả entity lộ lazy/N+1. Unit of Work gom thay đổi của một use case vào một giao dịch; với JPA, EntityManager là Unit of Work nhờ identity map và dirty checking, Spring @Transactional mở đóng qua proxy. Nguyên tắc chính là transaction chỉ bao việc DB, không gọi mạng; thanh toán gọi sau commit với idempotency key và outbox hoặc bù trừ. Đánh đổi: mediator dễ phình và làm domain thiếu máu nên invariant nằm trong aggregate; repository thêm mapping và dễ rò rỉ JPA; transaction dài giữ lock và làm cạn pool, số kết nối đồng thời xấp xỉ throughput nhân thời gian transaction. Có dự án 55 request/giây nhân 0,7 giây là 38,5 kết nối trong khi pool có 30, nên chúng tôi tách thanh toán khỏi transaction; transaction từ 700ms xuống 12ms, p99 từ 3,1 giây xuống 260ms."

> Senior tip: Câu hỏi tôi luôn hỏi khi review là: transaction của bạn kéo dài bao nhiêu ms và có cuộc gọi mạng nào bên trong không. Hãy đo bằng APM hoặc metric và nhớ Little's Law: số kết nối đồng thời xấp xỉ throughput nhân thời gian giữ transaction. Một pool 30 kết nối ăn 38 kết nối chỉ vì một lời gọi thanh toán 700ms nằm trong @Transactional là sự cố sẽ đến giờ cao điểm chắc chắn. Đặt ngân sách transaction DB dưới 50ms, cấm HTTP call bên trong, mỗi use case một mediator, mỗi aggregate một repository, và ghi quy ước đó thành tài liệu cho cả team không phải nhớ miệng.

### Lỗi hay gặp khi trả lời câu này

- Kể Mediator, Repository, Unit of Work như ba mẫu tách rời, không nói chúng bổ sung nhau thế nào trong một use case.
- Không nói đánh đổi và dấu hiệu lạm dụng: God Service, generic repository, transaction dài/cạn pool.
- Không biết JPA/Hibernate đã là Unit of Work với dirty checking; hoặc ngược lại nhầm Unit of Work luôn phải tự viết tay.
- Quên các bẫy Spring: self-invocation của @Transactional, checked exception không rollback mặc định, lazy ngoài transaction, OSIV.

`,
    follow: [
      'Repository và DAO khác nhau thế nào, và vì sao không nên tạo một generic repository cho mọi bảng?',
      'Vì sao đặt @Transactional ở từng method repository là không đủ cho một use case nhiều bước?',
      'Mediator khác Facade ở điểm nào, và làm sao ngăn mediator thành God Service khi team lớn?',
    ],
    tags: ['Mediator', 'Repository', 'Unit of Work', 'DDD', 'aggregate', 'transaction', '@Transactional', 'HikariCP', 'outbox', 'idempotency'],
    refs: [
      { type: 'article', title: 'Repository (Martin Fowler)', url: 'https://martinfowler.com/eaaCatalog/repository.html' },
      { type: 'article', title: 'Unit of Work (Martin Fowler)', url: 'https://martinfowler.com/eaaCatalog/unitOfWork.html' },
      { type: 'article', title: 'Mediator Pattern (Refactoring.Guru)', url: 'https://refactoring.guru/design-patterns/mediator' },
    ],
  }
);
