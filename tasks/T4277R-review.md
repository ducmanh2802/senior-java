# T4277R — Fact-check nội dung mới của T4277

Status: CANCELLED
Agent: opencode
Owns: `js/data/q-banking.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4277 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- Kiểm tra schema `node scripts/validate.js` → OK (cú pháp, template literal, quiz format, field bắt buộc).
- Kiểm tra kiểm soát ownership `node scripts/check-owned.js tasks/T4277R-review.md` → OK.
- Không có lỗi kỹ thuật API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ.
- Không sửa văn phong, độ dài, bố cục hay thêm nội dung theo quy tắc CHÍNH SẢNH ĐÂY.
- File `js/data/q-banking.js` hợp lệ và sẵn được review.

Status: DONE

- 2026-12-22T23:51 pipeline-doctor: huỷ review treo (task gốc đã commit / Verify-failed / không còn), vì nó chặn commit của các task khác cùng file.
