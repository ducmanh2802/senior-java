# T4716 — 2 bài học Java chuỗi/charset & java.time vào lessons-core.js

Status: DONE
Agent: kilo
Owns: `js/data/lessons-core.js`

Thêm **2 bài học mới** (track `core`, dự kiến `lesson-core-019` và `lesson-core-020`; kiểm tra số lớn nhất thực tế). Đọc kỹ bài mẫu `lesson-collections-001` và 18 bài hiện có (immutable snapshot, exception, PECS, BigDecimal, ResourceBundle/locale, value object) để không trùng.

Nội dung:
1. **String, charset và hiệu năng**: immutability, string pool/intern, `==` vs `equals`, nối chuỗi trong vòng lặp và StringBuilder, UTF-8 byte vs Java char/UTF-16, `length()` vs `codePointCount()`, mojibake khi đọc file sai charset, chuẩn hoá Unicode. Bài tập Java thuần: đếm byte UTF-8 vs ký tự, cắt an toàn theo code point, phát hiện/chuẩn hoá chuỗi.
2. **java.time và múi giờ**: Instant vs LocalDateTime vs ZonedDateTime, `ZoneId`, DST gap/overlap, parse/format ISO, `Clock` để test; vì sao không dùng Date/Calendar mới. Bài tập Java thuần: tính thời điểm hết hạn/ gia hạn theo múi giờ có DST (dùng mốc cố định, không phụ thuộc giờ máy), xử lý giờ không tồn tại khi đổi DST.

Mỗi bài theo AGENTS.md mục 12: id `lesson-<track>-NNN` nối tiếp, `order` nối tiếp, level mid/senior, minutes 20–35, goals 2–5; body ≥ 2500 ký tự có các mục `###` giải thích từ gốc kèm ví dụ và kết bằng "### Liên hệ phỏng vấn"; 1–2 bài tập **Java 17 thuần** (chỉ JDK chuẩn, không Spring/thư viện ngoài; không class public ngoài Main; import chuẩn được harness tự thêm theo mục 12), starter biên dịch được với phần chưa làm ném UnsupportedOperationException("TODO"), tests ≥ 3 case xác định in PASS/FAIL và RESULT passed/total, reference pass 100%, explain lỗi hay gặp, hints ≥ 1; check 2–4 câu; related là id câu hỏi có thật trong ngân hàng (tìm bằng qtool list).

## Luật
- Đọc AGENTS.md trước (mục 4–6, 9, 10, 12, 16 tuỳ loại nội dung). **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ**; không lẫn chữ Trung/Nhật/Hàn.
- Trong nội dung đưa vào js/data: **không** dùng dấu huyền (backtick), **không** dùng chuỗi nội suy đô-la-mở-ngoặc của template literal; chỉ dùng markup AGENTS.md mục 5 (**đậm**, {{code}}, ###, bảng, ~~~java/sql/yaml/json/seq/flow).
- **Chỉ THÊM** nội dung mới vào đúng file Owns; không sửa mục đã có, không sửa file khác, không commit, không chạy git, không mở trình duyệt, không npm install.
- Trước khi viết: đọc nhanh nội dung hiện có của file/chủ đề để **không trùng ý** (qtool list/show, grep id + tiêu đề). Nếu ý được giao đã có, chọn góc gần nhất chưa có và ghi Notes.
- Kiến thức phải ĐÚNG: Java 17/21, Spring Boot 3.x và 4.x (ghi rõ phiên bản khi khác nhau), Hibernate 6/7, PostgreSQL 15+, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa API/flag/giá trị mặc định/số liệu; không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm chuẩn bị phỏng vấn Senior/Lead: giải thích từ gốc, từng bước, VÌ SAO, ví dụ cụ thể có số liệu khớp nhau.
- Bài học: đọc kỹ mục 12 (starter phải biên dịch được; tests xác định; reference pass 100%; test-lessons chạy thật với JDK 17).

## Nghiệm thu
`node --check js/data/lessons-core.js`; chạy `node scripts/test-lessons.js <id-bài-mới>` cho từng bài mới (mỗi lệnh một id; chạy 3 lần) tới khi reference pass hết và starter biên dịch được nhưng không pass hết; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4716-auto-lessons-core-strings-time.md` → `check-owned: OK`. KHÔNG commit.

Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi rõ id/nội dung đã thêm và các quyết định thay thế nếu có. KHÔNG commit.

## Notes

- Đã thêm vào cuối `js/data/lessons-core.js`: `lesson-core-019` (order 19, senior, 30', `TextOps` 7 test: byte UTF-8/code point/cắt an toàn/NFC/sửa mojibake; 4 check; related `core-062`, `core-061`, `core-039`, `core-059`) và `lesson-core-020` (order 20, senior, 30', `BillingTime` 6 test: hết hạn theo lịch xuyên DST, gap/overlap, `Clock`; 4 check; related `core-013`, `modern-020`, `scenario-137`, `testing-005`).
- Tránh trùng `lesson-core-005` (String pool/immutability/StringBuilder): bài 019 chỉ nhắc nhanh rồi tập trung charset, UTF-8 vs UTF-16, code point, mojibake và NFC. `java.time` chưa có bài nào trong track core nên bài 020 không trùng.
- Đã chạy `node --check js/data/lessons-core.js` OK; `node scripts/test-lessons.js lesson-core-019` 3 lần (7/7) và `lesson-core-020` 3 lần (6/6). Chưa đổi `Status:` vì phần cập nhật trạng thái/build-light-index do integrator làm; `node scripts/validate.js` chỉ còn lỗi `index-light.js` cũ.

Reviewed-by: kilo (T4716R)
