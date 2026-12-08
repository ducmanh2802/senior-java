# T3395R — Fact-check nội dung mới của T3395

Status: DONE
Agent: opencode
Owns: `js/data/quiz-ops.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3395 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Không có lỗi kiến thức trong 10 câu hỏi mới (qz-ai-071 đến qz-ai-080). Tất cả đều đúng kỹ thuật theo chuẩn LLM/RAG/Vector search production.
- qz-ai-071: top-k + reranker pattern đúng
- qz-ai-072: hallucination nguyên nhân & cách giảm đúng
- qz-ai-073: context window, chi phí token, newline counting đúng
- qz-ai-074: indirect prompt injection & defense đúng
- qz-ai-075: tool calling validation flow đúng
- qz-ai-076: LLM eval (golden set + metrics + LLM-as-judge calibration) đúng
- qz-ai-077: HNSW efSearch vs efConstruction trade-off đúng
- qz-ai-078: lost in the middle phenomenon & mitigations đúng
- qz-ai-079: temperature per task type (low for classification, high for creative) đúng
- qz-ai-080: prompt caching (prefix cache) mechanism & limitations đúng

Validate chỉ báo lỗi ở file q-java.js (câu hỏi có sẵn từ trước, không thuộc task này).
