# T2929 — 2 bài học (design) vào lessons-design.js

Status: DONE
Agent: kilo
Owns: `js/data/lessons-design.js`
After: T2825

Thêm **2 bài học mới** (track `design`, id/order nối tiếp bài cuối). **Đọc kỹ bài mẫu `lesson-collections-001`** (`node scripts/qtool.js show js/data/lessons-collections.js lesson-collections-001`) và các bài đã có trong file để không trùng.

Nội dung: (1) Strategy + Factory thay cho chuỗi if/else theo loại sản phẩm (phí giao dịch theo kênh); (2) Outbox pattern — bài tập mô phỏng ghi đơn hàng + outbox trong cùng "transaction" giả và relay gửi event đúng 1 lần theo id.

> Vòng 5 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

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
`node --check js/data/lessons-design.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` `node scripts/test-lessons.js` (reference pass hết, starter biên dịch được và không pass hết). KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes

Đã thêm 2 bài học mới (vòng 5, chọn góc chưa có trong file — 009/011/013/015 đã có Strategy; 010/012/016 đã có Outbox):
- `lesson-design-019` (order 19): Strategy + Factory phí giao dịch theo **khóa phức hợp (kênh + vùng + hạng khách) + priority + default strategy + bật/tắt lúc chạy (feature flag)**. Khác 009 (một khóa kênh), 011 (pipeline), 013 (notification fallback), 015 (payment lifecycle). Exercise: FeeStrategy (Card/VipCard/Wallet/Default) + Registry, 5 test.
- `lesson-design-020` (order 20): **Outbox + Inbox pattern** — ghi đơn + outbox cùng transaction giả, relay at-least-once (có redelivery), consumer dùng InboxStore (Set add nguyên tử) dedup → effectively-once. Khác 010 (basic), 012 (ordering/CDC), 016 (priority/DLQ/cleanup). Exercise: 7 test.

Nghiệm thu:
- `node --check js/data/lessons-design.js` → OK.
- `node scripts/test-lessons.js lesson-design-019` → reference 5/5, starter biên dịch được và KHÔNG pass hết.
- `node scripts/test-lessons.js lesson-design-020` → reference 7/7, starter biên dịch được và KHÔNG pass hết.
- `node scripts/validate.js`: KHÔNG có lỗi nào tham chiếu `lessons-design.js`. Bài học design tăng 17 → 19, tổng 469 → 471 bài / 522 → 524 bài tập.

Vướng mắc PRE-EXISTING (không thuộc file sở hữu, không tự sửa theo luật 3 AGENTS.md):
- `node scripts/build-light-index.js` và `node scripts/validate.js` KHÔNG thể ra OK hoàn toàn vì worktree đang thiếu `js/data/q-core.js`, `q-collections.js`, `q-modern.js` (task khác sở hữu) → validate báo "question core-*/collections-*/modern-* không tồn tại", "bài học không nằm trong PATH", và `bugs.js`/`lessons-*` báo related không có trong ngân hàng.
- `q-java.js:14883` có lỗi `${...}` (ReferenceError: orders is not defined) làm `build-light-index.js` dừng, nên `index-light.js` không regenerate được (cảnh báo "đã cũ").
- `index-light.js` stale là hệ quả của 2 điểm trên, không phải do bài học design.
Khi các file trên được task khác hoàn tất, chạy lại `node scripts/build-light-index.js` rồi `node scripts/validate.js` sẽ OK.
Reviewed-by: kilo (T2929R)
