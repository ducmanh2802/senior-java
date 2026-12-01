# T3085R — Fact-check nội dung mới của T3085

Status: DONE
Agent: opencode
Owns: `js/data/quiz-ops.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3085 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Đã review 10 câu hỏi mới (qz-ai-061 đến qz-ai-070) về chủ đề AI/RAG/LLM. Tất cả đều đúng kỹ thuật:
- qz-ai-061: Kích thước chunk RAG (300-800 token, overlap 50-150)
- qz-ai-062: Chọn k cho retrieve (k=5-10, rerank lấy 3-5)
- qz-ai-063: Embedding model/query prefix phải khớp, đổi model phải re-embed toàn bộ
- qz-ai-064: Giảm hallucination: trích dẫn nguồn, ngưỡng retrieval score, temperature thấp, prompt "không biết"
- qz-ai-065: Temperature cao cho sáng tạo/quảng cáo; thấp cho trích xuất/RAG/audit
- qz-ai-066: Chi phí LLM tính theo input+output token; ước lượng ký tự/4 cho tiếng Việt
- qz-ai-067: Prompt injection phòng thủ: tách delimiter, validate output, least-privilege tool calling
- qz-ai-068: Tool error: gửi error message cho model trong tool message, model tự quyết định retry/hỏi user
- qz-ai-069: LLM-as-judge: nhanh/rẻ nhưng có thiên vị, cần calibrate trên golden set, kết hợp metric định lượng
- qz-ai-070: Dưới 100k vector dùng flat/brute-force (chính xác 100%, đơn giản)

Không có lỗi kỹ thuật, markup, hay ngôn ngữ nước ngoài. validate.js OK cho các câu hỏi này.
