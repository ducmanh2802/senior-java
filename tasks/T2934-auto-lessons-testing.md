# T2934 — 2 bài học (testing) vào lessons-testing.js

Status: DONE
Agent: kilo
Owns: `js/data/lessons-testing.js`
After: T2869

Thêm **2 bài học mới** (track `testing`, id/order nối tiếp bài cuối). **Đọc kỹ bài mẫu `lesson-collections-001`** (`node scripts/qtool.js show js/data/lessons-collections.js lesson-collections-001`) và các bài đã có trong file để không trùng.

Nội dung: (1) Test double: stub vs mock vs fake vs spy — bài tập tự viết fake repository và đếm lời gọi; (2) Test code phụ thuộc thời gian bằng Clock cố định — bài tập tính phí trễ hạn theo ngày với Clock.fixed.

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
`node --check js/data/lessons-testing.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` `node scripts/test-lessons.js` (reference pass hết, starter biên dịch được và không pass hết). KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes
- Đã thêm 2 bài (chỉ THÊM, không sửa mục cũ; file +776 dòng, 0 dòng xoá):
  - `lesson-testing-019` (order 19, senior, 30') — test double cho luồng có transaction: fake Unit of Work rollback bằng snapshot + strict mock đếm lời gọi; 1 bài tập 5 case (happy path, hết hàng, thanh toán bị từ chối, strict mock bắt lời gọi thừa, commit/rollback khi chưa begin).
  - `lesson-testing-020` (order 20, senior, 30') — Clock cố định cho TTL cache: fixed/offset/fake clock, sliding expiration, remainingTtl; 1 bài tập 7 case (trước hạn, đúng hạn, trượt hạn, key thiếu, remainingTtl, offset, size purge).
- Góc chọn khác vòng trước (013/014 đã có fake+spy transfer và late fee ceiling): 019 nhấn rollback/transaction + strict mock; 020 nhấn TTL/sliding expiration + wall clock vs monotonic.
- Kiểm tra: `node --check js/data/lessons-testing.js` OK; `node scripts/test-lessons.js lesson-testing-019` 5/5; `node scripts/test-lessons.js lesson-testing-020` 7/7; `node scripts/validate.js lessons-testing.js` không có lỗi cho file này.
- **Bị chặn ngoài phạm vi**: `node scripts/validate.js` (toàn bộ) và `build-light-index.js` đang fail vì `js/data/q-frontend.js` (file của task khác) có backtick trong template literal (dòng ~3364: `user.profile`) gây SyntaxError. Không sửa file không sở hữu theo luật 3 AGENTS.md; cần chủ file q-frontend sửa rồi chạy lại build-light-index + validate.
Reviewed-by: kilo (T2934R)
