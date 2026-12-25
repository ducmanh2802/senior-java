# T4601R — Fact-check nội dung mới của T4601

Status: DONE
Agent: opencode
Owns: `js/data/q-remote.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4601 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Review T4601 additions remote-097..remote-102 trong js/data/q-remote.js (design doc/RFC async review, blocker theo team khác, on-call 2h sáng P1). Nội dung là kỹ năng mềm / quy trình remote, không có lập luận kỹ thuật sai (API/flag bịa, mặc định sai, cơ chế ngược, số liệu vô căn cứ), không lỗi markup (bảng, ###, > Senior tip, **Tóm tắt:** đều đúng), không chữ nước ngoài lẫn ngoài thuật ngữ kỹ thuật giữ nguyên tiếng Anh theo AGENTS.md. node scripts/validate.js → OK; node scripts/check-owned.js → OK. Không cần sửa.
