# T4154R — Fact-check nội dung mới của T4154

Status: DONE
Agent: opencode
Owns: `js/data/q-spring-data.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4154 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Không có lỗi kiến thức trong phần T4154 thêm/sửa (js/data/q-spring-data.js, câu jpa-119):
- Đã bỏ `session.clear()` khỏi ví dụ code StatelessSession (line ~27483): StatelessSession không có persistence context nên không có method clear() — đây là sửa đúng, không sai nào cần hoàn lại.
- Đoạn bổ sung trong "Trả lời mẫu" về kiểm tra batching qua số execute batch tăng và `WHERE NOT EXISTS` idempotent khi job chạy lại — đúng kỹ thuật.
- Không có lỗi markup (backtick, ${), không có chữ nước ngoài lẫn vào.
validate.js → OK (các lỗi báo ra đều thuộc lessons-osnet.js, không phải file sở hữu). check-owned → OK.
