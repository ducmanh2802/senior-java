# T4101R — Fact-check nội dung mới của T4101

Status: DONE
Agent: opencode
Owns: `js/data/lessons-modern.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4101 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- lesson-modern-028: reference dùng `instanceof` pattern (vớ biến gán kiểu) theo yêu cầu đề bài; vẫn compile Java 17, exercise pass 8/8.
- lesson-modern-029: đề bài/tests thiếu phần `topNDays` (starter & reference có) → bổ sung spec + 3 test (top-2, bỏ qua giao dịch thất bại, n<=0). Sửa sai ký hiệu O(...): O(n_log_date × log n) → O(n log N); check 3 O(N log N)/O(N log n) → O(n log n)/O(n log N), heap giữ N phần tử.
- validate.js: OK — không có lỗi. Cảnh báo path.js/assess.js/related-index/search-index là của integrator, không sửa (luật 3).