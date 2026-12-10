# T3448R — Fact-check nội dung mới của T3448

Status: DONE
Agent: opencode
Owns: `js/data/q-spring-data.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3448 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Đã review 3 câu hỏi mới (jpa-112, jpa-113, jpa-114):
- jpa-112: Batch insert 1M đơn hàng — cơ chế batching, IDENTITY vs SEQUENCE+pooled optimizer, cấu hình Hibernate 6 (batch_size, order_inserts, batch_versioned_data), flush/clear, rewriteBatchedStatements, generate_statistics, StatelessSession. Toàn bộ chính xác.
- jpa-113: DTO vs Entity cho màn hình danh sách — constructor expression, interface projection (closed vs open), native query, Page vs Slice vs keyset pagination, EntityGraph không áp dụng cho DTO, N+1/LazyInitializationException, OSIV. Toàn bộ chính xác.
- jpa-114: Second-level cache — 4 chiến lược CacheConcurrencyStrategy, query cache invalidation, provider phân tán vs cục bộ, region separation, cache lazy entity, TTL, Spring Cache vs Hibernate L2, khung 3 câu hỏi trước khi bật cache. Toàn bộ chính xác.
Không phát hiện lỗi kỹ thuật, lỗi markup, hay từ ngữ nước ngoài. Validate OK.
