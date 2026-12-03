# T3185R — Fact-check nội dung mới của T3185

Status: DONE
Agent: opencode
Owns: `js/data/q-java.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3185 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Đã review 10 câu hỏi mới từ T3185 (modern-069 đến modern-073, core-070 đến core-074):
- modern-069: Record pattern + pattern matching switch + sealed (JEP 440/441) - đúng kỹ thuật
- modern-070: Virtual thread (JEP 444), pinning, ThreadLocal, ScopedValue, Semaphore - đúng kỹ thuật
- modern-071: Java 11→21 + Spring Boot 3 migration: strong encapsulation, jakarta, Hibernate 6, Nashorn, jdeps/jdeprscan, --release, canary - đúng kỹ thuật
- modern-072: Preview features: String templates rút (JEP 459), StructuredTaskScope/ScopedValue preview, --enable-preview - đúng kỹ thuật
- modern-073: G1 vs ZGC generational (JEP 474/490), allocation stall, benchmark - đúng kỹ thuật
- core-070: BigDecimal tiền tệ, ROUND_HALF_UP vs ROUND_HALF_EVEN, scale, DECIMAL DB - đúng kỹ thuật
- core-071: Immutable object, defensive copy, Record cần defensive copy cho List - đúng kỹ thuật
- core-072: String pool, intern(), native memory string table, G1 string deduplication - đúng kỹ thuật
- core-073: Checked/unchecked, wrap exception with cause, custom RuntimeException, không swallow, không catch Exception - đúng kỹ thuật
- core-074: JPA entity equals/hashCode: không dùng ID (null transient), không dùng lazy field, dùng business key, hashCode ổn định - đúng kỹ thuật

Không phát hiện lỗi kiến thức nào. Validation OK.
