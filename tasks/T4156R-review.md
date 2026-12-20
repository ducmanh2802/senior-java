# T4156R — Fact-check nội dung mới của T4156

Status: DONE
Agent: opencode
Owns: `js/data/sd-problems.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4156 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

sd-138: sửa 2 lỗi kỹ thuật:
- Section 5: "khoảng 349 ngày" sai khi batch hết hạn "31/12 của năm sau" (từ 15/01 đến 31/12 năm sau là ~715 ngày, không phải 349). Đã đổi thành "khoảng 715 ngày".
- Section 8: yêu cầu "sum ledger group by store/ngày" nhưng bảng point_ledger không có cột store_id. Đã bổ sung `store_id BIGINT NOT NULL` và index `idx_ledger_store_time`.
sd-139: không có lỗi kiến thức (outbox pattern, trạng thái UNKNOWN, số tiền nguyên, đối soát, stale bill đều đúng).
