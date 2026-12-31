# T4756R — Fact-check nội dung mới của T4756

Status: DONE
Agent: opencode
Owns: `js/data/q-api.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4756 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Lỗi markup của nội dung T4756 mới (chỉ sửa file sở hữu `js/data/q-api.js`, không sửa nội dung có sẵn ở HEAD, không thêm/xoá câu hỏi):
- api-081, api-082, api-083, api-084: đoạn "Trả lời mẫu" bị dính ký tự rác `">` (dấu nháy đôi + dấu `>`) vào cuối do sai ghép chuỗi → đã xoá, đáp án kết thúc bằng dấu chấm.
- api-088: đoạn "Trả lời mẫu" kết thúc `."` + `">` và có dòng đơn lẻ `”` sau đó → đã sửa thành `.”` và xoá dòng rác.
- Nội dung câu thêm vào (monitor job queue depth/P99/duration, cleanup job TTL, resume chunk, set JVM/DB timezone UTC, breaking change mặc định, taxonomy type, timeout buffer + TTL retry window) đã xem xét: không có lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế ngược, số liệu vô căn cứ), không có chữ nước ngoài lẫn vào (thuật ngữ kỹ thuật giữ tiếng Anh theo quy ước).
- Không có lỗi kiến thức cần sửa ngoài markup trên.

node scripts/build-light-index.js → OK. node scripts/validate.js → OK — không có lỗi. node scripts/check-owned.js tasks/T4756R-review.md → OK.
