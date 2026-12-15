# T3736R — Fact-check nội dung mới của T3736

Status: CANCELLED
Agent: opencode
Owns: `js/data/q-security.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3736 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Không có lỗi kiến thức trong 3 câu mới của T3736 (security-138 rotate secret AWS Secrets Manager/Kubernetes, security-139 SMS pumping tầng gửi OTP, security-140 read-audit chống insider snooping). Cơ chế (nhãn AWSCURRENT/AWSPREVIOUS, refreshInterval ESO, env đóng băng, HikariCP giữ credential cũ, SQLState 28P01, 1 mật khẩu/role PG), markup (không backtick/`${` trong template literal, seq diagram hợp lệ) và số liệu đều đã kiểm lại: không sai. Không sửa thêm nội dung nào.
validate.js: không lỗi cho js/data/q-security.js. check-owned: OK.
Các lỗi còn lại của validate.js (q-devops.js, lessons-devops.js, path.js, projects.js, index-light.js cũ) nằm ở file KHÔM sở hữu của tôi (làm việc của agent khác trong worktree chung), đã tồn tại trước tại HEAD (verify-staged.sh HEAD = OK), không được phép sửa theo AGENTS.md mục 3.

Status: DONE

- 2026-12-15T06:34 pipeline-doctor: huỷ review treo (task gốc đã commit / Verify-failed / không còn), vì nó chặn commit của các task khác cùng file.
