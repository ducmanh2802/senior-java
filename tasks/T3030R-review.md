# T3030R — Fact-check nội dung mới của T3030

Status: DONE
Agent: opencode
Owns: `js/data/lessons-design.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3030 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Nội dung mới của T3030 chủ yếu là các sơ đồ `~~~flow` thay cho ASCII cũ (các bài rate limiter, LRU, consistent hashing, circuit breaker, sharding, quorum, strategy/factory, pricing pipeline, payment lifecycle, saga, outbox/inbox). Nội dung kỹ thuật của các sơ đồ và câu chữ đi kèm ĐÚNG, không có API/flag bịa, không có số liệu sai.

Lỗi cú pháp `~~~flow` đã sửa (bài `lesson-design` về Circuit Breaker — sơ đồ "Luồng xử lý một request"):
- Node `reject` bị khai báo 2 nhãn khác nhau ("Từ chối ngay (fail-fast)" và "Từ chối/fallback") → thống nhất còn 1 nhãn "Từ chối / fallback".
- Node `call` bị khai báo 2 nhãn khác nhau ("Cho 1 probe đi" và "Gọi dependency") → giữ 1 nhãn, nhãn còn lại đưa xuống dạng text trên cạnh.
- Sơ đồ có 17 node (vượt trần 16) → gộp node `half2` vào node `half` (dùng lại node "HALF_OPEN: probeUsed?"), còn 16 node.

Sau khi sửa: cả 15 sơ đồ `~~~flow` trong file parse OK; `node --check js/data/lessons-design.js` OK; `node scripts/validate.js` không còn lỗi cho `lessons-design.js`; `node scripts/test-lessons.js` các bài design pass (2 lỗi còn lại thuộc `lesson-microservices-037/038`, không thuộc file này). Không sửa nội dung đã có ở HEAD, không thêm/xoá mục.
