# T4252R — Fact-check nội dung mới của T4252

Status: DONE
Agent: opencode
Owns: `js/data/q-english.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4252 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Không có lỗi kiến thức trong nội dung mới của T4252 (10 mục "### Ví dụ đời thực" thêm vào english-011 → english-020 trong js/data/q-english.js). Kiểm tra theo id: HashMap collision (english-011), optimistic/pessimistic locking (english-012), idempotency-key (english-013), monolith vs microservices (english-014), troubleshooting deploy timeline (english-015), AI verification workflow (english-016), live-coding clarify/assumptions (english-017), interview questions (english-018), salary range (english-019), CAP/AP cache invalidation (english-020). Không có API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ, lỗi markup, hay chữ nước ngoài lẫn vào. Nội dung HEAD không bị sửa, không thêm/xoá mục. node --check OK, node scripts/validate.js → OK, node scripts/build-light-index.js --check OK, node scripts/check-owned.js → OK.
