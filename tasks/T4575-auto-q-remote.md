# T4575 — 3 câu hỏi Senior Java (remote) vào q-remote.js

Status: DONE
Agent: kilo
Owns: `js/data/q-remote.js`
After: T4170

Thêm **3 câu hỏi phỏng vấn mới** (topic: remote) vào `js/data/q-remote.js`. Id nối tiếp id lớn nhất của topic (`node scripts/qtool.js list js/data/q-remote.js`); đọc danh sách để **không trùng ý**.

Chủ đề: làm remote cho công ty nước ngoài: viết design doc bất đồng bộ để team khác múi giờ review, báo cáo tiến độ khi bị chặn bởi team khác, xử lý sự cố production lúc 2 giờ sáng giờ Việt Nam khi on-call.

> Vòng 13 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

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

Đã thêm 3 câu hỏi mới vào js/data/q-remote.js (không sửa file khác):
- remote-094 (senior): Design doc async review cho structured logging + correlation ID (observability, góc chưa có trong file)
- remote-095 (senior): Báo cáo tiến độ khi bị chặn bởi khách/stakeholder (không phải team nội bộ/vendor, góc chưa có)
- remote-096 (lead): On-call 2 giờ sáng, sự cố OOM/memory leak container restart vòng (không phải payment/data/deploy/vendor/batch, góc chưa có)

Tất cả 3 câu tuân thủ AGENTS.md mục 4–6: **Tóm tắt:** → cơ chế từng bước + VÌ SAO → code Java ≤30 dòng hoặc ~~~seq → bảng trade-off → pitfall production → Ví dụ đời thực có số liệu → Trả lời mẫu 150–220 từ → > Senior tip: → follow 2–3 câu. Không dùng backtick/${} trong template literal. Tiếng Việt có dấu đầy đủ.
Reviewed-by: kilo (T4575R)
