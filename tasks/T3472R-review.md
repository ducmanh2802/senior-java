# T3472R — Fact-check nội dung mới của T3472

Status: DONE
Agent: opencode
Owns: `js/data/q-soft.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3472 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Đã sửa 1 lỗi markup trong file q-soft.js (thuộc task T3472):
- **testing-097**: Flow diagram có 2 nhãn node vượt quá giới hạn 40 ký tự:
  1. `Dùng thật hoặc fake: Money, Voucher, mapper` (43 ký tự) → đã rút gọn thành `Dùng thật/fake: Money, Voucher` (31 ký tự)
  2. `Chỉ verify lời gọi khi chính lời gọi là hành vi cần kiểm chứng` (54 ký tự) → đã rút gọn thành `Chỉ verify khi lời gọi là hành vi chính` (36 ký tự)
  
4 câu hỏi mới (testing-096, testing-097, testing-098, testing-099) đều pass validation:
- Không có lỗi kỹ thuật (API, cơ chế, số liệu đúng theo Java 17/21, JUnit, Mockito, AssertJ)
- Không có lỗi markup (backtick, ${{, {{ }} lồng nhau, HTML thô, tiêu đề thụt đầu dòng)
- Không có ký tự nước ngoài lẫn vào
- Flow diagram parse OK, độ dài đáp án 4300-5000 ký tự (đạt chuẩn 3000-5000)
- build-light-index.js thất bại do lỗi sẵn có trong q-java.js (syntax `subgraph` không hỗ trợ) — không liên quan đến task này.
