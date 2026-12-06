# T3236R — Fact-check nội dung mới của T3236

Status: DONE
Agent: opencode
Owns: `js/data/quiz-cca-5.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3236 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Đã sửa 3 lỗi kỹ thuật trong `js/data/quiz-cca-5.js`:

1. **qz-ccafive-029**: Sai chỉ số đáp án (`answer: 3` → `answer: 1`). Đáp án đúng là option tại index 1 ("Images consume context tokens; attach only needed images and downsample large ones"), không phải index 3.

2. **qz-ccafive-024, qz-ccafive-030, qz-ccafive-058, qz-ccafive-061** (4 chỗ): Xoá khẳng định sai "`temperature` bị từ chối với lỗi 400 trên model hiện hành". API Anthropic Messages **hỗ trợ** tham số `temperature` (0.0–1.0), không bị từ chối. Thay bằng giải thích đúng: temperature chỉ điều chỉnh độ ngẫu nhiên, không ép buộc tính xác định / không khôi phục dữ kiện thiếu.

3. **qz-ccafive-009**: Sửa thuật ngữ non-standard "`cache breakpoints`" → "`cache boundary`" (ranh giới cache) ở cả option text và giải thích.
