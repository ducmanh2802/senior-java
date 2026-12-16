# T3829R — Fact-check nội dung mới của T3829

Status: DONE
Agent: opencode
Owns: `js/data/q-spring-data.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3829 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Không có lỗi. 7 hunk mới trong `js/data/q-spring-data.js` đều là bổ sung pitfall/mẹo vào đáp án phỏng vấn (observability cardinality, @ConfigurationProperties, stereotype annotation, nạp cấu hình, self-invocation, prototype→singleton). Kiểm tra kỹ thuật: tag user_id gây Prometheus OOM, publishPercentiles thay vì histogram, thiếu minimumExpectedValue bucket thô, record + @Validated config, @Repository → PersistenceExceptionTranslationPostProcessor, SPRING_PROFILES_ACTIVE system property ưu tiên hơn env OS, self-invocation bỏ qua proxy, prototype không có @PreDestroy — toàn bộ đúng Spring Boot 3.x / Micrometer / Hibernate 6. Không có lỗi markup, không có `${`/backtick gãy template literal, không có chữ nước ngoài lẫn vào (thuật ngữ kỹ thuật giữ nguyên tiếng Anh). Không sửa nội dung đã ở HEAD, không thêm/xoá mục.
validate.js → OK. check-owned.js → OK.
