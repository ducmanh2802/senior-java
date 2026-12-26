# T4730 — 2 bài học Modular monolith & Strangler Fig vào lessons-architecture.js

Status: DONE
Agent: kilo
Owns: `js/data/lessons-architecture.js`
After: T4712

Thêm **2 bài học mới** (track `architecture`, dự kiến `lesson-architecture-025` và `lesson-architecture-026`; kiểm tra số lớn nhất thực tế, tính cả 2 bài T4712 vừa thêm). Đọc kỹ bài mẫu `lesson-collections-001` và toàn bộ bài hiện có để không trùng.

Nội dung:
1. **Modular monolith (và Spring Modulith ở mức nguyên lý)**: module theo bounded context, API công khai vs nội bộ, kiểm soát phụ thuộc giữa module, event trong module, test kiến trúc; khi nào modular monolith đủ thay vì microservices. Bài tập Java thuần: kiểm tra đồ thị phụ thuộc module (không có vòng, chỉ gọi API công khai).
2. **Strangler Fig**: chuyển dần nghiệp vụ từ monolith sang service mới; routing theo khoá ổn định (user/tenant), shadow traffic, đối soát, rollback, tắt module cũ. Bài tập Java thuần: router chọn monolith/service theo khoá và tỉ lệ phần trăm, có thể đổi cấu hình mà không mất tính nhất quán.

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
`node --check js/data/lessons-architecture.js`; chạy `node scripts/test-lessons.js <id-bài-mới>` cho từng bài mới (mỗi lệnh một id; chạy 3 lần) tới khi reference pass hết và starter biên dịch được nhưng không pass hết; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4730-auto-lessons-architecture-2.md` → `check-owned: OK`. KHÔNG commit.

Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi rõ id/nội dung đã thêm và các quyết định thay thế nếu có. KHÔNG commit.

## Notes

Đã thêm 2 bài học vào `js/data/lessons-architecture.js` (chỉ file này, không sửa mục khác):

- `lesson-architecture-025` — "Modular monolith: ranh giới module theo bounded context, API công khai và kiểm tra kiến trúc tự động" (order 25, senior, 30 phút). Body 14.638 ký tự với các mục từ gốc: monolith vs modular monolith vs microservices, bounded context/package api+internal, gọi API vs event bền (outbox/Event Publication Registry, at-least-once/idempotent), luật phụ thuộc + cấm vòng, ArchUnit/`ApplicationModules.verify()`/`@ApplicationModuleTest`/freeze, khi nào tách service (có ví dụ số liệu), incident 4.000 đơn, lỗi hay gặp, Liên hệ phỏng vấn + Senior tip. 1 bài tập: `ModuleGraph` (đăng ký module/API, phụ thuộc kèm package, `violations()` báo module thiếu, truy cập internal và vòng chuẩn hóa) — 6 test, reference 6/6.
- `lesson-architecture-026` — "Strangler fig: chuyển dần nghiệp vụ sang service mới bằng routing theo khoá ổn định và đối soát" (order 26, senior, 35 phút). Body 10.887 ký tự giải thích big-bang vs strangler, chọn bounded context/ACL/expand-contract, routing theo khoá ổn định + percent 0–100 + version cấu hình, shadow traffic và side effect, dual write vs outbox/đối soát, cutover/rollback/tắt cũ, ví dụ 2 triệu đơn/tháng với 1% (~670 đơn/ngày) và gate/rollback, lỗi hay gặp, Liên hệ phỏng vấn + Senior tip. 1 bài tập: `TrafficRouter` (percent/override/stableBucket FNV-1a/configVersion, validate 0–100) — 8 test, reference 8/8.

Quyết định: mỗi bài 1 bài tập (được phép 1–2) để giữ độ sâu và giảm rủi ro test flaky; không thêm `refs` vì task không yêu cầu và các ý chính đã có trong ngân hàng. `related`: 025 = architecture-018/021/006; 026 = architecture-019/006 (đã kiểm tra tồn tại qua validate).

Chạy: `node --check` OK; `node scripts/test-lessons.js` cho 025 và 026 mỗi 3 lần → `Lesson exercises OK: 1/1`; `node scripts/build-light-index.js` (cập nhật `js/data/index-light.js`); `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4730-auto-lessons-architecture-2.md` với `RUNS=3` → `check-owned: OK (js/data/lessons-architecture.js)`. Không commit, không branch, không sửa file khác (trừ index-light.js sinh ra bởi build-light-index theo luật AGENTS).

Reviewed-by: kilo (T4730R)
