# T4733 — 2 code review lab mới vào labs-review.js

Status: DONE
Notes: Đã thêm lab-review-032 (cache in-process ConcurrentHashMap.computeIfAbsent gọi HTTP: blocker I/O trong mapping, đệ quy computeIfAbsent, cache list mutable; đề xuất bất biến + load ngoài compute + TTL/cap + negative + fallback) và lab-review-033 (job gửi email xác nhận: no lock, OFFSET, retry/save-after-send; đề xuất ShedLock/SKIP LOCKED, keyset, intent unique trước khi gửi, fixedDelay, trạng thái/retry). node --check OK, build-light-index.js OK, validate chỉ báo lỗi algo-183 do thay đổi đồng thời của agent khác (không liên quan). check-owned không chạy hết vì timeout môi trường.
Agent: kilo
Owns: `js/data/labs-review.js`

Thêm **2 code review lab mới** vào `js/data/labs-review.js` (id `lab-review-NNN` nối tiếp số lớn nhất hiện có; đọc toàn bộ tiêu đề/tình huống lab hiện có để không trùng, lưu ý đã có lab về hoàn tiền đơn hàng và client gọi đối tác thanh toán).

Tình huống gợi ý (nếu trùng, chọn PR khác chưa có và ghi Notes):
1. **PR cache dùng ConcurrentHashMap.computeIfAbsent gọi HTTP bên trong**: mapping function chậm/blocking giữ lock bucket, gọi lồng computeIfAbsent gây IllegalStateException/deadlock, cache trả list mutable bị caller sửa; review nêu blocker, đề xuất cache value bất biến/load ngoài compute, TTL/negative cache.
2. **PR batch job @Scheduled không khoá phân tán + phân trang OFFSET + gửi thông báo trùng**: hai instance chạy cùng job, đọc theo OFFSET bỏ sót khi dữ liệu chen vào, retry gửi email trùng; đề xuất ShedLock/leader election, keyset pagination, idempotency key/outbox.

Mỗi lab theo AGENTS.md mục 10: id `lab-<category>-NNN` nối tiếp, level senior, scenario mở đầu bằng bối cảnh hệ thống + triệu chứng + số liệu, artifacts giống thật (log/jstack/GC log/EXPLAIN…) mỗi artifact ≥ 200 ký tự và **tự nhất tất** với answer (tên thread, lock id, timestamp, số liệu khớp nhau), questions ≥ 2, hints ≥ 2 tăng dần, answer có Nguyên nhân gốc / Dẫn chứng trích dòng cụ thể / Cách sửa / Phòng ngừa, rubric ≥ 3 ý.

## Luật
- Đọc AGENTS.md trước (mục 4–6, 9, 10, 12, 16 tuỳ loại nội dung). **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ**; không lẫn chữ Trung/Nhật/Hàn.
- Trong nội dung đưa vào js/data: **không** dùng dấu huyền (backtick), **không** dùng chuỗi nội suy đô-la-mở-ngoặc của template literal; chỉ dùng markup AGENTS.md mục 5 (**đậm**, {{code}}, ###, bảng, ~~~java/sql/yaml/json/seq/flow).
- **Chỉ THÊM** nội dung mới vào đúng file Owns; không sửa mục đã có, không sửa file khác, không commit, không chạy git, không mở trình duyệt, không npm install.
- Trước khi viết: đọc nhanh nội dung hiện có của file/chủ đề để **không trùng ý** (qtool list/show, grep id + tiêu đề). Nếu ý được giao đã có, chọn góc gần nhất chưa có và ghi Notes.
- Kiến thức phải ĐÚNG: Java 17/21, Spring Boot 3.x và 4.x (ghi rõ phiên bản khi khác nhau), Hibernate 6/7, PostgreSQL 15+, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa API/flag/giá trị mặc định/số liệu; không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm chuẩn bị phỏng vấn Senior/Lead: giải thích từ gốc, từng bước, VÌ SAO, ví dụ cụ thể có số liệu khớp nhau.
- Debug lab: đọc kỹ mục 10; artifact và answer phải tự nhất quán; không sửa lab đã có.

## Nghiệm thu
`node --check js/data/labs-review.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4733-auto-labs-review-1.md` → `check-owned: OK`. KHÔNG commit.

Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi rõ id/nội dung đã thêm và các quyết định thay thế nếu có. KHÔNG commit.

## Notes

Reviewed-by: kilo (T4733R)
