# T3769R — Fact-check nội dung mới của T3769

Status: DONE
Agent: opencode
Owns: `js/data/q-system-design.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3769 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Reviewed nội dung mới của T3769 trong js/data/q-system-design.js: design-107 (đặt lịch khám/slot/template), design-108 (import Excel ánh xạ theo tên + ép kiểu), design-109 (hoá đơn điện tử điều chỉnh/thay thế + trạng thái UNKNOWN). Không tìm thấy lỗi kỹ thuật (API/flag bịa, cơ chế ngược, số liệu vô căn cứ), không lỗi markup (không backtick/`${` trong đáp án, `~~~flow` hợp lệ), không chữ nước ngoài lạ ngoài thuật ngữ kỹ thuật. Số liệu tự nhất quán (19.200 slot/đêm, 1.152.000 slot/60 ngày; điều chỉnh −22 triệu trên 110 triệu → 88 triệu; 0,4% × 12.000 = 48 hoá đơn UNKNOWN). Không có lỗi kiến thức -> không sửa nội dung. node --check, node scripts/build-light-index.js, node scripts/validate.js → OK; node scripts/check-owned.js → OK.