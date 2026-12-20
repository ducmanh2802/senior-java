# T4123 — 4 câu hỏi Senior Java (english) vào q-english.js

Status: DONE
Agent: kilo
Owns: `js/data/q-english.js`
After: T4090

Thêm **4 câu hỏi phỏng vấn mới** (topic: english) vào `js/data/q-english.js`. Id nối tiếp id lớn nhất của topic (`node scripts/qtool.js list js/data/q-english.js`); đọc danh sách để **không trùng ý**.

Chủ đề: phỏng vấn tiếng Anh: walk me through a production incident you led, explain eventual consistency to a product manager, how do you estimate a feature with unclear requirements, describe a time you pushed back on a deadline — đáp án có bản trả lời mẫu tiếng Anh tự nhiên và từ vựng nên dùng.

> Vòng 12 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

> **Đã bão hoà, KHÔNG viết thêm câu về:** circuit breaker, idempotency key (cơ bản), Semaphore, structured concurrency, Redis distributed lock, token bucket rate limit (ở mức giải thích; riêng bài live-coding cài đặt thì được), cache stampede, phân trang keyset/OFFSET, bật virtual threads (spring.threads.virtual.enabled, pinning cơ bản), 4 golden signals. Nếu ý được giao trùng các chủ đề này, chọn góc khác hẳn và ghi vào Notes.

Mỗi câu theo AGENTS.md mục 4 và 6: `**Tóm tắt:**` → cơ chế bên trong từng bước và VÌ SAO → code Java ngắn (≤ 30 dòng) có comment hoặc ~~~seq cho luồng nhiều bên → bảng trade-off / khi nào dùng → pitfall production → `### Ví dụ đời thực` có số liệu → `### Trả lời mẫu khi phỏng vấn` (150–220 từ) → `> Senior tip:`; `follow` 2–3 câu. Level: chủ yếu senior, 1 câu lead. Câu hỏi topic english có `lang: 'en'`.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x và 4.x (ghi rõ phiên bản khi khác nhau), Hibernate 6/7, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/q-english.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes
- Thêm 4 câu topic english (lang: 'en') vào js/data/q-english.js, chèn trước dòng `);` cuối file:
  - english-347 (senior): connection pool exhaustion do truy vấn báo cáo chạy lâu trong giờ cao điểm; xử lý sự cố + tối ưu query, replica, tách pool, queryTimeout.
  - english-348 (senior): xóa bài vẫn còn hiển thị trên CDN edge / read replica (tính nhất quán cuối cùng); giải thích cho PM, giảm độ trễ bằng invalidation CDN, TTL ngắn, thông báo người dùng.
  - english-349 (senior): ước tính chatbot AI hỗ trợ khách hàng khi nguồn dữ liệu chưa rõ, độ chính xác không chắc; spike 1 tuần, ước tính ba điểm, contingency, fallback sang nhân viên.
  - english-350 (lead): cơ quan quản lý định hạn báo cáo tuân thủ cố định nhưng lược đồ chưa công bố; không đồng ý làm theo hạn chưa rõ, 3 lựa chọn (bản nháp, ReportEngine cấu hình theo lược đồ, nhập liệu thủ công), bảo vệ nhóm bằng internal deadline + đồng minh schrift.
- Đã sửa entry 346 bị mất kháng `lang: 'en'\n}` khi chèn (restore lại, thêm dấu phẩy vì không còn là entry cuối).
- Đã sửa backtick `SELECT *` trong `a` entry 347 thành {{code}}SELECT *{{code}}.
- Chạy: node --check (OK), node scripts/build-light-index.js (ghi file), node scripts/validate.js → OK — không có lỗi.
Reviewed-by: kilo (T4123R)
