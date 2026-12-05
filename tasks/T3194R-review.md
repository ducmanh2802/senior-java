# T3194R — Fact-check nội dung mới của T3194

Status: DONE
Agent: opencode
Owns: `js/data/q-scenario.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3194 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Review toàn bộ diff T3194 trên js/data/q-scenario.js (6 hunk: scenario-138, 139, 141, 142 thêm mục "Trả lời mẫu khi phỏng vấn"; scenario-143, 144 chuyển chữ không dấu thành có dấu + sửa lỗi gõ).
Kết quả:
- scenario-138 (CPU 100%/busy spin/jstack): kỹ thuật đúng (top -H -p PID → hex → jstack nid; BlockingQueue.poll(timeout)/ReentrantLock.await()), markup sạch, không có lỗi.
- scenario-139 (Prometheus cardinality): kỹ thuật đúng (loại label user_id cao cardinality, giữ endpoint/method/status, theo dõi qua log+trace_id/Loki-ELK), markup sạch, không có lỗi.
- scenario-141 (parallelStream/ForkJoinPool): kỹ thuật đúng (không dùng parallelStream trong request HTTP; stream tuần tự / pool riêng(4) / job nền), markup sạch, không có lỗi.
- scenario-142 (read replica/read-your-writes): kỹ thuật đúng (ghi primary, đọc primary 5s sau ghi, dữ liệu tiền tệ luôn primary; TTL 5s nhất quán với mã mẫu 5000ms), markup sạch, không có lỗi.
- scenario-143 (virtual threads pinning): đã chuyển có dấu, kỹ thuật đúng, không có lỗi.
- scenario-144 (ReDoS/regex): đã chuyển có dấu + sửa lỗi gõ (thánh→tránh, o o→ở, ->→>, tau→chính xác), kỹ thuật đúng, không có lỗi.
Không có lỗi kiến thức, markup hay chữ nước ngoài cần sửa.
node --check: OK. node scripts/validate.js: không lỗi nào thuộc scenario (lỗi devops-XXX và index-light cũ do task khác thêm lesson-frontend/lab-incident, không liên quan q-scenario.js; T3194 không thêm câu hỏi mới nên không cần build-light-index).
