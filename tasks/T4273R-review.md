# T4273R — Fact-check nội dung mới của T4273

Status: DONE
Agent: opencode
Owns: `js/data/q-ai.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4273 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Đã rà nội dung mới của T4273 (`git diff HEAD -- js/data/q-ai.js`): các đoạn mở rộng ở ai-081, ai-082, ai-090. Không tìm thấy lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, hay chữ Trung/Nhật/Hàn lẫn vào. Đã chạy `node --check`, `node scripts/build-light-index.js`, `node scripts/validate.js` → `OK — không có lỗi.` và `node scripts/check-owned.js tasks/T4273R-review.md` → `check-owned: OK`.

| id | lỗi | đã sửa |
|---|---|---|
| ai-081 | không lỗi | không |
| ai-082 | không lỗi | không |
| ai-083 | không lỗi (không đổi so với HEAD) | không |
| ai-084 | không lỗi (không đổi so với HEAD) | không |
| ai-085 | không lỗi (không đổi so với HEAD) | không |
| ai-086 | không lỗi (không đổi so với HEAD) | không |
| ai-087 | không lỗi (không đổi so với HEAD) | không |
| ai-088 | không lỗi (không đổi so với HEAD) | không |
| ai-089 | không lỗi (không đổi so với HEAD) | không |
| ai-090 | không lỗi | không |

ai-083..089 không có thay đổi so với HEAD nên không thuộc nội dung mới của T4273 và không sửa. Lưu ý: `git diff` còn chứa các sửa riêng của T4274 (ai-093..100), thuộc task T4274R, không sửa trong phạm vi T4273R.
