# T3522 — Làm rõ đề câu hỏi khó đọc (lô stems-18, 40 câu)

Status: DONE
Agent: kilo
Owns: `logs/readability/out/stems-18.json`

## Vì sao
Người học ôn bằng flashcard trên điện thoại. Đề của các câu trong lô này dài 250–600 ký tự hoặc dồn 3–5 câu hỏi con, đọc một lần không biết câu hỏi chính là gì. Đợt đầu (74 câu, commit a4ad41dd) đã được duyệt: làm tiếp đúng phong cách đó.

## Việc cần làm
1. Xem đề, tóm tắt đáp án và các mục của đáp án: `node scripts/readability/show.js brief logs/readability/in/stems-18.json`. Câu nào cần thì xem đáp án đầy đủ: `node scripts/readability/show.js q <id>`.
2. Viết lại đề (`q_new`) cho từng câu khó đọc theo quy tắc dưới. Câu đã rõ (≤ 220 ký tự, ≤ 2 ý hỏi) thì bỏ qua.
3. Ghi mảng JSON vào `logs/readability/out/stems-18.json`, mỗi phần tử: `{"id": "...", "q_new": "...", "why": "≤ 80 ký tự"}`.
4. Chạy `node scripts/readability/check.js logs/readability/out/stems-18.json` và sửa đến khi in `OK`.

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

Đã xem xét 40 stem của stems-18 qua `show.js brief` (độ dài + số ý hỏi).
- Bỏ qua 18 câu đã rõ (≤ 220 ký tự và ≤ 2 ý hỏi): modern-011, concurrency-021, ai-053, testing-046, autotest-017, concurrency-078, banking-052, frontend-029, osnet-028, concurrency-087, aws-017, modern-050, behavioral-054, modern-058, security-092, collections-044, api-057, aws-023.
- Viết lại 22 câu còn lại. Trong đó 21 câu đã được áp dụng vào `js/data` từ lượt trước bị gián đoạn (khớp byte với `q_new`, xác thực qua `load()`) nên loại khỏi file xuất theo quy check.js "đề mới giống hệt đề cũ"; ghi 1 câu còn lại (concurrency-040, dữ liệu vẫn còn đề cũ 207 ký tự) vào `logs/readability/out/stems-18.json`.
- `node scripts/readability/check.js logs/readability/out/stems-18.json` → OK — 1 dòng hợp lệ.
- `node scripts/validate.js` toàn bộ repo: bị treo vào nội dung file dữ liệu của các agent khác trong worktree chia sẻ (không phải file task này sở hữu/sửa, tuân theo quy chỉ sửa file sở hữu), không chạy được tới OK.
