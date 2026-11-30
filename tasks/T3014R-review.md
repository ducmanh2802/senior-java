# T3014R — Fact-check nội dung mới của T3014

Status: DONE
Agent: opencode
Owns: `js/data/q-ai.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3014 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Đã sửa 3 lỗi kỹ thuật trong 3 câu hỏi mới (ai-168, ai-169, ai-170):

1. **ai-168** (multi-provider LLM routing): Sửa thuật ngữ "lỗi xác thực" → "lỗi được xác nhận" (4 chỗ) và "xác thực không sẵn sàng" → "thực sự không sẵn sàng". Trong tiếng Việt "xác thực" nghĩa là authentication/verify, nhưng ngữ cảnh cần nghĩa "confirmed/verified errors". Cả 4 lần xuất hiện trong câu trả lời, ví dụ phỏng vấn và Senior tip đều đã sửa.

2. **ai-170** (conversation history management): Sửa lỗi tính toán số liệu vô căn cứ. "Sau 20 lượt, lịch sử 72.000 token" → "6.000 token" (20 × 300 = 6.000, không phải 72.000). Tương ứng "giảm 98 phần trăm" → "giảm 80 phần trăm" (từ 6.000 xuống 1.200). Đã sửa cả ở Ví dụ đời thực và Trả lời mẫu khi phỏng vấn.

3. **ai-169** (GraphRAG): Không có lỗi kỹ thuật. Nội dung về kết hợp vector search + knowledge graph, Cypher/Neo4j/Apache AGE, hybrid retrieval, khi nào dùng GraphRAG vs vector thuần — đều đúng kỹ thuật.

validate.js không báo lỗi cho q-ai.js. build-light-index.js bị lỗi do file lessons-jpa.js (không thuộc task này) nên không thể rebuild index-light.js.
