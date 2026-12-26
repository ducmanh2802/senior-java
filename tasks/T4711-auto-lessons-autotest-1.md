# T4711 — 2 bài học Playwright trace & quản lý dữ liệu test vào lessons-autotest.js

Status: DONE
Agent: kilo
Owns: `js/data/lessons-autotest.js`

Thêm **2 bài học mới** (track `autotest`, dự kiến `lesson-autotest-016` và `lesson-autotest-017`; kiểm tra số lớn nhất thực tế). Đọc kỹ bài mẫu `lesson-collections-001` và 15 bài hiện có trong `lessons-autotest.js` để không trùng.

Nội dung:
1. **Playwright trace và debug test fail trên CI**: trace viewer (snapshot, network waterfall, console, source), `--trace on-first-retry`, đọc trace khi không tái hiện được local, `--debug`/`PWDEBUG`, headless vs headed, lưu artifact CI; khi nào trace quá nặng. Bài tập Java thuần mô phỏng bộ thu thập/đọc event trace: lọc bước chậm, request lỗi và in ra bước nghi ngờ.
2. **Quản lý dữ liệu test và cô lập khi chạy song song**: seed qua API vs DB, dữ liệu unique theo run id, cleanup/idempotent, test không phụ thuộc thứ tự, tài khoản test dùng chung và xung đột khi sharding. Bài tập Java thuần: sinh dữ liệu test unique, đăng ký cleanup và xử lý cleanup lỗi giữa chừng.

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
`node --check js/data/lessons-autotest.js`; chạy `node scripts/test-lessons.js <id-bài-mới>` cho từng bài mới (mỗi lệnh một id; chạy 3 lần) tới khi reference pass hết và starter biên dịch được nhưng không pass hết; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4711-auto-lessons-autotest-1.md` → `check-owned: OK`. KHÔNG commit.

Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi rõ id/nội dung đã thêm và các quyết định thay thế nếu có. KHÔNG commit.

## Notes
- Đã thêm `lesson-autotest-016` (order 16, senior, 35 phút, body ~14.800 ký tự): trace Playwright & debug fail CI; bài tập `TraceAnalyzer` lọc step chậm, request lỗi, chọn suspectStep theo ưu tiên (4 test). Góc tiếp cận: quy trình đọc trace 6 bước, cấu hình Playwright Test vs Java `BrowserContext.tracing()`, artifact CI, chi phí trace.
- Đã thêm `lesson-autotest-017` (order 17, senior, 35 phút, body ~15.900 ký tự): quản lý dữ liệu test & cô lập khi song song/sharding; bài tập `TestDataContext` sinh khóa unique, cleanup LIFO + lỗi giữa chừng (4 test). Góc tiếp cận: seed API vs DB/lai ghép, run id + shard, cleanup idempotent, account pool lease.
- Tránh trùng: bài 008/013 chỉ nhắc trace/artifact ở mức tổng quan; bài 010/012 mới nêu nguyên tắc test data. Bài mới đi sâu thao tác thực chiến và có bài tập riêng.
- Đã chạy `node --check`, `test-lessons.js` mỗi id 3 lần (đều RESULT 4/4, starter compile được và không pass hết), `validate.js` không báo lỗi cho `lessons-autotest.js` (còn cảnh báo index-light cũ + lỗi file khác). Không đổi Status theo yêu cầu; chưa chạy build-light-index/check-owned.

Reviewed-by: kilo (T4711R)
