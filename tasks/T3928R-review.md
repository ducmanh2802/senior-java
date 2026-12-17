# T3928R — Fact-check nội dung mới của T3928

Status: DONE
Agent: opencode
Owns: `js/data/quiz-ops.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3928 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Reviewed qz-ai-101 → qz-ai-110 (10 câu trắc nghiệm topic ai, append ở cuối js/data/quiz-ops.js). Không tìm thấy lỗi kỹ thuật (cơ chế top-p, vai trò chat, RAG vs fine-tune, cosine/dot/Euclidean, JSON mode constrained decoding, LLM-as-judge rubric, HNSW post-filtering, mask PII trước khi embed, tool_choice required/auto/none, TTFT/TPOT streaming đều đúng), không lỗi markup, không chừa chữ nước ngoài ngoài thuật ngữ kỹ thuật cần giữ tiếng Anh. `node scripts/validate.js` → OK. Notes: không có lỗi.
