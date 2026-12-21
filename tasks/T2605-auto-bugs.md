# T2605 — 2 bài sửa bug production Java vào bugs.js

Status: DONE
Agent: kilo
Owns: `js/data/bugs.js`
After: T2596

Thêm **2 bài** (bug-NNN nối tiếp) theo AGENTS.md mục 17, **đọc kỹ bug-001** và danh sách bài có sẵn để không trùng: (1) **Đếm hạn mức sai khi nhiều request song song**: check-then-act đọc số đã dùng rồi cộng, 2 request cùng lúc vượt hạn mức 50 triệu/ngày — mô phỏng bằng CountDownLatch, sửa bằng cập nhật nguyên tử có điều kiện (mô phỏng UPDATE ... WHERE used + x <= limit bằng compare-and-set). (2) **SimpleDateFormat dùng chung giữa các thread**: parse ngày sai ngẫu nhiên trong batch import — sửa bằng DateTimeFormatter bất biến; test nhiều thread có latch.

Test phải **tái hiện bug một cách xác định** (latch/barrier, fake repository đếm query, Clock cố định…), reference pass 100% (≥ 3 test), starter biên dịch được và KHÔNG pass hết. Chỉ JDK chuẩn, không class public ngoài Main, Java 17. `related` là id câu hỏi có thật (dùng để hiện bài trên lộ trình).

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/bugs.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` `node scripts/test-bugs.js` (reference pass hết, starter biên dịch được và không pass hết). KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes
Đã thêm bug-058 (hạn mức chi ngày bị vượt khi nhiều request cùng lúc: check-then-act đọc số đã dùng rồi cộng, 2 request cùng lúc vượt hạn mức 50 triệu/ngày, mô phỏng bằng CountDownLatch, sửa bằng cập nhật nguyên tử có điều kiện compare-and-set tương đương UPDATE ... WHERE used + x <= limit) và bug-059 (SimpleDateFormat dùng chung giữa các luồng: parse ngày sai ngẫu nhiên trong batch import, sửa bằng DateTimeFormatter bất biến; test nhiều luồng có latch). Câu bug-058 liên quan concurrency-009 (CAS/AtomicLong/ABA), câu bug-059 liên quan concurrency-007 (luồng/concurrency). Cả hai đều có starter, tests (CountDownLatch tái hiện race), reference, hints, rootCause, fix chi tiết tiếng Việt có dấu. node --check OK, build-light-index OK, validate.js OK, test-bugs.js: reference 4/4 pass, starter biên dịch được và không pass hết (tái hiện được bug).
Reviewed-by: verify-only (code/UI task)
