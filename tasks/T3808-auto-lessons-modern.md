# T3808 — 2 bài học (modern) vào lessons-modern.js

Status: DONE
Agent: kilo
Owns: `js/data/lessons-modern.js`
After: T3719

Thêm **2 bài học mới** (track `modern`, id/order nối tiếp bài cuối). **Đọc kỹ bài mẫu `lesson-collections-001`** (`node scripts/qtool.js show js/data/lessons-collections.js lesson-collections-001`) và các bài đã có trong file để không trùng.

Nội dung: (1) record + sealed interface + pattern matching cho switch (Java 21) để mô hình hoá kết quả nghiệp vụ thay cho exception; (2) Stream nâng cao: Collectors.groupingBy/partitioningBy/teeing, khi nào stream chậm hơn vòng for.

> Vòng 10 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

> **Đã bão hoà, KHÔNG viết thêm câu về:** circuit breaker, idempotency key (cơ bản), Semaphore, structured concurrency, Redis distributed lock, token bucket rate limit (ở mức giải thích; riêng bài live-coding cài đặt thì được), cache stampede, phân trang keyset/OFFSET, bật virtual threads (spring.threads.virtual.enabled, pinning cơ bản), 4 golden signals. Nếu ý được giao trùng các chủ đề này, chọn góc khác hẳn và ghi vào Notes.

Mỗi bài theo AGENTS.md mục 12: goals, body ≥ 2500 ký tự (kết bằng "### Liên hệ phỏng vấn"), 1–2 bài tập **Java thuần** tự chấm (chỉ JDK chuẩn, Java 17, không class public ngoài Main), tests ≥ 3 case deterministic, reference pass 100%, starter biên dịch được và không pass hết; 2–4 câu check; related là id câu hỏi có thật.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x và 4.x (ghi rõ phiên bản khi khác nhau), Hibernate 6/7, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/lessons-modern.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` `node scripts/test-lessons.js` (reference pass hết, starter biên dịch được và không pass hết). KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes
- Đã thêm **2 bài học mới** vào `js/data/lessons-modern.js` (chỉ thêm, không sửa mục cũ; file đi từ order 23 lên 25): `lesson-modern-024` (order 24) và `lesson-modern-025` (order 25).
- **Góc đã chọn vì chủ đề giao bão hoà ở vòng 10** (022 đã viết sâu sealed Result qua biên lưu trữ + compact constructor; 019/021/023 đã viết groupingBy/partitioningBy/teeing và mô hình chi phí stream vs for): (1) Bài 024 đi vào **thứ tự pattern, dominance/unreachable case, case null, record pattern lồng trượt khi component trung gian null, permits suy ra cùng file và non-sealed leaf cho plugin** — phần kỷ luật thứ tự chưa bài nào trong file dạy tường minh. (2) Bài 025 đi vào **Top-K theo nhóm bằng custom Collector với heap giới hạn K**: combiner phải cắt lại về K (lỗi chỉ lộ ở parallel), ý nghĩa IDENTITY_FINISH/CONCURRENT khi khai báo sai, vùng K=1/K≈n và tie-break xác định; body vẫn phối hợp partitioningBy/groupingBy/teeing trong báo cáo thật và mục stream-chậm-hơn-for theo vùng K.
- Mỗi bài: goals, body ≥ 2500 ký tự kết bằng "### Liên hệ phỏng vấn", 2 bài tập Java 17 thuần tự chấm (tests 4–6 case deterministic), 4 câu check, related là id có thật (`core-008`, `modern-001`, `modern-011`).
- Kiểm chứng: `node --check js/data/lessons-modern.js` OK; `node scripts/test-lessons.js lesson-modern-024` và `lesson-modern-025` đều pass hết reference, starter biên dịch được và không pass hết; `node scripts/check-owned.js tasks/T3808-auto-lessons-modern.md` in `check-owned: OK`; `node scripts/validate.js` không còn lỗi nào thuộc lessons-modern (chỉ còn cảnh báo PATH của integrator).
- **Chặn ngoài quyền sở hữu (đề xuất integrator xử lý):** `node scripts/build-light-index.js` và validate toàn cục hiện lỗi ở `js/data/labs-thread.js` dòng 12541 (backtick trong template literal, `Unexpected identifier 'POST'` — file đang sửa dở của agent khác, có cả `labs-thread-append.js` chưa khai báo manifest) nên `index-light.js` chưa sinh lại được và validate báo cũ. Sau khi agent labs sửa xong file đó, integrator chạy lại `node scripts/build-light-index.js` (và build-related/search-index đang báo cũ) là hết. Không tự sửa vì ngoài file sở hữu theo AGENTS.md mục 2.3.
Reviewed-by: kilo (T3808R)
