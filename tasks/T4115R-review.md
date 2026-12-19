# T4115R — Fact-check nội dung mới của T4115

Status: DONE
Agent: opencode
Owns: `js/data/lessons-testing.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4115 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Lỗi đã sửa (theo từng id):
- lesson-testing-032: prompt viết sai `{{CompletableFuture<String>>}}` (thừa dấu `>`) → sửa thành `{{CompletableFuture<String>}}` (mục 12, code mẫu trong prompt phải cú pháp đúng).
- lesson-testing-032: body có từ vô nghĩa "chavorite" (2 lần) → sửa thành "chậm".

Không tìm thấy lỗi kiến thức kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ) trong lesson-testing-031 và lesson-testing-032; nội dung về test data builder, Object Mother, CountDownLatch, CompletableFuture.get(timeout), pollUntil đã đúng Java 17. Không chỉnh văn phong, độ dài, bố cục, không thêm nội dung.
Kiểm tra: node scripts/validate.js → OK; node scripts/test-lessons.js lesson-testing-031 (7/7) và lesson-testing-032 (6/6) → pass; node scripts/check-owned.js → OK.