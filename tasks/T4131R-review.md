# T4131R — Fact-check nội dung mới của T4131

Status: DONE
Agent: opencode
Owns: `js/data/q-scenario.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4131 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Review diff T4131 trong js/data/q-scenario.js (scenario-106, 107, 109, 110):
- scenario-106: không lỗi (bổ sung hỏi intent nghiệp vụ + gửi tóm tắt văn bản)
- scenario-107: không lỗi (gỡ mục trùng, bổ sung ví dụ trace log/DB quy tắc ẩn)
- scenario-109: không lỗi (bổ sung rollout bậc đoạn 1%→100%, kill switch, default value local)
- scenario-110: không lỗi (bổ sung giới hạn theo hành vi, 429/Retry-After, backoff, tránh retry storm)

Không có lỗi kỹ thuật, markup hợp lệ (không backtick, không `${`), không lẫn chữ nước ngoài → không cần sửa.
