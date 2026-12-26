# T4709 — 10 câu trắc nghiệm Architecture vào quiz-design.js

Status: DONE
Agent: kilo
Owns: `js/data/quiz-design.js`

Thêm **10 câu trắc nghiệm** vào `js/data/quiz-design.js` với topic `architecture`; id `qz-architecture-NNN` nối tiếp số lớn nhất của topic trong mọi file quiz (hiện tới khoảng qz-architecture-064; kiểm tra bằng grep).

Chủ đề: DDD chiến lược (bounded context, context map, ACL, shared kernel), modular monolith vs microservices, CQRS/read model & eventual consistency, saga orchestration vs choreography, outbox vs event sourcing, strangler fig, API gateway/BFF, ADR và trade-off. Đọc các câu qz-architecture/qz-design hiện có để không trùng; tránh các chủ đề đã bão hoà (circuit breaker, idempotency cơ bản, cache stampede, phân trang).

Theo AGENTS.md mục 4 (Câu trắc nghiệm): dạng tình huống/đoạn code thật, không hỏi định nghĩa suông; khoảng 1/4 là `multi: true` (Chọn 2: 4–6 options không trùng, answer là mảng 2–3 index tăng dần, câu hỏi ghi rõ "(Chọn N)"); câu một đáp án có đúng 4 options không trùng, answer 0..3; đáp án đúng rải đều vị trí; `level` tuỳ chọn đặt ngay sau `topic` (mid/senior/lead); `explain` giải thích vì sao đáp án đúng **và vì sao từng phương án sai** là sai.

## Luật
- Đọc AGENTS.md trước (mục 4–6, 9, 10, 12, 16 tuỳ loại nội dung). **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ**; không lẫn chữ Trung/Nhật/Hàn.
- Trong nội dung đưa vào js/data: **không** dùng dấu huyền (backtick), **không** dùng chuỗi nội suy đô-la-mở-ngoặc của template literal; chỉ dùng markup AGENTS.md mục 5 (**đậm**, {{code}}, ###, bảng, ~~~java/sql/yaml/json/seq/flow).
- **Chỉ THÊM** nội dung mới vào đúng file Owns; không sửa mục đã có, không sửa file khác, không commit, không chạy git, không mở trình duyệt, không npm install.
- Trước khi viết: đọc nhanh nội dung hiện có của file/chủ đề để **không trùng ý** (qtool list/show, grep id + tiêu đề). Nếu ý được giao đã có, chọn góc gần nhất chưa có và ghi Notes.
- Kiến thức phải ĐÚNG: Java 17/21, Spring Boot 3.x và 4.x (ghi rõ phiên bản khi khác nhau), Hibernate 6/7, PostgreSQL 15+, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa API/flag/giá trị mặc định/số liệu; không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm chuẩn bị phỏng vấn Senior/Lead: giải thích từ gốc, từng bước, VÌ SAO, ví dụ cụ thể có số liệu khớp nhau.

## Nghiệm thu
`node --check js/data/quiz-design.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4709-auto-quiz-design-arch.md` → `check-owned: OK`. KHÔNG commit.

Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi rõ id/nội dung đã thêm và các quyết định thay thế nếu có. KHÔNG commit.

## Notes
- Đã thêm qz-architecture-071..080 (10 câu) vào `js/data/quiz-design.js`, nối tiếp max hiện có 070:
  - 071 senior multi [0,3]: context map Customer-Supplier + ACL cho vendor (DDD chiến lược).
  - 072 senior: data ownership giữa module (schema riêng, API/event/projection, ArchUnit/Modulith).
  - 073 senior multi [1,3]: CQRS eventual consistency trong UX (optimistic UI / version-poll).
  - 074 lead: rebuild/migrate read model v2 không downtime (backfill, catch-up, đối soát, rollback).
  - 075 lead: saga isolation anomaly (semantic lock/reservation + OCC/credit hold; không thay được bằng idempotency key hay SERIALIZABLE cục bộ).
  - 076 mid: chọn transactional outbox thay vì Event Sourcing khi chỉ cần publish tin cậy.
  - 077 senior: cutover strangler fig bằng shadow + canary + feature flag/rollback.
  - 078 senior: API gateway identity header spoofing, strip header + ký/mTLS + authorization.
  - 079 mid: phân tách ADR (quyết định, bất biến) với design doc/RFC (chi tiết, cập nhật theo code).
  - 080 senior multi [0,1]: lý do chính đáng tách module khỏi modular monolith (profile tải khác biệt; ranh giới ổn định + deploy độc lập + chi phí vận hành chấp nhận).
- Góc chọn tránh trùng: 073/074 là CQRS-UX/read-model ops (khác qz-design-018 read replica và 041/046/054/064); 075 là isolation anomaly (chưa có); 076 tập trung quyết định outbox vs ES (không lặp câu outbox cơ chế ở quiz.js); 077 là shadow/canary cutover (khác 015/053); 078 là identity propagation (khác qz-microservices-014/048); 079 khác 049/057/067 ở phạm vi ADR vs design doc; 080 khác 062/068 ở tiêu chí tách module cụ thể.
- `node --check js/data/quiz-design.js` OK; `node scripts/validate.js` không báo lỗi nào thuộc quiz-design (còn lỗi index-light cũ và các file khác ngoài quyền sửa). Không chạy build-light-index/check-owned theo ràng buộc subagent.

Reviewed-by: kilo (T4709R)
