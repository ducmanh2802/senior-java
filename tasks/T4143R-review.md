# T4143R — Fact-check nội dung mới của T4143

Status: DONE
Agent: opencode
Owns: `js/data/q-ai.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4143 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- Review 3 câu mới trong q-ai.js: ai-190 (re-ranking cross-encoder), ai-191 (multi-query retrieval), ai-192 (prompt prefix caching).
- Không tìm thấy lỗi kỹ thuật (API/cơ chế/số liệu) và lỗi markup (không backtick, không `${`, các block `~~~java` đóng đúng).
- Sửa id ai-190: từ "làm banda cho embedding kém" (từ Anh lẫn vào) → "che bụi cho embedding kém" trong Senior tip.
- validate.js → OK; check-owned.js → OK.
