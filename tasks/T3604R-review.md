# T3604R — Fact-check nội dung mới của T3604

Status: DONE
Agent: opencode
Owns: `js/data/q-system-design.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3604 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

- Đã review toàn bộ diff của T3604 so với HEAD trong `js/data/q-system-design.js`: chỉ có một thay đổi — gắn thêm `seen` cho `design-008` (Grab, 2025, `system design`, URL Viblo). Không có nội dung kỹ thuật mới nào khác (không sửa q/a/follow/tags/refs).
- Đã mở trực tiếp URL Viblo để fact-check: bài đăng ngày 04/04/2025 về ứng viên Backend Engineer tại Grab ghi rõ vòng System Design được hỏi nguyên văn "thiết kế một hệ thống chat giống như WhatsApp", khớp đúng chủ đề câu `design-008` ("Thiết kế hệ thống chat realtime..."). Company/year/round/url đều đúng với nguồn; cú pháp `seen` hợp lệ theo validator (mảng 1 mục, url https).
- Kết luận: không có lỗi kỹ thuật, lỗi markup hay chữ nước ngoài lẫn vào. Không sửa gì trong `js/data/q-system-design.js`.
- Đã chạy `node scripts/validate.js` -> `OK — không có lỗi.` (các cảnh báo related/search index cũ xuất phát từ các thay đổi khác trong worktree dùng chung, không phải lỗi của file này) và `node scripts/check-owned.js tasks/T3604R-review.md` -> `check-owned: OK`.

