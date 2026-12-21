# T4216R — Fact-check nội dung mới của T4216

Status: DONE
Agent: opencode
Owns: `js/data/q-security.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4216 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

security-162: Lỗi kỹ thuật về xoay vòng mật khẩu DB không downtime. Đoạn gốc mô tả "đổi mật khẩu user hiện tại và giữ cả hai mật khẩu hoạt động" — không thể vì một DB user chỉ có một password tại một thời điểm. Sửa thành mô hình dual-credential: tạo user DB thứ hai (app_user_clone) với mật khẩu mới, giữ cả hai user hoạt động trong khoảng chuyển giao, sau đó xoá user cũ. Cập nhật steps 1–4, ví dụ đời thực (step 5), trả lời mẫu phỏng vấn, và Senior tip để đồng nhất với mô hình hai user (không phải một user hai password). Các câu hỏi khác (security-153..164, trừ security-162) đã review: không có lỗi kỹ thuật, markup, hoặc từ nước ngoài lẫn vào.

node scripts/validate.js → OK (cảnh báo chỉ là về path.js, assess.js, related-index.js, search-index.js — không liên quan q-security.js).
