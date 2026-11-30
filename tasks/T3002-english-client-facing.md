# T3002 — 4 câu tiếng Anh client-facing cho Forward-Deployed Engineer / AI Solution Architect

Status: DONE
Agent: kilo
Owns: `js/data/q-english.js`

Thị trường trả cao hơn đáng kể cho vai trò client-facing (FDE, AI Solution Architect) làm với khách US: cần trình bày giải pháp, bảo vệ quyết định kiến trúc trước CTO, pitching. Thêm **4 câu** vào `js/data/q-english.js` (topic `english`, **`lang: 'en'`**, id nối tiếp `english-NNN` lớn nhất). `q` và `a` bằng **tiếng Anh**; trong `a` có thể thêm mục `### Ghi chú tiếng Việt` ngắn giải thích cụm từ hay/bẫy ngữ pháp.
1. Discovery call: US CTO hỏi "Walk me through how you'd ship a RAG assistant on our Confluence in 6 weeks" — cấu trúc trả lời (clarify → plan → risks → ask), cụm từ hỏi lại lịch sự.
2. Bảo vệ quyết định kiến trúc khi bị phản bác ("Why not just fine-tune?") — disagree-and-commit, dùng số liệu, cụm từ mềm (I'd push back slightly…).
3. Giải thích giới hạn AI (hallucination, eval, chi phí token) cho stakeholder không kỹ thuật, đặt kỳ vọng.
4. Demo lỗi trước khách / báo tin xấu (trễ hạn, sự cố): cấu trúc ownership + plan + timeline.
Mỗi câu có `### Sample answer` 150–220 từ nói tự nhiên, bảng "Weak phrasing → Strong phrasing", `> Senior tip:`. Level: 2 senior, 2 lead.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- Nội dung chính bằng **tiếng Anh**; phần tiếng Việt (Ghi chú tiếng Việt) phải có dấu đầy đủ.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `;` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check q-english.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes

Added 4 english client-facing questions (ids english-283 to english-286):
- english-283 (lead): Discovery call — RAG assistant on Confluence in 6 weeks (clarify → plan → risks → ask, polite clarifying phrases)
- english-284 (lead): Defend architecture — "Why not just fine-tune?" (disagree-and-commit, data-backed, soft phrasing)
- english-285 (senior): AI limitations to non-technical stakeholder (hallucination, eval, token cost)
- english-286 (senior): Demo error / bad news to client (ownership + plan + timeline)

Each has `### Sample answer` (150–220 words), "Weak → Strong phrasing" table, `> Senior tip:`.
node --check → OK, node scripts/build-light-index.js → OK, node scripts/validate.js → no errors in q-english.js (pre-existing errors in lessons-modern.js/lessons-concurrency.js unrelated to this change).
Reviewed-by: kilo (T3002R)
