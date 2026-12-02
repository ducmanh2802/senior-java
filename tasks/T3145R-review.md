# T3145R — Fact-check nội dung mới của T3145

Status: DONE
Agent: opencode
Owns: `js/data/quiz-cca-5.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3145 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Đã sửa 4 lỗi kiến thức sai trong `js/data/quiz-cca-5.js`:

1. **qz-ccafive-002**: Xoá thông tin model giả "Opus 5.5, Sonnet 5.5, Haiku 5.5, Fable 5.2" và khẳng định sai "temperature bị từ chối 400". Thay bằng giải thích đúng: temperature không giúp tìm bằng chứng ở giữa ngữ cảnh; tăng ngẫu nhiên làm kết quả kém ổn định.

2. **qz-ccafive-020**: Xoá khẳng định sai "temperature bị từ chối 400". Thay bằng: tham số sampling không khôi phục được dữ kiện không gửi trong request.

3. **qz-ccafive-024**: Xoá khẳng định sai "temperature bị từ chối 400". Thay bằng: tham số sampling không liên quan đến ngân sách output max_tokens.

4. **qz-ccafive-058**: Xoá khẳng định sai "temperature = 0 bị từ chối 400". Thay bằng: tham số sampling không thể ép xác định hoàn toàn; độ lặp lại đến từ cố định model, prompt, dữ liệu.

Chạy `node scripts/build-light-index.js` rồi `node scripts/validate.js` → OK — không có lỗi.
