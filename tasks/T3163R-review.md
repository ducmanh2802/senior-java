# T3163R — Fact-check nội dung mới của T3163

Status: DONE
Agent: opencode
Owns: `js/data/q-ai.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3163 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- ai-010: Sửa typo "phỏng viên" → "phỏng vấn" trong heading "### Trả lời mẫu khi phỏng viên" (line 682). Đây là lỗi chính tả tiếng Việt, không phải lỗi kiến thức kỹ thuật.
- Các câu hỏi mới ai-007 đến ai-013: Nội dung kỹ thuật chính xác (prompt caching, model routing, semantic cache, HNSW parameters, ACL filtering, Bedrock vs OpenAI vs self-host tradeoffs, observability metrics, hybrid search/RRF, chunking tiếng Việt, fine-tuning vs RAG vs prompting decision framework). Không phát hiện lỗi API/flag bịa, mặc định sai, hay cơ chế nói ngược.
- `node scripts/validate.js` chạy OK cho topic ai (không lỗi schema trong q-ai.js; các lỗi hiện tại nằm ở lessons-*.js không thuộc sở hữu task này).
