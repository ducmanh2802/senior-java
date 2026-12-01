# T3090 — System design: 2 đề mới vào sd-problems.js

Status: DONE
Agent: kilo
Owns: `js/data/sd-problems.js`
After: T3084

Thêm **2 đề system design mới** vào `js/data/sd-problems.js` (id `sd-NNN` nối tiếp đề cuối). **Đọc kỹ 2–3 đề có sẵn** và giữ đúng schema (id, title, kind, level, prompt, phases, rubric, reference, followups, related) cùng độ sâu: yêu cầu chức năng/phi chức năng, ước lượng tải có phép tính, API, data model, kiến trúc (~~~seq cho luồng chính), deep dive điểm khó, trade-off, sự cố hay gặp. Đọc danh sách tiêu đề đề cũ để **không trùng**.

Đề: (1) **Nền tảng form/khảo sát trực tuyến 1 triệu lượt trả lời mỗi ngày**: form động, chống spam, xuất báo cáo, webhook. (2) **Log tập trung cho 200 service**: thu thập, lưu nóng/lạnh, tìm kiếm, cảnh báo, chi phí lưu 30 ngày.

> Vòng 6 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/sd-problems.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes
- Đã thêm 2 đề mới (vòng 6, chọn góc CHƯA có trong file):
  - `sd-092` — Khảo sát thu thập tại hiện trường: **offline-first**, app Android điền không mạng nhiều ngày, sync theo lô idempotent (device_id+local_seq, batch_id), media resumable + khử trùng sha256, chống gian lận deferred, lệch giờ/format version. Góc khác hẳn các đề form online trước (sd-049/063/065/074).
  - `sd-093` — Log tập trung 200 service khi một service **"bão log"** (retry/crash-loop): token bucket theo service ở agent, ERROR/WARN đi luồng riêng không tính trần, load shedding có drop_counter, adaptive sampling INFO, cold 100%, alert trước shed. Góc "bảo vệ pipeline/công bằng" khác các đề log trước (sd-050/066/075).
- Mỗi đề: 5 phases, 10 rubric, reference 9208/7191 ký tự (có ~~~seq, ~~~sql, bảng, ví dụ số liệu, trả lời mẫu, Senior tip), 5 followups, related trỏ id câu hỏi có thật.
- `node --check js/data/sd-problems.js` → OK. `node scripts/build-light-index.js` → OK (index-light.js cập nhật).
- `node scripts/validate.js` hiện KHÔNG in OK vì 2 lỗi thuộc file KHÁC (không thuộc task này): `js/data/q-concurrency-jvm.js` (concurrency-109.refs[1] url; concurrency-110.a inline code lồng { }). Theo luật 3 AGENTS.md, không sửa file của task khác; đề xuất integrator/agent T3063 xử lý 2 lỗi này để validate OK.
- Không commit, không mở trình duyệt, không kill tiến trình.
Reviewed-by: kilo (T3090R)
