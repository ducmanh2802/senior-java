# T3109 — 2 bài học (testing) vào lessons-testing.js

Status: DONE
Agent: kilo
Owns: `js/data/lessons-testing.js`
After: T3047

Thêm **2 bài học mới** (track `testing`, id/order nối tiếp bài cuối). **Đọc kỹ bài mẫu `lesson-collections-001`** (`node scripts/qtool.js show js/data/lessons-collections.js lesson-collections-001`) và các bài đã có trong file để không trùng.

Nội dung: (1) Test double: stub vs mock vs fake vs spy — bài tập tự viết fake repository và đếm lời gọi; (2) Test code phụ thuộc thời gian bằng Clock cố định — bài tập tính phí trễ hạn theo ngày với Clock.fixed.

> Vòng 7 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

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
`node --check js/data/lessons-testing.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` `node scripts/test-lessons.js` (reference pass hết, starter biên dịch được và không pass hết). KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes
- Vòng 7: hai chủ đề gốc (test double stub/mock/fake/spy + Clock cố định tính phí trễ hạn) đã có sẵn ở các bài 001/002/008/009/010/011/013/014/016/018/020/021/022. Theo luật "chọn góc chưa có", đã thêm 2 bài với góc mới:
  - `lesson-testing-023` (order 23): Fake message broker (publish/poll/redeliver) mô phỏng at-least-once + consumer idempotent khử trùng theo id, đếm số lần giao vs số lần áp dụng. Exercise: tự viết FakeBroker + IdempotentConsumer (6 case deterministic).
  - `lesson-testing-024` (order 24): `Clock.tick()` làm tròn mốc theo cửa sổ phút/giây cho rate bucket, test bằng clock giả có advance (không Thread.sleep). Exercise: RateBucket theo epoch giây chia cửa sổ (6 case deterministic).
- Chỉ THÊM vào `js/data/lessons-testing.js` (chèn trước `);` cuối), không sửa bài cũ. Đã chạy: `node --check` OK, `node scripts/build-light-index.js`, `node scripts/validate.js` → `OK — không có lỗi.`, `node scripts/test-lessons.js` → 560/560 pass (reference pass hết, starter biên dịch được và không pass hết). Không commit.
Reviewed-by: kilo (T3109R)
