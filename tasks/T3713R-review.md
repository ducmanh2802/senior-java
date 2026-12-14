# T3713R — Fact-check nội dung mới của T3713

Status: DONE
Agent: opencode
Owns: `js/data/sd-problems.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3713 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

sd-110: `~~~seq` "Chấm điểm tín dụng (sync path)" khai báo 7 actors (Client, Scoring API, Data collector, Feature store, Rules engine, ML model, Audit) vượt giới hạn 2–6 của parseSeq → validate lỗi. Sửa: xóa actor "Audit" (đường dẫn async), bước `Scoring API -> Audit: ghi audit (async)` đổi thành `note Scoring API: ghi audit (async)`. Không lỗi kỹ thuật khác trong sd-110/sd-111 (số liệu, API, cơ chế OK theo Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x); không chỉnh văn phong, không thêm/xoá mục, không sửa nội dung HEAD.
