# T3126R — Fact-check nội dung mới của T3126

Status: DONE
Agent: opencode
Owns: `js/data/q-ai.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3126 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Đã sửa 3 lỗi kỹ thuật/markup trong 3 câu hỏi mới (ai-171, ai-172, ai-173):

1. **ai-171 (RAG evaluation)**: Sửa sequence diagram - thay tên actor tiếng Việt ("Hệ thống", "Chủ sở hữu") bằng tên tiếng Anh ngắn ("System", "Owner") theo spec; sửa mũi tên self-processing `Dashboard --> Dashboard` thành `Dashboard -> Dashboard`.

2. **ai-172 (Prompt injection qua RAG)**: Xoá "tiếng Việt không dấu" khỏi danh sách mẫu injection (không phải vector tấn công chuẩn; injection pattern là semantic như "ignore previous instructions", encoding attacks, homoglyphs). Cập nhật cả phần ingest và phần trả lời phỏng vấn.

3. **ai-173 (LLM cost control)**: Sửa sequence diagram - sửa 2 mũi tên self-processing `Gateway --> Gateway` và `Dashboard --> Dashboard` thành `->` (theo spec: self-processing dùng `->`, không dùng `-->`).

Chạy `node scripts/build-light-index.js` để cập nhật index-light.js. Validation OK.
