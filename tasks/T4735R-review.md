# T4735R — Fact-check nội dung mới của T4735

Status: DONE
Agent: opencode
Owns: `js/data/labs-incident.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4735 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

lab-incident-088: sửa sai cơ chế hard eviction của kubelet (3 chỗ): hard eviction dùng grace period 0 giây, kill pod ngay lập tức (SIGKILL → Exit Code 137), không phải "chờ tối thiểu 2 giây rồi SIGKILL". Sửa ở phần tóm tắt, mục Nguyên nhân gốc #3 và rubric #1.
lab-incident-089: không có lỗi kiến thức (SQLSTATE 2200H đúng với PostgreSQL 10+, mọi số liệu trong artifact đã đối chiếu khớp).
Không chỉnh văn phong, độ dài, bố cục; không thêm/xoá mục; không sửa nội dung đã có ở HEAD.