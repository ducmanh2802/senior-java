# T4040R — Fact-check nội dung mới của T4040

Status: DONE
Agent: opencode
Owns: `js/data/quiz-spring.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4040 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Reviewed nội dung mới của T4040 trong `js/data/quiz-spring.js`: 10 câu trắc nghiệm JPA mới (qz-jpa-931 .. qz-jpa-940), tiếp sau qz-jpa-930 của HEAD.

Kết quả fact-check (Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15): tất cả 10 câu đúng kỹ thuật, không cần sửa:
- qz-jpa-931: flush lỗi ràng buộc unique → transaction đánh dấu rollback-only; commit ném UnexpectedRollbackException, không ghi gì (cắm lỗi trong method không hủy cờ rollback-only).
- qz-jpa-932: save() entity detached (id non-null) → SimpleJpaRepository gọi merge, Hibernate load row + copy trạng thái + UPDATE, trả instance managed mới, instance gốc vẫn detached.
- qz-jpa-933: entityManager.clear() detach toàn bộ; sửa list.get(0) sau clear không sinh UPDATE; commit thành công nhưng thay đổi mất.
- qz-jpa-934: OSIV giữ EntityManager mở toàn bộ request (lazy sau service thường không ném LazyInitializationException) và có thể giữ connection pool; không tạo một transaction duy nhất, không tắt lazy loading, không bắt buộc readOnly.
- qz-jpa-935: collection lazy đã khởi tạo (size()/lặp) trong transaction thì sau commit vẫn dùng được, là snapshot; sửa detached collection không ghi DB.
- qz-jpa-936: 100 Order, batch_fetch_size=25, 100 khách khác nhau → 1 câu load Order + 4 lô customer = 5 SELECT.
- qz-jpa-937: join fetch to-one (customer) thường không nhân dòng Order; join fetch to-many (items) nhân dòng theo số item, gây vấn đề phân trang LIMIT/OFFSET; DISTINCT không khắc phục hoàn toàn paging.
- qz-jpa-938: bulk @Modifying delete bypass cascade/orphanRemoval; phụ thuộc FK/ON DELETE CASCADE của DB, items có thể bị khóa bởi FK hoặc còn sót orphan.
- qz-jpa-939: bulk JPQL update không kiểm tra/tăng @Version; T2 có thể ghi đè T1. Cần thêm AND version = :expectedVersion và SET version = version + 1, hoặc cập nhật bằng entity managed.
- qz-jpa-940: equals/hashCode dùng field mutable updatedAt → hashCode đổi, HashMap tra theo bucket mới, entry ở bucket cũ không tìm được (lỗi contract key mutable).

Không có lỗi markup (không backtick, không `${`, dùng đúng {{ }}, ###, -, >), không có chữ nước ngoài lẫn vào, id duy nhất tăng dần, multi answer khớp "(Chọn 2)".

node --check js/data/quiz-spring.js: OK. node scripts/validate.js: không báo lỗi cho quiz-spring.js. Lỗi validate.js còn lại là labs-thread-test.js (file lạ chưa theo dõi, không thuộc task này, khai báo trong data-manifest.js là quyền integrator) — đã bỏ qua theo quy sở hữu, không sửa.
