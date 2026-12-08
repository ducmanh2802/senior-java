# T3284R — Fact-check nội dung mới của T3284

Status: DONE
Agent: opencode
Owns: `js/data/quiz-gaps.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3284 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Không có lỗi. Validation passed. Reviewed all topics: SQL (PostgreSQL indexing, transactions, isolation levels), Testing (Mockito, JUnit 5, Spring Boot Test, Testcontainers), AI (RAG, prompt caching, hallucination, fine-tuning vs RAG), Kotlin (data classes, JPA, coroutines, sealed classes), Banking (ledger, double-entry, reconciliation, PCI-DSS, ISO 8583/20022, outbox pattern), Frontend/Vue 3 (reactivity, lifecycle, SSR, Suspense, CORS, Axios), Behavioral, English, DevOps, API. All technically accurate for Java 17/21, Spring Boot 3.x, PostgreSQL 15, Vue 3.
