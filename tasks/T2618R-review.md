# T2618R — Fact-check nội dung mới của T2618

Status: DONE
Agent: opencode
Owns: `js/data/labs-incident.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T2618 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Reviewed js/data/labs-incident.js (new labs lab-incident-064 Kafka consumer lag, lab-incident-065 Redis OOM; minor wording edits in lab-incident-062/063 rubric/answer).
- Không có lỗi kỹ thuật: cơ chế Kafka poll()/max.poll.interval.ms/rebalance và Redis volatile-lru (chỉ evict key có TTL) đúng; con số, default, API (Lettuce set/expire, SCAN, PTTL, CONFIG SET) đúng.
- Không có lỗi markup (không backtick, không ${) trong template literal; node --check OK.
- validate.js không báo lỗi nào cho labs-incident.js (các lỗi khác: q-aws.js, lessons-*.js, path.js là lỗi có sẵn của file không sở hữu, không sửa được theo luật 3).
- build-light-index.js không chạy được do lỗi cú pháp có sẵn trong q-aws.js (không phải file sở hữu).
- check-owned: OK (js/data/labs-incident.js).
