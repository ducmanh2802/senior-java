# T4017R — Fact-check nội dung mới của T4017

Status: DONE
Agent: opencode
Owns: `js/data/labs-sql-2.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4017 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- lab-sql-112: kiểm tra kiến thức (implicit cast ép cột index varchar sang numeric → index btree không dùng, hiện Seq Scan; khắc phục bằng truyền tham số đúng kiểu `setString`, functional index `(phone)::numeric`, hoặc đổi kiểu cột) — đúng, không sửa.
- lab-sql-113: Sửa SQLState deadlock từ '40001' (serialization_failure) thành '40P01' (deadlock_detected) ở symptom, cách sửa retry, rubric, senior tip và tag `sqlstate-40p01`. Sửa mã mẫu `transferBFixed`: giao dịch B (1002→1001) đang trừ/cộng ngược chiều (trừ 1001, cộng 1002) nên chuyển tiền sai hướng; đã đổi thành cộng cho 1001 (người nhận), trừ 1002 (người gửi) và giữ thứ tự khóa 1001→1002 (tăng dần) để tránh deadlock.