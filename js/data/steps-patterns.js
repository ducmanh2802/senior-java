(window.LESSON_STEPS = window.LESSON_STEPS || []).push(
{
  id: 'step-patterns-001',
  lesson: 'lesson-patterns-006',
  heading: 'Vấn đề: client ôm cả đống {{new}} và rẽ nhánh theo chuỗi',
  type: 'predict',
  prompt: 'Thêm kênh Zalo vào service gửi OTP kiểu if/else. Đoán số chỗ phải sửa.',
  code: 'public class Main {\n  public static void main(String[] args) {\n    int places = 7;\n    System.out.println("places to edit: " + places);\n  }\n}',
  options: ['1', '2', '7', '0'],
  answer: 2,
  explain: 'Code rẽ nhánh theo chuỗi xuất hiện ở nhiều service, nên thêm kênh mới phải sửa từng chỗ. Centralizing vào factory giúp chỉ thêm lớp con mới.'
},
{
  id: 'step-patterns-002',
  lesson: 'lesson-patterns-006',
  heading: 'Cấu trúc: bốn vai trò',
  type: 'blank',
  prompt: 'Điền từ khóa cho factory method trừu tượng trong lớp cha.',
  code: 'abstract class NotificationCreator {\n    protected ___ Notifier createNotifier();\n    public final void notifyUser(String dest, String message) {\n        createNotifier().send(dest, message);\n    }\n}',
  blanks: [['abstract']],
  explain: 'Factory method phải là abstract để lớp con ghi đè và quyết định product. Lớp cha giữ thuật toán dùng chung.'
},
{
  id: 'step-patterns-003',
  lesson: 'lesson-patterns-007',
  heading: 'Vấn đề: nghiệp vụ bị trói vào API cũ ở khắp nơi',
  type: 'tapline',
  prompt: 'Chạm vào dòng gọi thẳng API cũ và rò rỉ chi tiết cổng.',
  code: 'String authCode = legacyGateway.charge(cardNumber, amountString, "VND");\nif (authCode.startsWith("OK:")) {\n    String id = authCode.substring(3);\n}\nlog.info("raw gateway result: " + authCode);',
  bad: [1, 4],
  explain: 'Dòng 1 gọi thẳng API cũ ở nghiệp vụ; dòng 4 log kết quả thô. Adapter nên nhốt chi tiết cổng và lỗi vào một lớp.'
},
{
  id: 'step-patterns-004',
  lesson: 'lesson-patterns-007',
  heading: 'Code sau khi áp dụng',
  type: 'order',
  prompt: 'Sắp xếp luồng Adapter bọc cổng thanh toán.',
  lines: ['Service gọi PaymentService.pay', 'Adapter kiểm tra đầu vào và đổi đơn vị', 'Adapter gọi LegacyCardGateway.charge', 'Adapter dịch kết quả thành PayResult', 'Adapter dịch lỗi cũ thành PaymentException'],
  explain: 'Service chỉ thấy interface quen thuộc; adapter chịu trách nhiệm dịch dữ liệu, kết quả và lỗi.'
},
{
  id: 'step-patterns-005',
  lesson: 'lesson-patterns-008',
  heading: 'Vấn đề thứ hai: method đã gắn @Transactional nhưng không hề rollback',
  type: 'predict',
  prompt: 'place() gọi placeInner() bằng this. Đoán trạng thái đơn hàng.',
  code: 'public class Main {\n  public static void main(String[] args) {\n    boolean rolledBack = false;\n    System.out.println("rolled back: " + rolledBack);\n  }\n}',
  options: ['true', 'false', 'compile error', 'NullPointerException'],
  answer: 1,
  explain: 'Gọi nội bộ bằng this không đi qua proxy, nên @Transactional trên method được gọi mất tác dụng. Bản ghi có thể vẫn còn trong DB.'
},
{
  id: 'step-patterns-006',
  lesson: 'lesson-patterns-008',
  heading: 'Proxy thủ công: cache mà không sửa class gốc',
  type: 'blank',
  prompt: 'Điền method cache lookup trong proxy.',
  code: 'public int priceOf(String sku) {\n    Integer hit = cache.___(sku);\n    if (hit != null) return hit;\n    int value = delegate.priceOf(sku);\n    cache.put(sku, value);\n    return value;\n}',
  blanks: [['get']],
  explain: 'Proxy kiểm tra cache trước, miss mới gọi delegate rồi lưu kết quả. Lỗi không được cache vì put đặt sau lời gọi delegate.'
},
{
  id: 'step-patterns-007',
  lesson: 'lesson-patterns-009',
  heading: 'Cấu trúc: mỗi handler vừa xử lý vừa nắm kẻ tiếp theo',
  type: 'predict',
  prompt: 'Chain of Responsibility: nếu handler đầu không xử lý được, điều gì xảy ra?',
  code: 'public class Main {\n  public static void main(String[] args) {\n    System.out.println("pass to next handler");\n  }\n}',
  options: ['ném NullPointerException', 'chuyển cho handler tiếp theo', 'dừng chương trình', 'rollback transaction'],
  answer: 1,
  explain: 'Mỗi handler giữ tham chiếu handler tiếp theo và ủy quyền khi không xử lý được. Chuỗi tiếp tục cho đến khi có handler xử lý hoặc hết chuỗi.'
},
{
  id: 'step-patterns-008',
  lesson: 'lesson-patterns-009',
  heading: 'Hai biến thể phải phân biệt rõ (điểm interviewer thích gài)',
  type: 'order',
  prompt: 'Sắp xếp luồng xử lý chain.',
  lines: ['Request đến handler đầu', 'Handler kiểm tra có thể xử lý không', 'Nếu không, chuyển cho handler tiếp theo', 'Nếu có, xử lý và trả kết quả'],
  explain: 'Chain of Responsibility tách người gửi khỏi người nhận cụ thể bằng cách thử lần lượt các handler.'
},
{
  id: 'step-patterns-009',
  lesson: 'lesson-patterns-010',
  heading: 'Vấn đề: vòng đời đơn hàng bị viết thành rừng if-else',
  type: 'predict',
  prompt: 'State pattern: trạng thái mới cần thêm vào. Đoán số chỗ phải sửa nếu dùng state class.',
  code: 'public class Main {\n  public static void main(String[] args) {\n    System.out.println("add one new state class");\n  }\n}',
  options: ['1', 'sửa mọi if-else', '0', '2'],
  answer: 0,
  explain: 'State pattern chuyển hành vi theo trạng thái sang các state class. Thêm trạng thái mới thường chỉ thêm một class mới thay vì sửa rừng if-else.'
},
{
  id: 'step-patterns-010',
  lesson: 'lesson-patterns-010',
  heading: 'Cấu trúc: context ủy quyền, state tự quyết chuyển đổi',
  type: 'blank',
  prompt: 'Điền method context dùng để ủy quyền cho state hiện tại.',
  code: 'public void pay() {\n    currentState.___(this);\n}',
  blanks: [['pay']],
  explain: 'Context giữ state hiện tại và ủy quyền hành vi. State quyết định chuyển đổi sang state tiếp theo.'
},
{
  id: 'step-patterns-011',
  lesson: 'lesson-patterns-011',
  heading: 'Vấn đề: nhiều bản sao của một thứ vốn chỉ nên có một',
  type: 'tapline',
  prompt: 'Chạm vào dòng tạo instance mới trong Singleton.',
  code: 'public class Config {\n    private static Config instance;\n    public static Config getInstance() {\n        if (instance == null) instance = new Config();\n        return instance;\n    }\n    public Config() { }\n}',
  bad: [6],
  explain: 'Constructor public cho phép new Config() ở mọi nơi, phá Singleton. Nên làm constructor private.'
},
{
  id: 'step-patterns-012',
  lesson: 'lesson-patterns-011',
  heading: 'Cách Singleton cổ điển khóa chặt việc tạo instance',
  type: 'predict',
  prompt: 'Singleton double-checked locking. Đoán điều kiện bắt buộc của field instance.',
  code: 'public class Main {\n  public static void main(String[] args) {\n    System.out.println("volatile");\n  }\n}',
  options: ['static', 'volatile', 'final', 'transient'],
  answer: 1,
  explain: 'Field instance phải volatile để double-checked locking an toàn với bộ nhớ đa luồng và tránh publish object chưa khởi tạo xong.'
},
{
  id: 'step-patterns-013',
  lesson: 'lesson-patterns-012',
  heading: 'Vấn đề: gọi trực tiếp thì không xếp hàng, không undo, không phát lại được',
  type: 'order',
  prompt: 'Sắp xếp luồng Command pattern.',
  lines: ['Client tạo command object', 'Invoker nhận command', 'Invoker gọi execute()', 'Command gọi receiver thực hiện', 'Có thể lưu command để undo/replay'],
  explain: 'Command đóng gói request thành object, cho phép xếp hàng, undo và phát lại. Invoker không biết chi tiết receiver.'
},
{
  id: 'step-patterns-014',
  lesson: 'lesson-patterns-012',
  heading: 'Hàng đợi và ghi log: hai sức mạnh ít ai nhắc tới',
  type: 'predict',
  prompt: 'Command queue giúp điều gì khi service downstream chậm?',
  code: 'public class Main {\n  public static void main(String[] args) {\n    System.out.println("buffer and retry later");\n  }\n}',
  options: ['xóa request', 'buffer và retry sau', 'tăng CPU', 'bỏ transaction'],
  answer: 1,
  explain: 'Hàng đợi command cho phép buffer request và retry sau khi downstream phục hồi, tránh mất dữ liệu và giảm coupling thời gian.'
},
{
  id: 'step-patterns-015',
  lesson: 'lesson-patterns-013',
  heading: 'Vấn đề: rẽ nhánh khắp nơi vì file và thư mục khác nhau',
  type: 'predict',
  prompt: 'Composite: thư mục và file cùng interface. Gọi size() trên thư mục sẽ làm gì?',
  code: 'public class Main {\n  public static void main(String[] args) {\n    System.out.println("sum child sizes");\n  }\n}',
  options: ['chỉ trả size của thư mục', 'ném UnsupportedOperationException', 'tổng size của các con', 'null'],
  answer: 2,
  explain: 'Composite để client xử lý cây đồng nhất: thao tác trên composite sẽ ủy quyền xuống các component con và tổng hợp kết quả.'
},
{
  id: 'step-patterns-016',
  lesson: 'lesson-patterns-013',
  heading: 'Cấu trúc: hai loại nút, một interface',
  type: 'blank',
  prompt: 'Điền từ khóa cho interface chung của leaf và composite.',
  code: 'interface FileSystemComponent {\n    long size();\n}\n\nclass FileNode implements FileSystemComponent { }\nclass DirectoryNode implements ___ { }',
  blanks: [['FileSystemComponent']],
  explain: 'Leaf và composite đều implement cùng interface, nên client không cần phân biệt loại nút khi duyệt cây.'
},

{
  id: 'step-patterns-017',
  lesson: 'lesson-patterns-014',
  heading: 'Code sau khi áp dụng',
  type: 'blank',
  prompt: 'Điền tên pattern mà OrderFacade đóng vai trò.',
  code: 'class OrderFacade {\n  // day la ___ pattern\n  public OrderResult placeOrder(OrderRequest req) { return null; }\n}',
  blanks: [['Facade']],
  explain: 'Facade là mặt tiền gom chuỗi bước gọi nhiều subsystem thành một method duy nhất cho client.'
},
{
  id: 'step-patterns-018',
  lesson: 'lesson-patterns-014',
  heading: 'Facade khác Adapter ở đâu? (câu hay bị gài)',
  type: 'predict',
  prompt: 'Facade và Adapter cùng bọc object khác. Khác biệt chính là gì?',
  code: 'public class Main {\n  public static void main(String[] args) {\n    System.out.println("Facade: simplify interface; Adapter: convert interface");\n  }\n}',
  options: ['Facade đổi interface, Adapter giữ nguyên', 'Cả hai giống hệt nhau', 'Facade chỉ dùng cho DB, Adapter chỉ dùng cho HTTP', 'Facade đơn giản hoá interface, Adapter chuyển đổi interface không tương thích'],
  answer: 3,
  explain: 'Facade gom nhiều bước phức tạp thành API đơn giản hơn; Adapter làm cho hai interface không tương thích nói chuyện được.'
},
{
  id: 'step-patterns-019',
  lesson: 'lesson-patterns-015',
  heading: 'O — Open/Closed: thêm loại khách mới không sửa hàm tính tiền',
  type: 'order',
  prompt: 'Sắp xếp các bước áp dụng Open/Closed cho tính phí theo loại khách.',
  lines: ['Tạo interface FeePolicy', 'Cài đặt RegularFeePolicy và VipFeePolicy', 'Context nhận FeePolicy qua constructor', 'Thêm PremiumFeePolicy mà không sửa Context'],
  explain: 'Context phụ thuộc trừu tượng nên thêm chính sách mới chỉ thêm class mới, không sửa code đang chạy ổn.'
},
{
  id: 'step-patterns-020',
  lesson: 'lesson-patterns-015',
  heading: 'D — Dependency Inversion: nghiệp vụ phụ thuộc trừu tượng của chính nó',
  type: 'tapline',
  prompt: 'Chạm vào dòng vi phạm Dependency Inversion.',
  code: 'class OrderService {\n  private final MySqlOrderRepository repo = new MySqlOrderRepository();\n  public void save(Order o) { repo.save(o); }\n}',
  bad: [2],
  explain: 'Dòng 2 tự new repository cụ thể, nên service phụ thuộc chi tiết. Nên nhận interface qua constructor.'
},
{
  id: 'step-patterns-021',
  lesson: 'lesson-patterns-016',
  heading: 'Cấu trúc: Context ủy quyền, mỗi chính sách là một class',
  type: 'blank',
  prompt: 'Điền từ khóa để Context giữ strategy.',
  code: 'class FeeCalculator {\n  private final ___ policy;\n  FeeCalculator(FeePolicy policy) { this.policy = policy; }\n  long fee(long amount) { return policy.feeFor(amount); }\n}',
  blanks: [['FeePolicy']],
  explain: 'Context giữ một strategy cùng interface và ủy quyền lời gọi, nên hoán đổi được lúc chạy.'
},
{
  id: 'step-patterns-022',
  lesson: 'lesson-patterns-016',
  heading: 'Chọn strategy lúc chạy: registry, cấu hình và DI',
  type: 'predict',
  prompt: 'Khi nào Strategy là over-engineering?',
  code: 'public class Main {\n  public static void main(String[] args) {\n    System.out.println("Only one implementation and no variation");\n  }\n}',
  options: ['Khi chỉ có một implementation và không có biến thể', 'Khi có 3 kênh thanh toán khác nhau', 'Khi cần đổi theo request', 'Khi cần test cô lập'],
  answer: 0,
  explain: 'Nếu chỉ có một implementation và không có biến thể, Strategy chỉ thêm lớp rỗng; viết hàm thường là đủ.'
},
{
  id: 'step-patterns-023',
  lesson: 'lesson-patterns-017',
  heading: 'Bẫy 1: một listener lỗi làm hỏng cả chuỗi',
  type: 'order',
  prompt: 'Sắp xếp cách publish an toàn khi một listener lỗi.',
  lines: ['Duyệt danh sách listener', 'Gọi từng listener trong try-catch', 'Ghi log lỗi của listener', 'Tiếp tục listener tiếp theo'],
  explain: 'Cô lập lỗi từng listener để một listener hỏng không làm hỏng cả chuỗi publish.'
},
{
  id: 'step-patterns-024',
  lesson: 'lesson-patterns-017',
  heading: 'Bẫy 4: listener leak',
  type: 'tapline',
  prompt: 'Chạm vào dòng gây leak listener.',
  code: 'subject.addListener(new EmailListener());\n// ... không bao giờ remove\nsubject.publish(event);',
  bad: [1],
  explain: 'Dòng 1 đăng ký listener mới mà không gỡ, nên subject giữ tham chiếu và listener không được GC.'
},
{
  id: 'step-patterns-025',
  lesson: 'lesson-patterns-018',
  heading: 'Thứ tự bọc quan trọng — cùng input, khác output',
  type: 'predict',
  prompt: 'Phí nền 22.000, giảm 50% rồi áp trần 15.000. Kết quả là?',
  code: 'public class Main {\n  public static void main(String[] args) {\n    long base = 22000;\n    long afterDiscount = base / 2;\n    long result = Math.min(afterDiscount, 15000);\n    System.out.println(result);\n  }\n}',
  options: ['7.500', '15.000', '11.000', '22.000'],
  answer: 2,
  explain: 'Giảm 50% từ 22.000 còn 11.000, rồi trần 15.000 không cắt, nên kết quả 11.000.'
},
{
  id: 'step-patterns-026',
  lesson: 'lesson-patterns-018',
  heading: 'Bẫy production hay gặp',
  type: 'blank',
  prompt: 'Điền method phải chuyển tiếp trong decorator I/O.',
  code: 'class Wrapper extends InputStream {\n  private final InputStream in;\n  public void close() throws IOException {\n    ___.close();\n  }\n}',
  blanks: [['in']],
  explain: 'Decorator phải chuyển tiếp close() xuống lớp trong để giải phóng tài nguyên.'
},
{
  id: 'step-patterns-027',
  lesson: 'lesson-patterns-019',
  heading: 'Abstract step hay hook? Vì sao template method nên final?',
  type: 'predict',
  prompt: 'Vì sao template method run nên final?',
  code: 'public class Main {\n  public static void main(String[] args) {\n    System.out.println("Protect algorithm skeleton");\n  }\n}',
  options: ['Để tăng tốc JIT', 'Java bắt buộc mọi method gọi abstract đều final', 'Để lớp con không đổi thứ tự hay bỏ bước', 'Để cho phép override và gọi super'],
  answer: 2,
  explain: 'Final bảo vệ khung thuật toán: lớp con không thể đổi thứ tự hay bỏ bước validate/ghi log.'
},
{
  id: 'step-patterns-028',
  lesson: 'lesson-patterns-019',
  heading: 'Kế thừa sâu và fragile base class: khi nào Template Method phản tác dụng',
  type: 'order',
  prompt: 'Sắp xếp các bước Template Method.',
  lines: ['validate', 'process', 'log', 'return result'],
  explain: 'Khung cố định validate trước process rồi mới log, và trả kết quả process.'
}

);
