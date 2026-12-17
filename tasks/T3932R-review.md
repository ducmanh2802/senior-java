# T3932R — Fact-check nội dung mới của T3932

Status: DONE
Agent: opencode
Owns: `js/data/quiz-spring.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3932 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Reviewed 10 câu hỏi mới (qz-spring-104 → qz-spring-113, lines ~16791–17226): prototype-into-singleton, @Async self-invocation, ThreadPoolTaskExecutor+CallerRunsPolicy, Propagation.NESTED, @ConditionalOnClass, @ConditionalOnProperty/matchIfMissing, profile groups, Actuator health/heapdump defaults, Actuator separate port + Security, @Transactional exception swallowed. Tất cả đúng kỹ thuật (Spring Boot 3.x), không có lỗi API/flag/markup. validate.js → OK. Không cần sửa.