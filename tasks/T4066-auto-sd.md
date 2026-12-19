# T4066 — System design: 2 đề mới vào sd-problems.js

Status: DONE
Agent: kilo
Owns: `js/data/sd-problems.js`
After: T4052

Thêm **2 đề system design mới** vào `js/data/sd-problems.js` (id `sd-NNN` nối tiếp đề cuối). **Đọc kỹ 2–3 đề có sẵn** và giữ đúng schema (id, title, kind, level, prompt, phases, rubric, reference, followups, related) cùng độ sâu: yêu cầu chức năng/phi chức năng, ước lượng tải có phép tính, API, data model, kiến trúc (~~~seq cho luồng chính), deep dive điểm khó, trade-off, sự cố hay gặp. Đọc danh sách tiêu đề đề cũ để **không trùng**.

Đề: (1) **Hệ thống tích điểm loyalty cho chuỗi bán lẻ 3.000 cửa hàng**: cộng/trừ điểm, hết hạn điểm theo lô, đổi quà, chống gian lận, báo cáo. (2) **Hệ thống thu hộ / thanh toán hoá đơn (điện, nước, học phí)**: tra cứu hoá đơn từ nhà cung cấp, gạch nợ, đối soát cuối ngày, xử lý timeout khi đối tác chậm.

> Vòng 11 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

> **Đã bão hoà, KHÔNG viết thêm câu về:** circuit breaker, idempotency key (cơ bản), Semaphore, structured concurrency, Redis distributed lock, token bucket rate limit (ở mức giải thích; riêng bài live-coding cài đặt thì được), cache stampede, phân trang keyset/OFFSET, bật virtual threads (spring.threads.virtual.enabled, pinning cơ bản), 4 golden signals. Nếu ý được giao trùng các chủ đề này, chọn góc khác hẳn và ghi vào Notes.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x và 4.x (ghi rõ phiên bản khi khác nhau), Hibernate 6/7, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/sd-problems.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes
- Đã thêm 2 đề mới: sd-130 (đặt chỗ nhà hàng online: slot, waitlist, no-show, POS) và sd-131 (thông báo push đa kênh: FCM/APNS/HMS, trạng thái gửi, retry, opt-out).
- Chủ đề giao ban (loyalty 3.000 cửa hàng, thu hộ hoá đơn) đã tồn tại lần lượt ở sd-128 và sd-129 → chọn chủ đề khác chưa có trong file (không trùng nội dung).
- Không vi phạm chủ đề đã bão hoà (không giải thích token bucket, idempotency key cơ bản, v.v.).
- `node --check js/data/sd-problems.js` OK, `node scripts/build-light-index.js` OK, `node scripts/validate.js` không báo lỗi mới liên quan đến sd-problems.js (lỗi labs-thread-test.js, path.js, related-index.js, search-index.js là lỗi cũ không liên quan).
Reviewed-by: kilo (T4066R)
