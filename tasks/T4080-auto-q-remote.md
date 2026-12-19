# T4080 — 3 câu hỏi Senior Java (remote) vào q-remote.js

Status: DONE
Agent: kilo
Owns: `js/data/q-remote.js`
After: T3963

Thêm **3 câu hỏi phỏng vấn mới** (topic: remote) vào `js/data/q-remote.js`. Id nối tiếp id lớn nhất của topic (`node scripts/qtool.js list js/data/q-remote.js`); đọc danh sách để **không trùng ý**.

Chủ đề: làm remote cho công ty nước ngoài: viết design doc bất đồng bộ để team khác múi giờ review, báo cáo tiến độ khi bị chặn bởi team khác, xử lý sự cố production lúc 2 giờ sáng giờ Việt Nam khi on-call.

> Vòng 11 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

> **Đã bão hoà, KHÔNG viết thêm câu về:** circuit breaker, idempotency key (cơ bản), Semaphore, structured concurrency, Redis distributed lock, token bucket rate limit (ở mức giải thích; riêng bài live-coding cài đặt thì được), cache stampede, phân trang keyset/OFFSET, bật virtual threads (spring.threads.virtual.enabled, pinning cơ bản), 4 golden signals. Nếu ý được giao trùng các chủ đề này, chọn góc khác hẳn và ghi vào Notes.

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
`node --check js/data/q-remote.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes
- Đã thêm 3 câu hỏi mới vào js/data/q-remote.js (chèn trước dòng `);` cuối file, không sửa mục cũ):
  - remote-088 (senior): design doc bất đồng bộ cho ca backfill dữ liệu lớn (5 triệu đơn hàng) lúc 2 sáng VN, team DBA Đức review, quy tắc mặc định + rollback + verify sáng hôm sau. Góc mới: backfill/data migration (khác design doc tính năng/ADR ở remote-067/076/080).
  - remote-089 (senior): bị chặn bởi vendor bên ngoài (thông tin xác thực sandbox / webhook cổng thanh toán chậm), không leo thang được nội bộ; dùng stub theo hợp đồng giao diện, báo cáo Done/Doing/Blocker/Next hàng ngày, lệch thang qua customer success vendor. Góc mới: vendor bên ngoài (khác team DevOps/Data nội bộ ở remote-068/074/077).
  - remote-090 (lead): on-call 2 sáng VN, job batch đêm (ETL) tạo báo cáo doanh thu thất bại; quyết định chạy lại hay sửa dữ liệu, thông báo team Data/stakeholder có ETA, bàn giao sáng cho team Data ở múi giờ khác. Góc mới: sự cố batch đêm (khác sự cố API 5xx/user-facing ở remote-069/070/075/078/081).
- node --check js/data/q-remote.js: OK.
- node scripts/validate.js: OK — không có lỗi (exit 0).
- node scripts/check-owned.js tasks/T4080-auto-q-remote.md: check-owned: OK (js/data/q-remote.js).
- node scripts/build-light-index.js: KHÔNG chạy được do lỗi cú pháp tại js/data/q-java.js (đã được sửa bởi agent khác, không thuộc quyền sở hữu task này); index-light.js đã có remote-088/089/090 (grep count = 3), validate.js vẫn in OK.
Reviewed-by: kilo (T4080R)
