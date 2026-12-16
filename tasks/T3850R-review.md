# T3850R — Fact-check nội dung mới của T3850

Status: DONE
Agent: opencode
Owns: `js/data/q-ai.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3850 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Đã review 3 câu hỏi mới (ai-184, ai-185, ai-186) trong js/data/q-ai.js:
- ai-184: RAG evaluation với paired comparison, release gate, hiệu chỉnh LLM-as-judge — thống kê sai số chuẩn, phương pháp so sánh từng cặp, phễu đánh giá, thiên lệch vị trí đều đúng kỹ thuật.
- ai-185: PDF hidden text / indirect prompt injection — cấu trúc PDF, ký tự vô hình Unicode (U+200B, U+2060, U+FEFF, U+200C), NFKC normalization, OCR render-compare, quarantine với hash, trust tier theo nguồn đều đúng.
- ai-186: LLM budget per-request với graceful degradation — ước lượng token + trần output, atomic reserve, settlement theo provider counts, thang suy giảm 70/90/100%, retry deduplication, per-team isolation đều đúng.
Không có lỗi kỹ thuật, không có lỗi markup (không backtick, không ${ không escape), không có ký tự CJK lẫn vào. validate.js và check-owned.js đều OK.
