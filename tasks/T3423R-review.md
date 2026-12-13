# T3423R — Fact-check nội dung mới của T3423

Status: DONE
Agent: opencode
Owns: `js/data/q-kotlin.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3423 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Review 3 câu mới kotlin-063/064/065 (diff so với HEAD). Lỗi đã sửa theo id:

- **kotlin-063**: (1) Bảng trade-off có chữ nước ngoài vô nghĩa "lolaire" → "Null lọt qua mà compiler không bắt". (2) Adapter `toKotlinParser`: bỏ phép kiểm tra `s == null` chết (tham số của function type Kotlin `(String) -> Int?` đã non-null, compiler cảnh báo điều kiện luôn false) và ghi rõ kết quả `Integer!` gán vào `Int?`. (3) Ví dụ thanh toán dùng nhãn `return@toKotlinConsumer` không tồn tại → viết lại thành kiểm tra `err != null` trước khi alert.
- **kotlin-064** (lỗi nặng nhất): (1) Khẳng định ScopedValue là "cầu nối chung (JDK 21+)" dùng được cho cả coroutine là sai: ScopedValue ở JDK 21–24 là preview (cần `--enable-preview`, API preview đầu dùng `runWhere`/`callWhere`), chỉ final ở JDK 25 (JEP 506, `run`/`call`); binding gắn theo thread nên coroutine suspend/resume sang thread khác là mất giá trị. (2) Extension `withScopedValue` gọi hàm `suspend` bên trong `Runnable` của `ScopedValue.where(...).run {}` không biên dịch được → thay bằng element `RequestContext` trong CoroutineContext + `callJavaBlocking` chỉ cài ScopedValue quanh lời gọi blocking không suspend trên Dispatchers.IO (đồng thời sửa `.call(Callable {...})` thành `.call(ScopedValue.CallableOp {...})` đúng signature). (3) Hàng SecurityContext trong bảng: ReactorContext chỉ dành cho reactive stack, phía coroutine servlet phải dùng CoroutineContext element/Micrometer Context Propagation. (4) StructuredTaskScope: ghi rõ `ShutdownOnFailure`/`ShutdownOnSuccess` là API JDK 21, từ JDK 22+ đổi sang `open()`/`Joiner`. (5) Cập nhật migration path, ví dụ e-commerce, trả lời mẫu và Senior tip theo cơ chế đúng trên; ví dụ ghi rõ JDK 21 dùng ScopedValue preview.
- **kotlin-065**: (1) Interface dirty-tracking-enhancement tên đúng là `SelfDirtinessTracker`, không phải `SelfTracker` (sửa cả follow). (2) Gộp nhầm enhancement với proxy: enhancement lo inline dirty tracking + lazy **attribute** loading (chặn getter/field), còn lazy loading của entity là proxy **subclass** ByteBuddy lúc runtime; proxy implement interface chỉ xảy ra khi entity final + `@Proxy` — đã viết lại tóm tắt, mục "enhancement là gì", bảng so sánh, pitfall, ví dụ và trả lời mẫu. (3) Khẳng định `val` final khiến dirty checking "không thể ghi"/ném IllegalStateException là sai: Hibernate hydration ghi được final field bằng reflection (field access hiện tại), vấn đề thật là `val` không có setter nên không có điểm chặn ghi cho dirty-tracking và vi phạm yêu cầu attribute không final của JPA spec. (4) Khẳng định `copy()` khiến "version không tăng / bypass optimistic locking / merge hành xử sai" là sai: instance copy nằm ngoài persistence context nên không tự flush, nhưng khi merge vào managed instance thì snapshot vẫn phát hiện thay đổi và `@Version` vẫn tăng — đã sửa bảng, pitfall, ví dụ đời thực (gốc lost-update đổi thành thay đổi trên copy không được merge) và trả lời mẫu. (5) Snippet entity: `lateinit var code` làm equals/hashCode/toString ném UninitializedPropertyAccessException khi transient → đổi sang `String?` với equals/hashCode null-safe. (6) Thêm ghi chú hai flag `enableDirtyTracking`/`enableLazyInitialization` bị deprecated ở 6.x gần đây nhưng vẫn được chấp nhận ở 6.4/6.5.

Kiểm tra: `node --check js/data/q-kotlin.js` OK; `node scripts/validate.js` không còn báo lỗi nào thuộc kotlin-063/064/065. Validate hiện vẫn báo lỗi ở file **không thuộc task này** do các agent khác đang sửa chung worktree (`labs-gc.js`: lab-gc-024/025 sai dạng id; `index-light.js` cũ so với dữ liệu) — integrator xử lý/fix các file đó và chạy lại build-light-index khi tích hợp.
