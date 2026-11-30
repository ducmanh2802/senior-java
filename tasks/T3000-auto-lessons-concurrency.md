# T3000 — 2 bài học (concurrency) vào lessons-concurrency.js

Status: DONE
Agent: kilo
Owns: `js/data/lessons-concurrency.js`
After: T2939

Thêm **2 bài học mới** (track `concurrency`, id/order nối tiếp bài cuối). **Đọc kỹ bài mẫu `lesson-collections-001`** (`node scripts/qtool.js show js/data/lessons-collections.js lesson-collections-001`) và các bài đã có trong file để không trùng.

Nội dung: (1) Semaphore và rate limit đồng thời gọi đối tác (tối đa 20 request song song) — bài tập tự chấm với CountDownLatch; (2) Structured concurrency về mặt khái niệm và cách làm tương đương trên Java 17 bằng ExecutorService + Future có timeout, huỷ các tác vụ còn lại khi một tác vụ lỗi.

> Vòng 6 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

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
`node --check js/data/lessons-concurrency.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` `node scripts/test-lessons.js` (reference pass hết, starter biên dịch được và không pass hết). KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes

Đã thêm 2 bài (order nối tiếp bài cuối là 40):
- `lesson-concurrency-041` (order 41) — Semaphore công bằng (fair) vs không công bằng (barging/starvation); giới hạn 20 request song song gọi đối tác; chứng minh trần 20 tất định bằng CountDownLatch giữ task; chứng minh KHÔNG rò permit bằng 2 đợt liên tiếp; bẫy over-release. Bài tập `PartnerGate` (6 case, reference 6/6).
- `lesson-concurrency-042` (order 42) — Structured concurrency trên Java 17 (ExecutorService + Future + get(timeout) + cancel(true)); truyền ngữ cảnh ThreadLocal (traceId/MDC) cho task con: chụp lúc submit, phục hồi trong con, dọn trong finally; bẫy InheritableThreadLocal qua pool. Bài tập `ContextPool` (6 case, reference 6/6).

Góc đã chọn khác các vòng trước (vòng 6): fair/barging + 2-đợt-chống-rò (khác 018/022/030/032/035 chỉ đo max 1 đợt); context propagation (chưa có bài nào trong track dạy cách bọc executor truyền ThreadLocal).

Kiểm tra:
- `node --check js/data/lessons-concurrency.js` → OK.
- `node scripts/test-lessons.js lesson-concurrency-041` và `...-042` → reference 6/6 pass, starter biên dịch được và KHÔNG pass hết.
- `node scripts/validate.js`: KHÔNG có lỗi nào cho `lessons-concurrency.js` (concurrency 40 bài, gồm 041/042). Validate tổng thể vẫn in LỖI nhưng TẤT CẢ nằm ở `lessons-modern.js` (lesson-modern-018/019/020/021/023) — file của task khác (T2982), KHÔNG thuộc quyền sở hữu của T3000 nên không sửa (AGENTS.md luật 3). Khi T2982 hoàn tất, validate sẽ OK.
- `node scripts/build-light-index.js` đã chạy (sau khi q-devops.js của T3004 được agent khác sửa xong).

Không commit (theo luật 4).
Reviewed-by: kilo (T3000R)
