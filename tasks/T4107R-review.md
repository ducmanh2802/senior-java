# T4107R — Fact-check nội dung mới của T4107

Status: DONE
Agent: opencode
Owns: `js/data/q-scenario.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4107 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Review toàn bộ nội dung mới của T4107 trong js/data/q-scenario.js (3 câu bổ sung vào phần "Trả lời mẫu khi phỏng vấn" của các câu hỏi retry thanh toán, review code SimpleDateFormat/HashMap cache, và hotfix code không test; xác nhận mới so với HEAD qua git diff/git show).

Không có lỗi cần sửa:
- Kỹ thuật: bổ sung theo dõi tỷ lệ retry + số giao dịch khử trùng theo idempotency key (review), cache chỉ dữ liệu ít thay đổi với TTL phù hợp, ghi tài liệu team sau hotfix — đều đúng kiến thức Java/Spring production, không có API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ.
- Markup: không backtick, `${`, HTML.
- Chữ nước ngoài: chỉ giữ thuật ngữ kỹ thuật (idempotency key, TTL) theo quy ước AGENTS.md.

node scripts/validate.js → OK.