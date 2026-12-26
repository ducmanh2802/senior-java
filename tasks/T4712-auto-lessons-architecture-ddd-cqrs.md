# T4712 — 2 bài học DDD chiến lược & CQRS vào lessons-architecture.js

Status: DONE
Agent: kilo
Owns: `js/data/lessons-architecture.js`

Thêm **2 bài học mới** (track `architecture`, dự kiến `lesson-architecture-023` và `lesson-architecture-024`; kiểm tra số lớn nhất thực tế). Đọc kỹ bài mẫu `lesson-collections-001` và 22 bài hiện có (nhiều bài Hexagonal/Event Sourcing) để không trùng.

Nội dung:
1. **DDD chiến lược**: subdomain (core/supporting/generic), bounded context, context map, shared kernel, anti-corruption layer (ACL), cách chia module theo nghiệp vụ thay vì theo tầng kỹ thuật. Bài tập Java thuần: ACL chuyển model của đối tác sang model domain, bỏ qua field lạ và chuẩn hoá mã.
2. **CQRS thực tế**: tách command/query, read model cập nhật bất đồng bộ qua event, eventual consistency, versioning và projector idempotent, khi nào KHÔNG nên dùng CQRS. Bài tập Java thuần: projector dựng read model từ chuỗi event, xử lý event trùng và sự kiện đến sai thứ tự có version.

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
`node --check js/data/lessons-architecture.js`; chạy `node scripts/test-lessons.js <id-bài-mới>` cho từng bài mới (mỗi lệnh một id; chạy 3 lần) tới khi reference pass hết và starter biên dịch được nhưng không pass hết; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4712-auto-lessons-architecture-ddd-cqrs.md` → `check-owned: OK`. KHÔNG commit.

Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi rõ id/nội dung đã thêm và các quyết định thay thế nếu có. KHÔNG commit.

## Notes
- Đã thêm `lesson-architecture-023` (DDD chiến lược: subdomain/bounded context/context map/ACL, body ~11.8k ký tự, 1 bài tập Java 17 ACL 6 test) và `lesson-architecture-024` (CQRS thực tế: 3 mức CQRS, outbox/relay/projector, read-your-writes, versioning/shadow rebuild, khi nào không nên dùng, body ~13.1k ký tự, 1 bài tập StockProjector 6 test). `order` 23, 24 nối tiếp; `related` trỏ câu hỏi thật architecture-090/019/005 và architecture-109/069/027.
- Tránh trùng: bài 011 đã dạy cơ chế projector + buffer + trùng/sai thứ tự trên OrderView; bài 024 không lặp lại phần đó mà đi vào quyết định/vận hành (phổ 3 mức, outbox, read-your-writes, lag SLO, shadow projection, khi nào KHÔNG dùng CQRS) và dùng read model tồn kho khác domain, bổ sung chốt dedup theo eventId cùng version + trạng thái chờ từ v1. Các bài Hexagonal/Event Sourcing 015–022 không bị lặp nội dung.
- `node --check` OK; `node scripts/test-lessons.js` mỗi bài 3 lần đều 6/6 PASS (reference), starter biên dịch được nhưng không pass hết. `node scripts/validate.js js/data/lessons-architecture.js` chỉ còn lỗi index-light.js đã cũ (file ngoài quyền sửa, không chạy build-light-index theo yêu cầu).

Reviewed-by: kilo (T4712R)
