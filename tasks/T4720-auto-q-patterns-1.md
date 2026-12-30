# T4720 — 4 câu hỏi Design Pattern vào q-patterns.js

Status: DONE
Agent: kilo
Owns: `js/data/q-patterns.js`

Thêm **4 câu hỏi mới** (topic `patterns`) vào `js/data/q-patterns.js`. Id `patterns-NNN` nối tiếp số lớn nhất hiện có; đọc 28 câu hiện có để không trùng.

Góc nội dung: (1) Builder cho request/query nhiều optional: validate invariant, khác telescoping constructor và setter; (2) Decorator cho pipeline tính phí (nhiều wrapper) vs kế thừa bùng nổ, phân biệt với Proxy; (3) Template Method vs Strategy: khi nào khung lớp cha, khi nào composition; (4) Mediator/Repository/Unit of Work: giảm phụ thuộc trực tiếp trong tầng nghiệp vụ, đánh đổi. Level: 1 mid, 2 senior, 1 lead.

Mỗi câu theo AGENTS.md mục 4 và 6: **Tóm tắt:** → cơ chế bên trong từng bước và VÌ SAO → code Java/SQL ngắn (≤ 30 dòng) có comment hoặc ~~~seq/~~~flow cho luồng nhiều bên → bảng trade-off / khi nào dùng → pitfall production → `### Ví dụ đời thực` có số liệu → `### Trả lời mẫu khi phỏng vấn` dài 150–220 từ (giọng nói tự nhiên của ứng viên Senior) → `> Senior tip:`; follow 2–3 câu. Level đa dạng theo yêu cầu từng task.

## Luật
- Đọc AGENTS.md trước (mục 4–6, 9, 10, 12, 16 tuỳ loại nội dung). **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ**; không lẫn chữ Trung/Nhật/Hàn.
- Trong nội dung đưa vào js/data: **không** dùng dấu huyền (backtick), **không** dùng chuỗi nội suy đô-la-mở-ngoặc của template literal; chỉ dùng markup AGENTS.md mục 5 (**đậm**, {{code}}, ###, bảng, ~~~java/sql/yaml/json/seq/flow).
- **Chỉ THÊM** nội dung mới vào đúng file Owns; không sửa mục đã có, không sửa file khác, không commit, không chạy git, không mở trình duyệt, không npm install.
- Trước khi viết: đọc nhanh nội dung hiện có của file/chủ đề để **không trùng ý** (qtool list/show, grep id + tiêu đề). Nếu ý được giao đã có, chọn góc gần nhất chưa có và ghi Notes.
- Kiến thức phải ĐÚNG: Java 17/21, Spring Boot 3.x và 4.x (ghi rõ phiên bản khi khác nhau), Hibernate 6/7, PostgreSQL 15+, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa API/flag/giá trị mặc định/số liệu; không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm chuẩn bị phỏng vấn Senior/Lead: giải thích từ gốc, từng bước, VÌ SAO, ví dụ cụ thể có số liệu khớp nhau.

## Nghiệm thu
`node --check js/data/q-patterns.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4720-auto-q-patterns-1.md` → `check-owned: OK`. KHÔNG commit.

Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi rõ id/nội dung đã thêm và các quyết định thay thế nếu có. KHÔNG commit.

## Notes

- Đã thêm 4 câu nối tiếp vào `js/data/q-patterns.js` (patterns hiện có 32 câu, không sửa câu cũ):
  - `patterns-029` (mid): Builder cho request/query nhiều optional — invariant chéo, defensive copy, so sánh telescoping constructor vs setter vs record/constructor, map lỗi validation sang HTTP 400, builder mutable không dùng chung; có `~~~flow` và code Java 17.
  - `patterns-030` (senior): Decorator cho pipeline tính phí (phí nền, khuyến mãi, trần phí, VAT) — tránh bùng nổ kế thừa 2^n, thứ tự bọc không giao hoán, BigDecimal/RoundingMode, phân biệt Decorator với Proxy/Spring AOP, khi nào không nên dùng; có `~~~seq` số liệu 5.000.000 đồng.
  - `patterns-031` (senior): Template Method vs Strategy — khung lớp cha vs composition, bảng so sánh, `~~~flow` cây quyết định, hai code block nhỏ, bẫy gọi overridable trong constructor và annotation trên method final; ví dụ 5 kênh thanh toán.
  - `patterns-032` (lead): Mediator + Repository + Unit of Work — kiến trúc use case là mediator/biên giao dịch, `~~~seq` tách tx DB khỏi lời gọi thanh toán, port/adapter, aggregate, JPA dirty checking/identity map, `@Transactional` proxy/self-invocation, OSIV, Little's Law và connection pool, idempotency/outbox; có bảng đánh đổi và ví dụ production.
- Quyết định: các góc này gần với patterns-013/014/017/024 đã có, nên tập trung vào phần chưa có (Builder cho search request + invariant + so sánh telescoping/setter; Decorator pipeline phí + phân biệt Proxy; Template Method vs Strategy theo tiêu chí chọn; bộ ba Mediator/Repository/Unit of Work trong tầng nghiệp vụ). Không gắn `seen` vì không có nguồn thật; `refs` dùng trang Refactoring.Guru, Martin Fowler eaaCatalog và Oracle records.
- Kiểm tra: `node --check js/data/q-patterns.js` OK; `node scripts/build-light-index.js` đã chạy; `node scripts/validate.js q-patterns.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4720-auto-q-patterns-1.md` → `check-owned: OK`. Lưu ý khi chạy `node scripts/validate.js` toàn bộ, có lỗi sẵn từ file khác đang được task khác sửa (`js/data/sdlc.js`: sdlc-014 thiếu answer/task và ký tự lạ ở dòng 12213), không thuộc phạm vi file này nên không sửa. Lần chạy `build-light-index.js` cũng sinh lại `js/data/index-light.js` theo yêu cầu nghiệm thu.

Reviewed-by: opencode (T4720R)
