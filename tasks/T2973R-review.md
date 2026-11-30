# T2973R — Fact-check nội dung mới của T2973

Status: DONE
Agent: opencode
Owns: `js/data/q-english.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T2973 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Đã review 4 câu hỏi mới (english-279 đến english-282):
- english-279: HashMap internal — spread function, TREEIFY_THRESHOLD=8, MIN_TREEIFY_CAPACITY=64, UNTREEIFY_THRESHOLD=6, load factor 0.75, Java 8 tail insertion, red-black tree, Java 7 resize loop — tất cả đúng kỹ thuật.
- english-280: Kiến trúc cho stakeholder — câu hỏi giao tiếp, kiến trúc mô tả hợp lý, số liệu 400 req/s, p99 180ms, 2 AZs phù hợp.
- english-281: Deployment làm hỏng production — quy trình incident response chuẩn, ví dụ 12k giao dịch lỗi, rollback 4 phút, replay Kafka, canary 1% 10 phút — hợp lý.
- english-282: Cải thiện hiệu năng STAR — N+1 Hibernate, @EntityGraph giảm 101→2 query, composite index (user_id, created_at), Redis cache TTL 5 phút, p99 2.4s→180ms, CPU 85%→30% — đúng kỹ thuật.

Không phát hiện lỗi kiến thức, lỗi markup, hay chữ nước ngoài lẫn vào. `node scripts/validate.js` OK (không lỗi ở q-english.js). Không cần sửa file dữ liệu.
