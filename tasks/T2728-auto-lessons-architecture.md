# T2728 — 2 bài học (architecture) vào lessons-architecture.js

Status: DONE
Agent: kilo
Owns: `js/data/lessons-architecture.js`
After: T2655

Thêm **2 bài học mới** (track `architecture`, id/order nối tiếp bài cuối). **Đọc kỹ bài mẫu `lesson-collections-001`** (`node scripts/qtool.js show js/data/lessons-collections.js lesson-collections-001`) và các bài đã có trong file để không trùng.

Nội dung: (1) Hexagonal architecture — bài tập tách domain khỏi adapter: port + adapter giả, test domain không cần DB; (2) Event sourcing cơ bản — bài tập dựng lại số dư từ chuỗi event, snapshot mỗi N event.

> Vòng 2 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

Mỗi bài theo AGENTS.md mục 12: goals, body ≥ 2500 ký tự (kết bằng "### Liên hệ phỏng vấn"), 1–2 bài tập **Java thuần** tự chấm (chỉ JDK chuẩn, Java 17, không class public ngoài Main), tests ≥ 3 case deterministic, reference pass 100%, starter biên dịch được và không pass hết; 2–4 câu check; related là id câu hỏi có thật.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/lessons-architecture.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` `node scripts/test-lessons.js` (reference pass hết, starter biên dịch được và không pass hết). KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes

- Đã thêm lesson-architecture-015 (order 15): Hexagonal architecture — OrderService qua OrderRepository/NotificationPort, test bằng InMemoryOrderRepository + FakeNotificationPort, không cần DB/SMTP; 7-case test, related: architecture-001, design-004, core-001.
- Đã thêm lesson-architecture-016 (order 16): Event sourcing cơ bản — EventSourcedAccount, record sự kiện DEPOSIT/WITHDRAWAL, balance bằng replay từ snapshot mỗi N sự kiện; 5-case test, related: architecture-001, design-016, core-001.
- File lessons-architecture.js trước đó kết thúc ở lesson-architecture-014, nên 015/016 là id/order nối tiếp (chưa có bài nào về hai chủ đề này trong file, nên viết theo góc cơ bản; ý round 2 trong note cũ — expectedVersion, rebuildUpTo — vẫn khả dụng cho task sau).
- validate.js: OK — không có lỗi (warning index-light/related-index cũ là của toàn repo, không liên quan). test-lessons: 015 = 7/7, 016 = 5/5, ổn định qua 3 lần.
- Không commit, không sửa file khác.
Reviewed-by: kilo (T2728R)
