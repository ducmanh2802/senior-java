# T3096 — 2 bài học (collections) vào lessons-collections.js

Status: DONE
Agent: kilo
Owns: `js/data/lessons-collections.js`
After: T3020

Thêm **2 bài học mới** (track `collections`, id/order nối tiếp bài cuối). **Đọc kỹ bài mẫu `lesson-collections-001`** (`node scripts/qtool.js show js/data/lessons-collections.js lesson-collections-001`) và các bài đã có trong file để không trùng.

Nội dung: (1) TreeMap và NavigableMap — bài tập tra biểu phí theo bậc (floorEntry) và tìm khung giờ trống; (2) Iterator fail-fast và ConcurrentModificationException — bài tập xoá phần tử đúng cách (removeIf, iterator.remove) và giải thích modCount.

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
`node --check js/data/lessons-collections.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` `node scripts/test-lessons.js` (reference pass hết, starter biên dịch được và không pass hết). KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes
- Đã thêm:
  - `lesson-collections-019` / order 19: 'Map view và danh sách cố kích thước: xoá qua entrySet/keySet, List.of và Arrays.asList' (level mid, 25 phút). 2 exercise (FixedSizePolicyStore, SessionCleanup), 4 check, related collections-004/013/001.
  - `lesson-collections-020` / order 20: 'WeakHashMap và IdentityHashMap: cache theo tham chiếu yếu và so sánh danh tính' (level senior, 25 phút). 2 exercise (IdentityGraphTraversal, WeakRefCache), 4 check, related collections-012/001.
- Chèn trước dòng `);` cuối `js/data/lessons-collections.js` (sau lesson-collections-018 order 18). Không sửa mục cũ, không sửa file khác.
- Gốc chủ đề bị đổi so với task ban đầu: TreeMap/NavigableMap và fail-fast đã có nhiều bài trong file (orders 4, 9–18, ví dụ floorEntry tier pricing, khung giờ trống, fail-fast cơ bản) ⇒ chọn 2 góc **chưa có**: Map view/fixed-size-list và WeakHashMap/IdentityHashMap.
- Kết quả kiểm tra (của file sở hữu):
  - `node --check js/data/lessons-collections.js` → OK (exit 0).
  - `node scripts/validate.js js/data/lessons-collections.js` → không có lỗi schema (chỉ báo "index-light.js: đã cũ", dự kiến vì dữ liệu mới).
  - `node scripts/test-lessons.js lesson-collections-019` → 2/2 exercise OK (6/6 + 4/4).
  - `node scripts/test-lessons.js lesson-collections-020` → 2/2 exercise OK (4/4 + 3/3).
- BLOOKER (không phải do tác vụ này, không sửa vì không sở hữu file): `js/data/q-devops.js` bị lỗi cú pháp (dấu backtick không cân, 693 ký tự lẻ) do công việc của tác vụ khác (766 dòng chèn) ⇒ `node scripts/build-light-index.js` và `validate.js` đầy đủ đều ném SyntaxError tại q-devops.js:21895. Không thể sinh lại `index-light.js` cho đến khi file kia được sửa. Cần một tác giả sở hữu q-devops.js cân bằng backtick (xem vùng devops-241, dòng 21894–21895) rồi chạy `build-light-index.js` + `validate.js` đầy đủ.
Reviewed-by: kilo (T3096R)
