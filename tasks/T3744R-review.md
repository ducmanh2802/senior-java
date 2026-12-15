# T3744R — Fact-check nội dung mới của T3744

Status: DONE
Agent: opencode
Owns: `js/data/q-spring-data.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3744 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- Không có lỗi kỹ thuật, markup hay ký tự nước ngoài trong 4 câu hỏi mới (spring-130 đến spring-133).
- spring-130: Testcontainers @ServiceConnection (Boot 3.1), spring-boot-testcontainers + TestApplication + tc: URL (Boot 3.2), shared container với .withReuse(true), forkCount=1 cho parallel an toàn, Ryuk cleanup — tất cả chính xác.
- spring-131: @WebMvcTest + @WithMockUser + jwt() post-processor (Security 6.1/Boot 3.1), MockMvc vs WebTestClient vs TestRestTemplate, @PreAuthorize test với @Import SpEL bean — chính xác.
- spring-132: Spring Batch 5 JobRepository/JobInstance/JobExecution/StepExecution/ExecutionContext, restart, skip/retry policy, JobBuilder/StepBuilder constructor inject JobRepository (bỏ Factory) — chính xác.
- spring-133: Multi-threaded step (thread-safe reader yêu cầu), partitioning local/remote, remote chunking, Kubernetes Job vs scheduler — chính xác.
- Validation: node scripts/validate.js → "OK — không có lỗi."
