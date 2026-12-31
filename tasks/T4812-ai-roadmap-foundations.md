# T4812 — 2 bài học (ai) vào lessons-ai.js: nền tảng LLM + chọn prompt/RAG/fine-tune

Status: DONE
Agent: kilo
Owns: `js/data/lessons-ai.js`

Thuộc đợt **"Lộ trình AI cho dev đầy đủ"** (người dùng 2026-12-31). Thêm **2 bài học mới** (track `ai`, id/order nối tiếp bài cuối, hiện tới lesson-ai-026). **Đọc kỹ bài mẫu `lesson-collections-001`** (`node scripts/qtool.js show js/data/lessons-collections.js lesson-collections-001`) và **toàn bộ tiêu đề track ai + claude** (`lessons-ai.js`, `lessons-claude.js`) để không trùng: đã có gọi LLM API/retry/circuit breaker, PII masking, RAG từ gốc (chunk, cosine, top-k, BM25+RRF, MMR, pgvector/HNSW, recall@k), agent loop, tool design, memory, MCP, eval set, streaming SSE, TTFT, human-in-the-loop, structured output, prompt caching/Batch API, Claude Code.

**Bài 1 — LLM hoạt động thế nào ở mức dev cần biết:** token và tokenizer (vì sao tiếng Việt tốn token hơn tiếng Anh), context window, temperature/top-p, vì sao có hallucination, embedding là gì (vector, cosine) ở mức trực giác, chọn model theo chất lượng/chi phí/độ trễ (bảng trade-off nhỏ–vừa–lớn, không bịa giá: dùng số minh hoạ và ghi rõ là minh hoạ). Bài tập gợi ý: ước lượng chi phí và chọn model rẻ nhất đạt SLA độ trễ + chất lượng từ bảng cấu hình.
**Bài 2 — Prompt, RAG hay fine-tune: chọn thế nào:** cây quyết định (kiến thức thay đổi thường xuyên → RAG; định dạng/giọng văn ổn định → few-shot hoặc fine-tune; dữ liệu nhạy cảm), chi phí vận hành từng cách, LoRA/fine-tune ở mức khái niệm (dữ liệu, eval, khi nào không đáng), ví dụ ngân hàng/thương mại điện tử hư cấu. Bài tập gợi ý: hàm quyết định theo đặc điểm bài toán có test cho từng nhánh.

Mỗi bài theo AGENTS.md mục 12: goals, body ≥ 2500 ký tự (kết bằng "### Liên hệ phỏng vấn"), 1–2 bài tập **Java thuần** tự chấm mô phỏng cơ chế (chỉ JDK chuẩn, Java 17, không class public ngoài Main, model/LLM là fake deterministic), tests ≥ 3 case, reference pass 100%, starter biên dịch được và không pass hết; 2–4 câu check (đáp án rải đều vị trí); related là id câu hỏi có thật (`q-ai.js`, `q-claude.js`). Có `refs` (≤ 5, mục 13) tới tài liệu chính thức; **chỉ dùng link chắc chắn tồn tại**, kiểm bằng `node scripts/check-links.mjs js/data/lessons-ai.js` nếu được.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x và 4.x (ghi rõ phiên bản khi khác nhau), Hibernate 6/7, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/lessons-ai.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` `node scripts/test-lessons.js` (reference pass hết, starter biên dịch được và không pass hết). KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes

Đã thêm 2 bài học vào js/data/lessons-ai.js:
- lesson-ai-027 (order 27): Cơ bản về LLM cho lập trình viên: token, context window, nhiệt độ, vector và chọn model
- lesson-ai-028 (order 28): Quyết định giữa Prompt, RAG và Fine-tune: cây quyết định và chi phí vận hành

validate.js → OK, test-lessons.js → 864/864 OK, check-owned → OK.
Reviewed-by: opencode (T4812R)
