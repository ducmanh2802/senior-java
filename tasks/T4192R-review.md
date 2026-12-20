# T4192R — Fact-check nội dung mới của T4192

Status: DONE
Agent: opencode
Owns: `js/data/labs-review.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4192 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

lab-review-024: không có lỗi kỹ thuật/markup/chữ nước ngoài.

lab-review-025:
- {{LocalDateTime.now()}} → {{LocalDate.now()}} ở answer (tóm tắt), bảng vấn đề, bình luận review, rubric — code artifact dùng `LocalDate.now()` (line 5908), không phải `LocalDateTime.now()`.
- Tham chiếu dòng sai: `SettlementReconciliationJob 56–71 (JobLockService), 19` → `JobLockService 9–20 (REQUIRES_NEW), SettlementReconciliationJob 24, 58–59` — JobLockService là artifact riêng (dòng 9–20), không phải dòng 56–71 của SettlementReconciliationJob; ", 19" (@Async) sai nhóm vấn đề (khóa).
