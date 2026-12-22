# T4253R — Fact-check nội dung mới của T4253

Status: DONE
Agent: opencode
Owns: `js/data/q-autotest.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4253 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Lỗi đã sửa (id):
- autotest-007: Sửa sai kiến thức trong "Ví dụ đời thực" mới: "Nếu test A fail, B và C bị skip, CI báo xanh (skip không fail)" sai vì khi test A fail thì CI đỏ do chính A; skip của B/C không tự làm fail build. Đã sửa thành: "CI chỉ ghi nhận A fail (skip không tự fail build), nhưng B và C không chạy nên luồng thanh toán chưa được kiểm chứng thực tế."

Không còn lỗi kiến thức khác trong nội dung mới (autotest-007, autotest-008, autotest-010): markup hợp lệ, không backtick/`${` trong template literal, không chữ nước ngoài lẫn ngoài thuật ngữ kỹ thuật. Không chỉnh văn phong, độ dài hay bố cục theo yêu cầu task.
