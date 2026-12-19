# T4093 — 2 bài học (collections) vào lessons-collections.js

Status: DONE
Agent: kilo
Owns: `js/data/lessons-collections.js`
After: T3945

Thêm **2 bài học mới** (track `collections`, id/order nối tiếp bài cuối). **Đọc kỹ bài mẫu `lesson-collections-001`** (`node scripts/qtool.js show js/data/lessons-collections.js lesson-collections-001`) và các bài đã có trong file để không trùng.

Nội dung: (1) TreeMap và NavigableMap — bài tập tra biểu phí theo bậc (floorEntry) và tìm khung giờ trống; (2) Iterator fail-fast và ConcurrentModificationException — bài tập xoá phần tử đúng cách (removeIf, iterator.remove) và giải thích modCount.

> Vòng 11 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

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
`node --check js/data/lessons-collections.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` `node scripts/test-lessons.js` (reference pass hết, starter biên dịch được và không pass hết). KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes
- Thêm 2 bài vào `js/data/lessons-collections.js` trước dòng `);` cuối:
  - `lesson-collections-028` (order 28): NavigableMap tra cứu hai chiều (ceilingEntry/higherEntry/lowerEntry/floorEntry) + view subMap/headMap/tailMap, bẫy IllegalArgumentException khi put ngoài ran giới. Bài tập tìm ghế sẵn có >= yêu cầu.
  - `lesson-collections-029` (order 29): fail-fast trên Map qua entrySet iterator, iterator.remove() an toàn, so sánh ConcurrentHashMap weakly consistent (không nem CME). Bài tập xoá phiên het han.
- Góc mới, tránh trùng: bài 021 đã dùng floorEntry giá + khung giờ trống; bài 027 đã dùng ArrayList removeIf/dedupeConsecutive/modCount.
- Java exercises đã biên dịch `javac --release 17` và chạy: 028 = RESULT 5/5, 029 = RESULT 7/7 (reference pass 100%, starter ném TODO => không pass).
- validate.js không báo lỗi cho `lessons-collections.js` (collections: 29 bài, tăng từ 27).
- CHẶN: `build-light-index.js`, `test-lessons.js`, `check-owned.js` bước 5 bị crash do `js/data/lessons-banking.js` (dòng 1101) của các agent khác bị truncate/template literal chưa đóng — KHÔNG phải file sở hữu, AGENTS.md quy tắc 3 cấm sửa. Không thể chạy toàn bộ gate tự động do môi trường này.
Reviewed-by: kilo (T4093R)
