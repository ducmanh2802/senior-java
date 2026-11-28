# T2895R — Fact-check nội dung mới của T2895

Status: DONE
Agent: opencode
Owns: `js/data/q-spring-data.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T2895 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

spring-117: `isJwtComplete()` nằm trong record `OAuth2Config` nhưng tham chiếu `publicKey` (thuộc `JwtConfig`) → lỗi biên dịch. Đã di chuyển `isJwtComplete()` vào record `JwtConfig`, giữ `isOAuth2Complete()` trong `OAuth2Config`. Không lỗi khác trong q-spring-data.js sau fix. validate.js → OK (các LỖI còn lại thuộc q-java.js, q-soft.js không liên quan).
