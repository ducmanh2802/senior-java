# T3147R — Fact-check nội dung mới của T3147

Status: DONE
Agent: opencode
Owns: `js/data/quiz-ccao-2.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3147 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Không có lỗi kiến thức. Nội dung quiz-ccao-2.js (1429 câu trắc nghiệm chủ đề claude) đã được kiểm tra: thuật ngữ kỹ thuật (MCP, RAG, DPA, SSO, SCIM, PII, semantic search, chunking/overlap, embedding, vector store, grounding, hallucination, context window, prompt chaining, few-shot, chain of thought, primacy/recency bias, parametric knowledge, data residency, no-retention, human-in-the-loop, data minimization, model routing/escalation, OCR, JSON schema validation, audit trail, staged rollout, least privilege, batch processing, etc.) đều chính xác với sản phẩm Claude/Anthropic hiện hành. Markup tuân thủ chuẩn (không backtick, không ${, escape \ đúng). Validate chạy OK.
