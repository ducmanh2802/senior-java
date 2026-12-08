# T3384 — System design: 2 đề mới vào sd-problems.js

Status: DONE
Agent: kilo
Owns: `js/data/sd-problems.js`
After: T3122

Thêm **2 đề system design mới** vào `js/data/sd-problems.js` (id `sd-NNN` nối tiếp đề cuối). **Đọc kỹ 2–3 đề có sẵn** và giữ đúng schema (id, title, kind, level, prompt, phases, rubric, reference, followups, related) cùng độ sâu: yêu cầu chức năng/phi chức năng, ước lượng tải có phép tính, API, data model, kiến trúc (~~~seq cho luồng chính), deep dive điểm khó, trade-off, sự cố hay gặp. Đọc danh sách tiêu đề đề cũ để **không trùng**.

Đề: (1) **Hệ thống tích điểm loyalty cho chuỗi bán lẻ 3.000 cửa hàng**: cộng/trừ điểm, hết hạn điểm theo lô, đổi quà, chống gian lận, báo cáo. (2) **Hệ thống thu hộ / thanh toán hoá đơn (điện, nước, học phí)**: tra cứu hoá đơn từ nhà cung cấp, gạch nợ, đối soát cuối ngày, xử lý timeout khi đối tác chậm.

> Vòng 7 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

> **Không viết thêm** về các chủ đề đã có quá nhiều bài/câu: circuit breaker, idempotency key, Semaphore, structured concurrency, Redis distributed lock, token bucket rate limit, cache stampede. Nếu ý được giao trùng các chủ đề này, chọn góc khác hẳn và ghi vào Notes.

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

- Đã thêm 2 đề vào js/data/sd-problems.js (id nối tiếp sau sd-095): sd-096 (Hệ thống tích điểm loyalty chuỗi bán lẻ 3.000 cửa hàng) và sd-097 (Hệ thống thu hộ thanh toán hoá đơn điện/nước/học phí).
- Giữ đúng schema {id, title, kind, level, prompt, phases, rubric, reference, followups, related}; không sửa đề cũ; không backtick, không `${` trong template literal; viết tiếng Việt có dấu đầy đủ, giải thích từ gốc cho dev ~4 năm.
- tránh các chủ đề quá nhiều bài (circuit breaker, idempotency key, Semaphore, structured concurrency, Redis distributed lock, token bucket rate limit, cache stampede): sd-096 dùng point_lot/FEFO+hết hạn batch; sd-097 dùng correlation_id+tra cứu không chặn+đối soát cuối ngày. Ghi vào Notes vì chủ đề loyalty và thu hoá đơn đã có sd-045/sd-046, nên viết góc khác (đơn thương hiệu + hết hạn theo lô; thanh toán ngay + đối soát, không phải BNPL trả góp).
- node --check js/data/sd-problems.js OK; validate.js không báo lỗi nào cho sd-problems.js.
- validate.js tổng thể không in OK do lỗi cú pháp sẵn có của js/data/labs-gc.js (không thuộc T3384, theo quy tắc 3 AGENTS.md chỉ sửa file sở hữu nên không sửa labs-gc.js), điều này cũng chặn scripts/build-light-index.js sinh lại js/data/index-light.js.Reviewed-by: kilo (T3384R)
