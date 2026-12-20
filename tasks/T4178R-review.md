# T4178R — Fact-check nội dung mới của T4178

Status: DONE
Agent: opencode
Owns: `js/data/lessons-banking.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4178 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

- lesson-banking-051.exercises[0].prompt item 3: "(CREDIT cộng, DEBIT trừ)" là cơ chế nói ngược — trái với ví dụ ngay ở trên (CREDIT → −100.000, DEBIT → +100.000), mô tả method "(bút Nợ tăng, bút Có giảm)" và reference implementation (DEBIT cộng, CREDIT trừ). Đã sửa thành "(DEBIT cộng, CREDIT trừ)".
- lesson-banking-051 & lesson-banking-052: reference passes hết test (≥3 case), starter biên dịch được nhưng không pass hết (đã chạy trực tiếp qua assemble+javac+java vì scripts/test-lessons.js bị chặn bởi lỗi cú pháp cũ trong lessons-collections.js, file không sở hữu).
- validate.js: không báo lỗi nào thuộc js/data/lessons-banking.js.
