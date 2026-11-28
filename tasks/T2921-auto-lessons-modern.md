# T2921 — 2 bài học (modern) vào lessons-modern.js

Status: DONE
Agent: kilo
Owns: `js/data/lessons-modern.js`
After: T2798

Thêm **2 bài học mới** (track `modern`, id/order nối tiếp bài cuối). **Đọc kỹ bài mẫu `lesson-collections-001`** (`node scripts/qtool.js show js/data/lessons-collections.js lesson-collections-001`) và các bài đã có trong file để không trùng.

Nội dung: (1) record + sealed interface + pattern matching cho switch (Java 21) để mô hình hoá kết quả nghiệp vụ thay cho exception; (2) Stream nâng cao: Collectors.groupingBy/partitioningBy/teeing, khi nào stream chậm hơn vòng for.

> Vòng 5 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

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
`node --check js/data/lessons-modern.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` `node scripts/test-lessons.js` (reference pass hết, starter biên dịch được và không pass hết). KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes
- Đã thêm 2 bài (đọc bài mẫu + 15 bài cũ để tránh trùng, chọn góc mới ở vòng 5):
  - `lesson-modern-016` (order 16, senior, 30') — Tích luỹ nhiều lỗi validation bằng sealed Result: **fail-fast (flatMap) vs accumulate (combine applicative)**. Góc mới so với 003/008/010/012/014 (vốn nói record/sealed/switch/Result/HTTP): bài này tập trung **gom nhiều lỗi field độc lập trong 1 lần** (combine gộp mọi Invalid) thay vì dừng ở lỗi đầu. 2 bài tập Java 17 (combine tích luỹ; render Check bằng instanceof pattern), mỗi bài ≥ 3 test deterministic.
  - `lesson-modern-017` (order 17, senior, 35') — **reduce vs collect**: accumulator phải **associative + identity**, vì sao không associative (trừ) cho kết quả **sai** khi parallel; `groupingByConcurrent` trả ConcurrentMap; khi nào parallel stream chậm hơn for (kèm số liệu). Góc mới so với 001/006/009/011/013/015 (lazy, downstream, teeing, antipattern, custom collector): bài này đi sâu **tính đúng đắn của reduce trong parallel** + groupingByConcurrent (chưa có bài nào đề cập). 2 bài tập (combine associative cho record Stats; groupingByConcurrent).
- `related` dùng id câu hỏi có thật: 016 → modern-003, modern-010; 017 → modern-015, modern-016.
- Nghiệm thu: `node --check` OK; `node scripts/test-lessons.js lesson-modern-016` = 2/2 (5/5 + 4/4), `lesson-modern-017` = 2/2 (5/5 + 3/3); `node scripts/build-light-index.js` ghi index-light.js; `node scripts/validate.js` → **OK — không có lỗi.** (chỉ còn cảnh báo path.js có sẵn, không phải lỗi). Không commit.
- Không sửa file nào ngoài `js/data/lessons-modern.js` và file task này.
Reviewed-by: kilo (T2921R)
