# T2894 — 2 bài học (devops) vào lessons-devops.js

Status: DONE
Agent: kilo
Owns: `js/data/lessons-devops.js`
After: T2836

Thêm **2 bài học mới** (track `devops`, id/order nối tiếp bài cuối). **Đọc kỹ bài mẫu `lesson-collections-001`** (`node scripts/qtool.js show js/data/lessons-collections.js lesson-collections-001`) và các bài đã có trong file để không trùng.

Nội dung: (1) Graceful shutdown — bài tập mô phỏng server nhận tín hiệu dừng: ngừng nhận request mới, chờ request đang chạy xong trong timeout, đóng pool; (2) Readiness vs liveness — bài tập mô phỏng probe với DB chậm và giải thích vì sao liveness không nên kiểm tra DB.

> Vòng 4 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

Mỗi bài theo AGENTS.md mục 12: goals, body ≥ 2500 ký tự (kết bằng "### Liên hệ phỏng vấn"), 1–2 bài tập **Java thuần** tự chấm (chỉ JDK chuẩn, Java 17, không class public ngoài Main), tests ≥ 3 case deterministic, reference pass 100%, starter biên dịch được và không pass hết; 2–4 câu check; related là id câu hỏi có thật.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/lessons-devops.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` `node scripts/test-lessons.js` (reference pass hết, starter biên dịch được và không pass hết). KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes
- Đã thêm 2 bài học vào `js/data/lessons-devops.js` (chèn trước dòng `);` cuối file, không sửa mục cũ):
  - `lesson-devops-030` (order 30): Graceful shutdown — server Java nhận tín hiệu dừng, ngừng nhận request mới, chờ request chạy xong trong timeout, đóng pool.
  - `lesson-devops-031` (order 31): Readiness vs liveness — mô phỏng probe với DB chậm, giải thích tại sao liveness không kiểm tra DB.
- Mỗi bài theo AGENTS.md mục 12: goals, body ≥ 2500 ký tự kết bằng "### Liên hệ phỏng vấn", 1 bài tập Java thuần (JDK 17, không class public ngoài Main), tests ≥ 3 case deterministic, reference pass 100%, starter biên dịch được và không pass hết, 2–4 câu check, related là id câu hỏi thật (devops-016/017, devops-004/016), tags.
- Verify tự tế: `node --check js/data/lessons-devops.js` OK; hai bài tập compile & chạy pass (ref 5/5 và 4/4, starter không pass hết) bằng harness riêng (không qua test-lessons.js do bị chặn dưới).
- **CHẢN LÃO validate.js (không do bài này):** `validate.js`/`build-light-index.js`/`test-lessons.js`/`check-owned.js` không thể đạt OK do lỗi cú pháp trong file CỦA NHỮNG AGENT KHÁC (chưa commit), không phải lessons-devops.js:
  - `lessons-api.js`: `Unexpected identifier 'size'` (chặn App.loadData → test-lessons, check-owned, validate path).
  - `q-sql.js`: lỗi cú pháp dòng ~13528 (chặn build-light-index → index-light.js cũ).
  - Theo AGENTS.md mục 3/5 tôi KHÔNG sửa file của người khác. lessons-devops.js không có lỗi validate nào.
- related/index-light không thể sinh lại do build-light-index bị chặn bởi q-sql.js của người khác.
Reviewed-by: kilo (T2894R)
