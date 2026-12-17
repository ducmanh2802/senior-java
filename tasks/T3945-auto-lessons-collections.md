# T3945 — 2 bài học (collections) vào lessons-collections.js

Status: DONE
Agent: kilo
Owns: `js/data/lessons-collections.js`
After: T3796

Thêm **2 bài học mới** (track `collections`, id/order nối tiếp bài cuối). **Đọc kỹ bài mẫu `lesson-collections-001`** (`node scripts/qtool.js show js/data/lessons-collections.js lesson-collections-001`) và các bài đã có trong file để không trùng.

Nội dung: (1) TreeMap và NavigableMap — bài tập tra biểu phí theo bậc (floorEntry) và tìm khung giờ trống; (2) Iterator fail-fast và ConcurrentModificationException — bài tập xoá phần tử đúng cách (removeIf, iterator.remove) và giải thích modCount.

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
`node --check js/data/lessons-collections.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` `node scripts/test-lessons.js` (reference pass hết, starter biên dịch được và không pass hết). KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes
- Thêm 2 bài: `lesson-collections-026` (order 26, senior, 25 phút) "TreeMap và NavigableMap theo thời gian thật: múi giờ, DST và cửa sổ bán mở"; `lesson-collections-027` (order 27, senior, 25 phút) "Iterator fail-fast và modCount: xoá đúng cách, stream không xoá, chi phí thật".
- Ghi chú vòng 10: nội dung đúng đề (tra biểu phí theo bậc/floorEntry + khung giờ trống; removeIf/iterator.remove/modCount) đã có ở 015, 016, 025 (TreeMap: 011/017/024; Iterator/CME: 012/014/019/022). Theo ghi chú "chọn góc chưa có", chọn góc mới: 026 múi giờ/ZoneId, DST 23/25 giờ, gap/overlap, cửa sổ bán mở [from,to) + tìm khung trống (có đoạn cầu nối floorEntry/biểu phí, chi tiết bài tập ở 015); 027 stream/spliterator không xoá, forEach fail-fast, chi phí removeIf O(n) vs iterator.remove O(k·n) trên ArrayList, removeIf không thu nhỏ capacity/trimToSize, predicate thuần, và điều kiện cần ngữ cảnh (giữ 1 phần tử trong chuỗi trùng liền kề) dùng iterator + prev.
- Kiểm tra: `node --check` OK; `node scripts/build-light-index.js` (đã sinh lại js/data/index-light.js); `node scripts/validate.js` → OK — không có lỗi (cảnh báo path.js/related-index/search-index là stale có từ trước, cả 023-025 cũng nằm trong danh sách, không sửa các file index đó); `node scripts/test-lessons.js` → 698/698; `node scripts/qtool.js check js/data/lessons-collections.js 026 027` → OK; `node scripts/check-owned.js tasks/T3945-auto-lessons-collections.md` → OK. 026: 2/2 exercise (8/8 và 9/9 test); 027: 2/2 (8/8 và 7/7).
- Đã kiểm thử JDK 17 rằng ArrayList/HashMap `hasNext()` không kiểm tra modCount (CME ở `next()`) và sửa đoạn mô tả cho đúng; đã xác minh `Arrays.asList` + `removeIf` ném UnsupportedOperationException bằng test.
- Chỉ sửa `js/data/lessons-collections.js` (thêm 2 object) và sinh lại `js/data/index-light.js` theo rule 6. Không commit, không tạo branch, không sửa file khác.
Reviewed-by: kilo (T3945R)
