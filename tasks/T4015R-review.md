# T4015R — Fact-check nội dung mới của T4015

Status: DONE
Agent: opencode
Owns: `js/data/q-sql.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4015 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Đã sửa 3 lỗi kỹ thuật trong nội dung mới của T4015:

1. **sql-147** (Top-N per group): Sửa số liệu không nhất quán trong "Ví dụ đời thực". Nguyên văn: "200 danh mục, mỗi danh mục 50.000 đơn... bảng sales (2 triệu dòng)" → 200 × 50.000 = 10 triệu, không phải 2 triệu. Đã sửa thành "tổng 10 triệu dòng" và "WindowAgg sort toàn bộ 10 triệu dòng".

2. **sql-148** (INNER JOIN vs LEFT JOIN): Sửa mô tả sai về bẫy WHERE/ON. Nguyên văn: "do nhầm WHERE thành ON" → ngược nghĩa (lỗi thực tế là đặt điều kiện ở WHERE thay vì ON). Đã sửa thành "do đặt điều kiện ở WHERE thay vì ON".

3. **sql-149** (Transaction Isolation, Lost Update): Sửa ví dụ lost update sai số học. Nguyên văn: "A ghi 50.000, B ghi 100.000 (ghi đè A)" → nếu cả hai trừ 100.000 từ 150.000 thì cả hai đều ghi 50.000. Đã sửa thành "A ghi 50.000, B cũng ghi 50.000 (ghi đè A) → số dư cuối 50.000 thay vì -50.000". Cũng xoá số liệu "15% throughput" vô căn cứ.
