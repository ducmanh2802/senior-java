# T3463 — 3 câu hỏi Senior Java (scenario) vào q-scenario.js

Status: DONE
Agent: kilo
Owns: `js/data/q-scenario.js`
After: T3396

Thêm **3 câu hỏi phỏng vấn mới** (topic: scenario) vào `js/data/q-scenario.js`. Id nối tiếp id lớn nhất của topic (`node scripts/qtool.js list js/data/q-scenario.js`); đọc danh sách để **không trùng ý**.

Chủ đề: tình huống: bảng production bị xoá nhầm lúc 15:00 — các bước khôi phục (PITR) và giao tiếp; sau deploy CPU tăng từ 30% lên 90% — điều tra bằng JFR/async-profiler; đối tác báo nhận webhook trùng 3 lần — tìm nguyên nhân và sửa.

> Vòng 8 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

> **Không viết thêm** về các chủ đề đã có quá nhiều bài/câu: circuit breaker, idempotency key, Semaphore, structured concurrency, Redis distributed lock, token bucket rate limit, cache stampede. Nếu ý được giao trùng các chủ đề này, chọn góc khác hẳn và ghi vào Notes.

Mỗi câu theo AGENTS.md mục 4 và 6: `**Tóm tắt:**` → cơ chế bên trong từng bước và VÌ SAO → code Java ngắn (≤ 30 dòng) có comment hoặc ~~~seq cho luồng nhiều bên → bảng trade-off / khi nào dùng → pitfall production → `### Ví dụ đời thực` có số liệu → `### Trả lời mẫu khi phỏng vấn` (150–220 từ) → `> Senior tip:`; `follow` 2–3 câu. Level: chủ yếu senior, 1 câu lead.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x và 4.x (ghi rõ phiên bản khi khác nhau), Hibernate 6/7, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/q-scenario.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes

- Đã thêm 3 câu (chỉ thêm vào `js/data/q-scenario.js`, 225 dòng chèn, 0 dòng xoá; id lớn nhất trước đó là scenario-209):
  - `scenario-210` (senior): DROP bảng lúc 15:00 nhưng đội trực đã tạo lại bảng trống và ghi 1.847 đơn mới — hợp nhất bản PITR tới 14:59:59 với dữ liệu ghi sau DROP bằng khóa nghiệp vụ `order_ref`, bảng ánh xạ id cũ→mới để nối lại bảng thanh toán, đặt lại sequence. Góc khác scenario-185/197/207 (các bài đó dừng ở khôi phục/mở ghi, chưa xử lý hai lịch sử dữ liệu cùng tồn tại).
  - `scenario-211` (senior): CPU 30%→90% do mỗi request tạo `HttpClient` mới nên bắt tay TLS đầy đủ mỗi lần (cột `sun.security.ssl` trong JFR/async-profiler, số kết nối outbound/phút làm bằng chứng). Góc khác scenario-186/192/195/198/205 (lần lượt: task nền quét bảng, lock contention, allocation/GC, warm-up, regex backtracking).
  - `scenario-212` (lead): webhook trùng 3 lần trong cùng 1 giây (~120ms) trong khi publisher chỉ gửi 1 lần với backoff 5 giây — gateway tự retry POST (retry_on reset, 2 lần phụ) theo mẫu route GET dùng chung. Góc khác scenario-187/193/196/199/206/209 (retry/timeout chung, outbox nhiều instance, event_id phía đối tác, race dedup inbound, Kafka rebalance).
- Kiểm chứng: `node --check js/data/q-scenario.js` đạt; `node scripts/qtool.js list` thấy đủ scenario-210/211/212 (follow=3 mỗi câu).
- Lưu ý cho integrator: trong worktree dùng chung, `node scripts/build-light-index.js` và `node scripts/validate.js` hiện lỗi do `js/data/q-spring-data.js` của agent khác (lỗi cú pháp `Unexpected identifier 'run'` ở dòng 24708, ngoài quyền sở hữu của T3463) cùng nhiều lỗi có sẵn ở file khác. Đã kiểm chứng cách ly: chép HEAD ra thư mục tạm + chỉ chồng `q-scenario.js` của task này, chạy `node scripts/build-light-index.js` rồi `node scripts/validate.js` → `OK — không có lỗi.` (scenario: 212 câu). Cần chạy lại `build-light-index.js` ở worktree chính sau khi file q-spring-data.js được sửa xong để cập nhật `index-light.js`.
Reviewed-by: kilo (T3463R)
