# T3091R — Fact-check nội dung mới của T3091

Status: DONE
Agent: opencode
Owns: `js/data/quiz-spring.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3091 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Chạy `node scripts/validate.js` và `node scripts/build-light-index.js` → OK. 10 câu hỏi mới (qz-spring-963 đến qz-spring-972) đều đúng kỹ thuật:
- Self-invocation @Transactional/@Async bypass proxy
- @Transactional rollbackFor checked exception
- REQUIRES_NEW hành vi suspend + tạo mới
- Prototype scope tạo instance mới mỗi lần
- @Async cần public + qua proxy
- @ConditionalOnMissingBean: user bean ưu tiên, chỉ tạo khi chưa có
- @Profile chỉ tạo bean khi profile active
- Actuator bảo vệ bằng security + expose cần thiết
- private method không được intercept @Transactional
Không có lỗi markup, không có chữ nước ngoài, không có API/flag bịa.
