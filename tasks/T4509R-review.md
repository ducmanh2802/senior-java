# T4509R — Fact-check nội dung mới của T4509

Status: DONE
Agent: opencode
Owns: `js/data/q-english.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4509 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- `english-090`: đáp án bị cắt ở câu mở đầu (`Sure.` thay vì `Sure, let me follow one transfer end to end.`) — đã khôi phục câu mở đầu đầy đủ.
- `english-081`–`english-089`: rà soát nội dung mới, không phát hiện lỗi API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ, lỗi markup hay ký tự Trung/Nhật/Hàn lẫn vào.
- Nội dung mới dùng thống nhất heading `### Trả lời mẫu khi phỏng vấn` và `### Ví dụ đời thực`; không thêm/xoá mục, không sửa nội dung ở HEAD.
- Kiểm tra: `node --check js/data/q-english.js` OK; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4509R-review.md` → `check-owned: OK`.
