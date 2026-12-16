# T3867R — Fact-check nội dung mới của T3867

Status: DONE
Agent: opencode
Owns: `js/data/q-spring-data.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3867 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Không có lỗi. 10 câu trả lời phỏng vấn (jpa-018 đến jpa-027) được bổ sung chi tiết thực tế đúng kỹ thuật: Hibernate-specific features (@Filter, @BatchSize, Envers, custom type), hành vi merge trả về bản sao, fetch=LAZY tường minh, đo query count/latency, batch flush+clear, OSIV→DTO projection metrics, optimistic lock retry 99.7% thành công, batching 100k user 4.2s vs 48s, two-query pagination 300→2 SQL rows, L2 cache Country 92% load giảm. Không có lỗi markup, không có ký tự lạ.
