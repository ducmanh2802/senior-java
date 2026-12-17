# T3987R — Fact-check nội dung mới của T3987

Status: DONE
Agent: opencode
Owns: `js/data/sd-problems.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3987 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

- sd-126: xoá `TimingSafeEqual` (không phải API Java; giữ `MessageDigest.isEqual`).
- sd-127: xoá `PARTITION BY HASH (tracking_id)` (PostgreSQL không hỗ trợ partition HASH, chỉ RANGE/LIST); sửa sai số dung lượng `30 TB/tháng, 360 TB/năm` → `3 TB/tháng, ~36 TB/năm`; sửa tên cột `seq=seq+1` → `status_seq=status_seq+1` khớp schema đã định nghĩa.
- validate.js → OK. check-owned → OK.
