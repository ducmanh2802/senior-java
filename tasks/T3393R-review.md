# T3393R — Fact-check nội dung mới của T3393

Status: CANCELLED
Agent: opencode
Owns: `js/data/q-spring-data.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3393 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- spring-146:
  - {{@ConditionalOnMissingBean}} mặc định xét type (không phải type+name): bean cùng type bất kể tên đã chặn auto-config → sửa lại Pitfall (bản gốc nói nhầm "bean khác tên → duplicate").
  - @Bean RequestIdFilter chỉ khai báo bean, không đăng ký filter → đổi thành FilterRegistrationBean<> + addUrlPatterns("/*").
  - Giữ {{@AutoConfiguration}} theo quy ước của file (cùng HEAD; quy tắc không động nội dung cũ).
- spring-147:
  - Boot 3.x tự constructor-bind record, không cần {{@ConstructorBinding}} (Boot 2.2–3.0 cần chú thích); thiếu thì bean không nạp.
  - Validation chạy khi bean {{@ConfigurationProperties}} khởi tạo, giá trị default cũng bị validate → sửa pitfall sai "validator có thể không chạy".
- spring-148:
  - Bỏ khẳng định phiên bản Prometheus 2.26+ / Micrometer 1.7+ cho exemplar (không chắc chắn).
  - Timer.record(Duration) không biên dịch → record(duration.toMillis(), java.util.concurrent.TimeUnit.MILLISECONDS).
- node --check js/data/q-spring-data.js OK. validate.js không báo lỗi cho q-spring-data.js (spring-146/147/148 đã có trong index-light.js dòng 861–863).
- Không chạy được node scripts/build-light-index.js: labs-review.js (file của agent khác, đã sửa trong worktree, bản HEAD không lỗi) làm build crash; validate.js còn báo lỗi labs-review.js và q-java.js của agent khác — không sửa được theo quy tắc chỉ sửa file sở hữu.
Status: DONE

- 2026-12-08T22:47 pipeline-doctor: huỷ review treo (task gốc đã commit / Verify-failed / không còn), vì nó chặn commit của các task khác cùng file.
