# T4187R — Fact-check nội dung mới của T4187

Status: DONE
Agent: opencode
Owns: `js/data/q-aws.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4187 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Reviewed T4187's new content in js/data/q-aws.js (aws-032 → aws-038): seq diagram actor reorder (thêm WAF trước ALB) + 7 câu mới trong phần "Trả lời mẫu khi phỏng vấn" của aws-032, aws-033, aws-034, aws-035, aws-036, aws-037, aws-038.
- Không lỗi kỹ thuật (API/flag chính xác, markup hợp lệ, không backtick, không ${, không ký tự Trung/Nhật/Hàn).
- q-aws.js: `node --check` OK, `node scripts/validate.js` báo 0 lỗi, `node scripts/check-owned.js tasks/T4187R-review.md` → OK.
- Đã chạy `node scripts/build-light-index.js` (index-light.js cũ do q-aws.js đã đổi) rồi validate lại.

**BLOCKER nằm ngoài quyền sở hữu task này:**
- `node scripts/validate.js` vẫn in LỖI vì `js/data/lessons-jvm.js` (thêm 3497 dòng của task khác, chưa commit): `{{`/`}}` không khớp, ký tự "이유는", flow sai cú pháp… Đây không phải file task T4187R sở hữu → quy tắc 3 AGENTS.md cấm sửa. Cần chủ sở hữu lessons-jvm.js sửa rồi validate lại để in "OK — không có lỗi."
- "BLOCKER" trước đây về lessons-collections.js dòng 8043 là SAI: file chỉ 7742 dòng, `node --check` qua, không có lỗi đó.
