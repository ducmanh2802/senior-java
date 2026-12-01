# T3067R — Fact-check nội dung mới của T3067

Status: DONE
Agent: opencode
Owns: `js/data/q-spring-data.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3067 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Đã fact-check 4 câu mới (spring-132..135) của T3067. Sửa các lỗi kỹ thuật sau (không đổi văn phong/bố cục/độ dài, không thêm/bớt mục):

- **spring-132**: key ExecutionContext của FlatFileItemReader bị bịa là `current.row` (4 chỗ) → sửa thành `current.count` (đúng key `read.count`/`current.count` mà reader lưu để restart).
- **spring-134**:
  - Import sai package `org.springframework.modulith.docs.NamedInterface` → `org.springframework.modulith.NamedInterface` (đúng vị trí annotation).
  - Mô tả sai cơ chế named interface: "package tên api/spi tự được coi là named interface" (sai — mặc định chỉ base package là API) → sửa thành đặt `@NamedInterface` trên `package-info.java`; class-level chỉ gồm type được annotate (kèm type liên quan do `propagate=true`).
- **spring-135**:
  - Class/flag bịa `EventPublicationPublisher`, `@Scheduled(fixedDelay = 5000)`, `spring.modulith.events.retry.*`, `spring.modulith.events.publishing.enabled/batch-size/fixed-delay` → sửa đúng: republish chạy lúc khởi động qua `PersistentApplicationEventMulticaster` (bật bằng `spring.modulith.events.republish-outstanding-events-on-restart`), resubmit định kỳ do người dùng tự viết `@Scheduled` + `IncompleteEventPublications`; retry khai báo bằng `@RetryableApplicationModuleListener`.
  - Schema `event_publication`: `serialized_event BYTEA` (comment "Jackson default") → `TEXT` (Jackson JSON, đúng schema PostgreSQL mặc định).
  - Method bịa `EventPublicationRepository.publishEvent` → `save(...)`.

Nghiệm thu: `node scripts/validate.js` không báo lỗi nào ở `q-spring-data.js` (file của task). LỖI còn lại của validate nằm ở `js/data/q-concurrency-jvm.js` (concurrency-109/110) — thuộc task T3063 đang chạy, KHÔNG thuộc quyền sở hữu của T3067R nên không sửa (AGENTS mục 3). `node --check js/data/q-spring-data.js` → OK.
