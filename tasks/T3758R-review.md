# T3758R — Fact-check nội dung mới của T3758

Status: DONE
Agent: opencode
Owns: `js/data/q-spring-data.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3758 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Đã fact-check 3 câu mới (jpa-115, jpa-116, jpa-117) theo Hibernate 6 / Spring Boot 3.x / PostgreSQL 15 và sửa trực tiếp các lỗi kỹ thuật sau (không sửa nội dung đã có ở HEAD, không đổi văn phong/bố cục, không thêm/xoá mục):

- **jpa-115**: (1) Bỏ khẳng định Hibernate sinh SQL `SELECT *` — thực tế Hibernate chọn tất cả cột đã ánh xạ bằng danh sách cột tường minh. (2) Bỏ API bịa `entityManager.save(dto)` và cách nói "save DTO không ghi gì": persist/merge DTO ném `IllegalArgumentException` vì DTO không phải entity, `repository.save()` của Spring Data chỉ nhận đúng kiểu entity. (3) Sửa câu tự mâu thuẫn về lazy: DTO constructor chứa sẵn giá trị đã chọn nên không có quan hệ lazy, getter không phát sinh truy vấn ngoài transaction. (4) Sửa pitfall interface projection: closed projection (kể cả trên derived query) vẫn được tối ưu chỉ SELECT cột của projection; chỉ open projection dùng `@Value`/SpEL mới nạp toàn bộ entity. (5) Bỏ gợi ý "cho record field giá trị mặc định" (record không có default field) → chuẩn hoá null trong compact constructor / COALESCE.
- **jpa-116**: (1) Logger batch của Hibernate 6 là `org.hibernate.orm.jdbc.batch` ở TRACE với log dạng "Executing JDBC batch (n/tổng)"; sửa `org.hibernate.jdbc=TRACE` và thông điệp Hibernate 5 "Executing batch size: 1" ở mục chứng minh batching và ví dụ đời thực. (2) `batch_size` quá lớn giữ tham số của cả batch trong bộ nhớ (không phải "nhiều statement đã prepare").
- **jpa-117**: (1) Bổ sung `hibernate.cache.use_query_cache=true` (mặc định false) vào cấu hình và ghi rõ phải bật trước khi đánh dấu query cacheable — thiếu flag này query cache không hoạt động. (2) Thu hẹp khẳng định tóm tắt/lời mẫu: query cache bị invalidate bởi ghi qua Hibernate (ghi bằng native SQL/JDBC/service khác không tự invalidate, như chính phần sau đã nêu). (3) Sửa lỗi chữ "Nghi cập nhật" thành "Khi cập nhật" ở mục Native SQL/JDBC (câu bị cụt nghĩa).

Đã chạy `node scripts/validate.js` → `OK — không có lỗi.` và `node scripts/check-owned.js tasks/T3758R-review.md` → `check-owned: OK`. Validate còn cảnh báo cũ `related-index.js`/`search-index.js` (file sinh tự động ngoài quyền sở hữu của task này) — đề xuất integrator chạy `node scripts/build-related-index.js` và `node scripts/build-search-index.js` khi tích hợp.
