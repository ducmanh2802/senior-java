# T3177R — Fact-check nội dung mới của T3177

Status: DONE
Agent: opencode
Owns: `js/data/q-concurrency-jvm.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3177 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Không có lỗi. Các section "Trả lời mẫu khi phỏng vấn" mới thêm vào các câu hỏi concurrency-007, concurrency-008, concurrency-009, concurrency-010, concurrency-011, jvm-001 (GC), jvm-007 (ClassLoader), jvm-00X (Object layout), jvm-00X (JVM/JRE/JDK), jvm-00X (JMM/happens-before), jvm-00X (ForkJoinPool), jvm-00X (G1 vs ZGC), jvm-00X (JIT warm-up), AQS đều chính xác kỹ thuật theo Java 17/21/24/25: pinning fix JDK 24 (JEP 491), ScopedValue JDK 25 (JEP 506), compact object headers JDK 25 (JEP 450), compressed oops 32GB threshold, virtual thread scheduler pool riêng, v.v. Validate OK.
