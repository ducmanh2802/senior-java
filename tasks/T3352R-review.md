# T3352R — Fact-check nội dung mới của T3352

Status: DONE
Agent: opencode
Owns: `js/data/q-soft.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3352 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Đã sửa 8 lỗi từ ngữ nước ngoài lẫn vào nội dung tiếng Việt của 6 câu hỏi mới (behavioral-097 đến behavioral-102):

1. **behavioral-097**: "décision" → "quyết định", "manten" → "duy trì"
2. **behavioral-098**: "ungefähr" (Đức) → "xấp xỉ", "negózio" (Bồ Đào Nha) → "kinh doanh", "continually" (Anh) → "liên tục"
3. **behavioral-099**: "quelques" (Pháp) → "một vài", "augmente" (Pháp) → "tăng"
4. **behavioral-100**: "_answer" → "trả lời", "plus" → "kèm theo"
5. **behavioral-102**: "equipe" (Pháp) → "team", "tám mười" → "8/10"

Không phát hiện lỗi kỹ thuật (API, cơ chế, số liệu) hay lỗi markup trong 6 câu hỏi mới. `node scripts/validate.js` chạy OK.
