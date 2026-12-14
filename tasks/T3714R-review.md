# T3714R — Fact-check nội dung mới của T3714

Status: DONE
Agent: opencode
Owns: `js/data/labs-review.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3714 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

validate.js → OK (labs-review.js không bị báo lỗi); check-owned: OK. Đã fact-check toàn bộ 11 lab mới (lab-review-001..011): self-invocation @Transactional, lost update, IDOR, idempotency, BigDecimal.equals/Long==, ShedLock+@Async, Flyway expand→migrate→contract, JWT/MD5/BCrypt/CORS, findAll OOM, CSV injection, MAXRAMPercentage, liveness/readiness probe, flash-sale atomic update, cache key/serializer/eviction, đối soát batch/múi giờ/BigDecimal — toàn bộ kiến thức đúng, không có API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ, lỗi markup hay chữ nước ngoài. Không cần sửa nội dung.
