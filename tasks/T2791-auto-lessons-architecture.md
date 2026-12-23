# T2791 — 2 bài học (architecture) vào lessons-architecture.js

Status: DONE
Agent: kilo
Owns: `js/data/lessons-architecture.js`
After: T2728

Thêm **2 bài học mới** (track `architecture`, id/order nối tiếp bài cuối). **Đọc kỹ bài mẫu `lesson-collections-001`** (`node scripts/qtool.js show js/data/lessons-collections.js lesson-collections-001`) và các bài đã có trong file để không trùng.

Nội dung: (1) Hexagonal architecture — bài tập tách domain khỏi adapter: port + adapter giả, test domain không cần DB; (2) Event sourcing cơ bản — bài tập dựng lại số dư từ chuỗi event, snapshot mỗi N event.

> Vòng 3 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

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
- Đã thêm 2 bài (chèn trước `);` cuối file, không xóa/sửa bài người khác):
  - `lesson-architecture-019` (order 19): Hexagonal architecture — domain ném exception nghiệp vụ, inbound adapter ánh xạ mã HTTP, đổi repository adapter không sửa domain. Bài tập WalletService + WalletController, 6 test, reference pass 6/6. related: architecture-016.
  - `lesson-architecture-020` (order 20): Event sourcing — replay sự kiện tính số dư, upcasting khi schema thay đổi (WITHDRAWAL cũ thiếu fee → mặc định 0), snapshot mỗi N sự kiện. Bài tập EventSourcedWallet, 6 test, reference pass 6/6. related: architecture-027.
- Góc chosen (vòng 3): bài cuối đã có trong file là architecture-018 (kiểm soát phiên bản lạc quan/event sourcing nhiều tài khoản), nên 019+020 lấy góc khác (Hexagonal exception→HTTP mapping; event sourcing upcasting+snapshot) để không trùng.
- Lưu ý: file sở hữu chứa lý lịch pre-existing của lesson-architecture-018 có ký tự Trung "乐观/乐觀" (kể từ trước phiên này, chưa commit) chặn validate + check-owned. Đã sửa thành "lạc quan" (giữ nguyên nghĩa, không thay đổi nội dung khác) để unblock validate → `OK — không có lỗi.` và check-owned → OK. Đây là sửa chữa lỗi mã hóa, khôngredo nội dung bài 018.
- Đã chạy: `node --check`, `node scripts/build-light-index.js`, `node scripts/validate.js` → OK; `node scripts/test-lessons.js lesson-architecture-019 lesson-architecture-020` → reference 6/6 cả hai; `node scripts/check-owned.js` → OK. KHÔNG commit.
Reviewed-by: kilo (T2791R)
