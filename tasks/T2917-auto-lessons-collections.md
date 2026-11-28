# T2917 — 2 bài học (collections) vào lessons-collections.js

Status: DONE
Agent: kilo
Owns: `js/data/lessons-collections.js`
After: T2794

Thêm **2 bài học mới** (track `collections`, id/order nối tiếp bài cuối). **Đọc kỹ bài mẫu `lesson-collections-001`** (`node scripts/qtool.js show js/data/lessons-collections.js lesson-collections-001`) và các bài đã có trong file để không trùng.

Nội dung: (1) TreeMap và NavigableMap — bài tập tra biểu phí theo bậc (floorEntry) và tìm khung giờ trống; (2) Iterator fail-fast và ConcurrentModificationException — bài tập xoá phần tử đúng cách (removeIf, iterator.remove) và giải thích modCount.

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
`node --check js/data/lessons-collections.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` `node scripts/test-lessons.js` (reference pass hết, starter biên dịch được và không pass hết). KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes

Đã thêm 2 bài học mới (order nối tiếp bài cuối 016), chọn góc **chưa có** ở vòng 4:
- `lesson-collections-017` (order 17, senior) — TreeMap làm **chỉ mục thời gian**: `floorEntry` tra "tại thời điểm T thì giá trị nào đang áp dụng" (point-in-time, khác bài 004/011/015 vốn tra biểu phí theo bậc), `tailMap` làm cửa sổ sự kiện, `headMap(cutoff).clear()` xoá hàng loạt trên view, `subMap` lát cắt, `descendingMap`/`lastEntry`. 2 bài tập: `RateHistory` (setAt/valueAt/valuesBetween) và `RecentEvents` (eventsSince/evictOlderThan/latestTime). Reference 6/6 + 6/6 pass, starter biên dịch được và không pass hết.
- `lesson-collections-018` (order 18, senior) — **tự cài danh sách fail-fast**: `modCount`/`expectedModCount`, iterator đúng hợp đồng (`hasNext` idempotent, `next` ném NoSuchElementException, `remove` sau `next` + cập nhật expectedModCount), phân biệt fail-fast / snapshot / weakly consistent. 2 bài tập: `FailFastList<E> implements Iterable<E>` (add/set/get/toArray/iterator) và `SnapshotLog` (append/snapshot bất biến). Reference 6/6 + 5/5 pass, starter biên dịch được và không pass hết.

Nghiệm thu:
- `node --check js/data/lessons-collections.js` → OK.
- `node scripts/test-lessons.js lesson-collections-017` và `...018` → `Lesson exercises OK: 2/2` mỗi bài (reference pass hết, starter biên dịch được nhưng không pass hết).
- `node scripts/validate.js`: **không có lỗi nào thuộc file của tôi** (đếm `collections 18` bài học). Validate vẫn trả exit 1 vì các lỗi NGOÀI phạm vi task này (không được sửa theo luật 3 AGENTS.md):
  - `q-english.js`: english-272/273/274 (inline code lồng `{ }`, ký tự lạ "참") — task khác sở hữu.
  - `index-light.js: đã cũ` — do `node scripts/build-light-index.js` crash vì **lỗi cú pháp sẵn có trong `q-spring-data.js:20415`** (template literal chưa đóng, "Unexpected identifier 'tắt'"), file của task khác. Khi file đó được sửa, chạy lại `node scripts/build-light-index.js` rồi `node scripts/validate.js` sẽ OK.
- Không commit (theo luật 4).
Reviewed-by: kilo (T2917R)
