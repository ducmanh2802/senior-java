# T2964R — Fact-check nội dung mới của T2964

Status: DONE
Agent: opencode
Owns: `js/data/q-spring-data.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T2964 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Đã fact-check 3 câu mới (spring-122/123/124) và sửa các lỗi kiến thức sau (chỉ sửa lỗi đúng/sai, không đổi văn phong/bố cục):

- **spring-124**: API Observation bị bịa. `Observation.createNotStarted(name, convention -> convention.addLowCardinality(...)/addHighCardinality(...), registry)` không tồn tại — API thật là `createNotStarted(name, registry).lowCardinalityKeyValue(k,v).highCardinalityKeyValue(k,v).observe(...)`. Đã viết lại code + comment metric name.
- **spring-124**: danh sách metric "tự sinh" sai. Observation `domain.operation` chỉ sinh Timer `domain.operation`, LongTaskTimer `domain.operation.active`, Counter `domain.operation.<event>` và tag `error` — KHÔNG có `.latency`/`.duration`/`.error` như bản free viết. Đã sửa lại cho đúng.
- **spring-124**: `TraceContext.current().getTraceId()` là API bịa → đổi thành `tracer.currentSpan().context().traceId()` (Micrometer Tracing thật).
- **spring-124**: artifact `spring-boot-starter-observation` không tồn tại → đổi thành `spring-boot-starter-actuator` (đã verify trên Maven Central; actuator mới kéo micrometer-observation + tracing).
- **spring-124**: pitfall & câu trả lời mẫu còn dùng `addLowCardinality`/`addHighCardinality` → đổi sang `lowCardinalityKeyValue`/`highCardinalityKeyValue`; sửa `domain.operation.latency` → `domain.operation`.
- **spring-123**: nói "List không có cú pháp chuẩn qua env var (chỉ bind single value)" là SAI — Spring Boot bind list qua env var đánh index `MY_LIST_0`, `MY_LIST_1` (docs 3.x). Đã sửa.
- **spring-123**: "Generic type erasure làm `List<TopicConfig>` bind thành `List<Map>`" là hiểu sai — binder đọc generic khai báo trên property (ResolvableType) nên không bị erasure; chỉ JSON/Map trung gian thiếu kiểu mới cần record/`JsonDeserializer`. Đã sửa.
- **spring-122**: sửa typo "tù chọn" → "tùy chọn". Nội dung starter (AutoConfiguration.imports, @ConditionalOnMissingBean/Class/Property, configuration-processor) đúng, không sửa.

Nghiệm thu: `node --check js/data/q-spring-data.js` OK; `node scripts/validate.js` không báo lỗi nào ở `q-spring-data.js`. (Các LỖI còn lại của validate nằm ở file khác — quiz-autotest.js, lessons-modern.js, lessons-testing.js, lessons-banking.js, undefined.js — không thuộc quyền sở hữu của task này nên không sửa theo luật 3 AGENTS.md.)
