# T4658R — Fact-check nội dung mới của T4658

Status: DONE
Agent: opencode
Owns: `js/data/q-spring-data.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4658 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

spring-194: sửa sai mô tả @ConditionalOnClass — Spring kiểm tra class bằng tên qua ClassUtils.isPresent (nạp an toàn, lỗi bỏ qua), chỉ làm điều kiện không khớp, KHÔNG ném ClassNotFoundException; áp dụng được cả cấp class và phương thức @Bean. Các câu spring-188, 189, 190, 191, 192, 193, 195, 196 đã kiểm tra: đúng API (AutoConfiguration.imports, spring.autoconfigure.exclude, @SpringBootApplication(exclude), NoUniqueBeanDefinitionException, @Validated, @DurationUnit, ignoreUnknownFields, ApplicationContextRunner, @AutoConfigureBefore/After, Micrometer meter identity/cardinality, Timer/DistributionSummary/Counter, exemplar, MeterFilter), không có backtick hay ${ bên trong template literal, markup chuẩn. validate.js → OK, check-owned: OK.