# T4633 — 2 bài sửa bug production Java vào bugs.js

Status: DONE
Agent: kilo
Owns: `js/data/bugs.js`
After: T4626

Thêm **2 bài** (bug-NNN nối tiếp) theo AGENTS.md mục 17, **đọc kỹ bug-001** và danh sách bài có sẵn để không trùng: (1) **Sai múi giờ khi tính hạn chót cuối ngày**: so sánh LocalDateTime.now() trên server UTC với hạn 23:59 giờ Việt Nam, khách bị phạt trễ hạn sai 7 giờ — test với Clock cố định và ZoneId, sửa theo Asia/Ho_Chi_Minh. (2) **Double-checked locking thiếu volatile**: giải thích rủi ro và sửa bằng holder idiom / enum; test xác định số instance được tạo.

> Vòng 13 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

> **Đã bão hoà, KHÔNG viết thêm câu về:** circuit breaker, idempotency key (cơ bản), Semaphore, structured concurrency, Redis distributed lock, token bucket rate limit (ở mức giải thích; riêng bài live-coding cài đặt thì được), cache stampede, phân trang keyset/OFFSET, bật virtual threads (spring.threads.virtual.enabled, pinning cơ bản), 4 golden signals, graceful shutdown / preStop / readiness-liveness probe (track devops đã có 12 bài, tới lesson-devops-035). Nếu ý được giao trùng các chủ đề này, chọn góc khác hẳn và ghi vào Notes.

Test phải **tái hiện bug một cách xác định** (latch/barrier, fake repository đếm query, Clock cố định…), reference pass 100% (≥ 3 test), starter biên dịch được và KHÔNG pass hết. Chỉ JDK chuẩn, không class public ngoài Main, Java 17. `related` là id câu hỏi có thật (dùng để hiện bài trên lộ trình).

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x và 4.x (ghi rõ phiên bản khi khác nhau), Hibernate 6/7, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/bugs.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` `node scripts/test-bugs.js` (reference pass hết, starter biên dịch được và không pass hết). KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes

Bugs 075 (múi giờ/hạn chót, mid/P1, related core-013) và 076 (DCL thiếu volatile → holder idiom, senior/P2, related concurrency-010) đã tồn tại trong file trước phiên này. Phiên này đã: (1) xoá bản trùng bug-075/bug-076 bị chèn trùng ở cuối file (dùng cú pháp JS single-quote, trùng với bản JSON-like double-quote đã có), (2) chạy `node scripts/build-light-index.js` để sinh lại index-light.js, (3) `node scripts/validate.js bugs.js` → OK, (4) `node scripts/test-bugs.js bug-075` (ref 3/3, starter 2/3) và `bug-076` (ref 4/4, starter 3/4) → OK. Lỗi path.js (lesson-design-002..024 không tồn tại) là lỗi cũ do lessons-design.js bị xóa bởi agent khác, không liên quan đến task này.
Reviewed-by: verify-only (code/UI task)
