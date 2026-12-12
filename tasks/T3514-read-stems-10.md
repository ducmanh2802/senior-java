# T3514 — Làm rõ đề câu hỏi khó đọc (lô stems-10, 40 câu)

Status: DONE
Agent: kilo
Owns: `logs/readability/out/stems-10.json`

## Vì sao
Người học ôn bằng flashcard trên điện thoại. Đề của các câu trong lô này dài 250–600 ký tự hoặc dồn 3–5 câu hỏi con, đọc một lần không biết câu hỏi chính là gì. Đợt đầu (74 câu, commit a4ad41dd) đã được duyệt: làm tiếp đúng phong cách đó.

## Việc cần làm
1. Xem đề, tóm tắt đáp án và các mục của đáp án: `node scripts/readability/show.js brief logs/readability/in/stems-10.json`. Câu nào cần thì xem đáp án đầy đủ: `node scripts/readability/show.js q <id>`.
2. Viết lại đề (`q_new`) cho từng câu khó đọc theo quy tắc dưới. Câu đã rõ (≤ 220 ký tự, ≤ 2 ý hỏi) thì bỏ qua.
3. Ghi mảng JSON vào `logs/readability/out/stems-10.json`, mỗi phần tử: `{"id": "...", "q_new": "...", "why": "≤ 80 ký tự"}`.
4. Chạy `node scripts/readability/check.js logs/readability/out/stems-10.json` và sửa đến khi in `OK`.

## Quy tắc viết lại đề
1. Giữ nguyên câu hỏi: đáp án hiện có phải trả lời đủ đề mới. Giữ dữ kiện mà đáp án dựa vào (con số chính, tên sản phẩm/tính năng); bỏ chi tiết trang trí. Không thêm ý hỏi mà đáp án không có.
2. Tối đa 2 ý hỏi, nối tự nhiên ("…: nguyên nhân là gì và bạn xử lý thế nào?"). Thay kiểu liệt kê "(1)… (2)… (3)…" bằng một câu hỏi bao quát; ý con quan trọng thì nêu gọn trong một cặp ngoặc.
3. Mục tiêu ≤ 200 ký tự, tối đa 260.
4. Giọng phỏng vấn thật: "Bạn sẽ…", "Vì sao…", "So sánh … và …, khi nào chọn cái nào?", "Điều gì xảy ra khi…". Đề gốc là tình huống thì giữ tình huống.
5. Bỏ tiền tố "(Lead)", "Case thực tế:", "Câu hỏi:" (level hiển thị riêng).
6. Chỉ giải nghĩa từ viết tắt khi nó là trọng tâm và dev mid có thể chưa biết.
7. {{code}} chỉ cho tên class/method/config/lệnh. Một dòng. Không in đậm.

## Ví dụ đã duyệt
- Cũ (464 ký tự): "Service thanh toán Spring Boot chạy trên Kubernetes (6 replica, consume Kafka, kết nối PostgreSQL via HikariCP). Mỗi lần rolling update bạn vẫn thấy: (1) request đang xử lý bị đứt (connection reset), (2) Pod mới mất 90 giây mới Ready do Flyway migrate, (3) Kafka consumer group rebalance làm lag tăng vọt. Bạn thiết kế liveness/readiness/startup probe, preStop hook, PodDisruptionBudget, maxSurge/maxUnavailable như thế nào để rolling update thực sự zero-downtime?"
  Mới: "Mỗi lần rolling update service thanh toán (6 replica) lại đứt request, Pod mới mất 90 giây mới Ready vì Flyway, Kafka rebalance làm lag tăng vọt. Bạn cấu hình probe, preStop, PDB, maxSurge/maxUnavailable thế nào để thật sự zero-downtime?"
- Cũ (472 ký tự): "So sánh ba loại timeout trong PostgreSQL/Java: {{statement_timeout}} (hủy câu lệnh chạy quá lâu), {{lock_timeout}} (hủy khi chờ khóa quá lâu), {{idle_in_transaction_session_timeout}} (hủy session nhàn rỗi trong transaction). Cấu hình ở đâu (postgresql.conf, ALTER ROLE, SET LOCAL, HikariCP)? Khi nào dùng cái nào? …"
  Mới: "So sánh {{statement_timeout}}, {{lock_timeout}} và {{idle_in_transaction_session_timeout}} trong PostgreSQL: khi nào dùng cái nào, và bạn cấu hình chúng ở đâu (role, {{SET LOCAL}}, HikariCP, theo từng request)?"
- Cũ (499 ký tự): "Trong Spring, {{@Transactional}} mặc định chỉ rollback với unchecked exception, không rollback với checked. Vì sao, và ba lỗi production hay gặp: (1) … (2) … (3) … Cách dùng {{rollbackFor}}/{{noRollbackFor}}, wrap giữ cause, và chọn checked vs unchecked ở tầng service?"
  Mới: "Vì sao {{@Transactional}} mặc định chỉ rollback với unchecked exception, và bạn xử lý các bẫy hay gặp thế nào (nuốt exception, {{UnexpectedRollbackException}} khi lồng nhau, checked exception không rollback)?"

## Luật
- KHÔNG sửa file nào trong `js/` hay bất kỳ chỗ nào khác: chỉ ghi đầu ra của lô này (Owns). Integrator duyệt rồi mới áp dụng vào dữ liệu.
- Tiếng Việt CÓ DẤU đầy đủ; thuật ngữ kỹ thuật giữ tiếng Anh. Không backtick, không `${`, không { } bên trong {{…}}, không chữ Hán/Nhật/Nga/Ả Rập/Thái.
- Không chạy trình duyệt, không chạy lệnh git.
- Xong: đổi dòng `Status:` đầu file thành `Status: DONE`, ghi vào Notes số mục đã làm và số mục bỏ qua (kèm lý do ngắn).

## Notes
- Đã viết lại đề (q_new) cho 40 câu trong lô stems-10 (mọi câu đều dài >220 ký tự nên đều cần viết lại); mỗi q_new một dòng, dài nhất 204 ký tự (mục tiêu ≤ 200, tối đa 260), mọi `why` ≤ 59 ký tự.
- Rà lại toàn bộ file đầu ra có sẵn từ lần chạy trước: giữ các đề đã rõ, rút gọn/sửa đề còn dài, sửa lỗi câu hỏi ở sql-069 (đoạn "từ Java lại mất" bị lỗi) và jpa-047 ("xin id" → "hoạt động thế nào").
- `node scripts/readability/check.js logs/readability/out/stems-10.json` → `OK — 40 dòng hợp lệ`.
- `node scripts/validate.js` (toàn dự án) vẫn báo lỗi ở các file `js/` không thuộc lô này (vd q-java.js lỗi cú pháp/ký tự lạ, q-scenario.js, related id thiếu ở bugs/lessons/path, index-light.js cũ) — lỗi có sẵn của worktree dùng chung, không do thay đổi của task này (task chỉ ghi `logs/readability/out/stems-10.json`, không sửa `js/`). Integrator xử lý khi tích hợp.
