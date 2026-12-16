# T3835R — Fact-check nội dung mới của T3835

Status: DONE
Agent: opencode
Owns: `js/data/quiz-spring.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3835 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Đã review 10 câu hỏi trắc nghiệm mới (qz-db-961 đến qz-db-970) về PostgreSQL. Tất cả đều **đúng kỹ thuật**, không có lỗi kiến thức, không có lỗi markup, không có ký tự nước ngoài lẫn vào.

Chi tiết 10 câu hỏi:
- qz-db-961: SSI predicate lock & serialization failure (SQLSTATE 40001) khi INSERT làm thay đổi tập đọc
- qz-db-962: VACUUM thường chỉ đánh dấu FSM, không trả không gian OS; VACUUM FULL mới rewrite
- qz-db-963: GIN fastupdate pending list làm planner bỏ qua index nếu pending list lớn hoặc stats cũ
- qz-db-964: BRIN min/max per range; correlation cao giúp prune, correlation thấp/query nhiều range thì kém hiệu quả
- qz-db-965: Partial covering index (WHERE + INCLUDE) tối ưu cho query lọc trạng thái hiếm
- qz-db-966: pg_advisory_lock session-level tự giải phóng khi session chết; transaction-level an toàn hơn
- qz-db-967: PgBouncer transaction pooling: phải tắt prepared statement cache, không dùng session-scoped state
- qz-db-968: FOR NO KEY UPDATE cho phép nhiều holder; FOR UPDATE chặn FOR NO KEY UPDATE
- qz-db-969: Streaming replication conflict do vacuum cleanup; hot_standby_feedback=on giảm cancel
- qz-db-970: ALTER COLUMN TYPE thay đổi OID kiểu → invalidate server-side prepared statement; cần DISCARD PLANS hoặc restart pool

Chạy `node scripts/validate.js` → OK. Chạy `node scripts/check-owned.js tasks/T3835R-review.md` → OK.
