# T3762R — Fact-check nội dung mới của T3762

Status: DONE
Agent: opencode
Owns: `js/data/quiz-gaps.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3762 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Reviewed nội dung MỚI của T3762 trong `js/data/quiz-gaps.js`: 10 câu trắc nghiệm mới `qz-remote-011`..`qz-remote-020` (topic `remote`, hợp lệ trong topics.js).
- Không có lỗi kiến thức: async→sync khi luồng bình luận xoay vòng (qz-remote-011); kế hoạch đưa lên thật, feature flag, backfill, ngưỡng dừng, rollback trong RFC (qz-remote-012); ước lượng: spike, khoảng kèm giả định, tách thời gian chờ bên ngoài (qz-remote-013); on-call: acknowledge, runbook, ghi chép, leo thang 30 phút (qz-remote-014); ghi chú bàn giao cuối ca (qz-remote-015); báo cáo giờ theo tuần gắn ticket + trần giờ (qz-remote-016); change order, scope creep (qz-remote-017); capacity: 60−21=39 ngày-làm-việc (qz-remote-018); phản hồi RFC: gộp theo chủ đề, bảng đối chiếu, điểm mở có chủ/chốt (qz-remote-019); hợp đồng trọn gói vs theo giờ có trần (qz-remote-020). `multi` các câu đều kèm `(Chọn N)` khớp số đáp án.
- Không có lỗi markup: không có backtick/`${` bên trong template literal; `{{orders}}` dùng đúng.
- `node scripts/validate.js`: file sở hữu không gây lỗi (remote: 20 trắc nghiệm được tính); LỖI duy nhất là `js/data/sd-problems.js:18157` ký tự "常态" — do công việc song song của tác giả khác trong worktree chung, không phải do task này, HEAD không có lỗi này, không được sửa file của người khác (luật 3).
- `node scripts/build-light-index.js` đã chạy (sửa câu trắc nghiệm). `node scripts/check-owned.js tasks/T3762R-review.md` → OK.