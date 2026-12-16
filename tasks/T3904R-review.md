# T3904R — Fact-check nội dung mới của T3904

Status: DONE
Agent: opencode
Owns: `js/data/q-system-design.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3904 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- design-087: sửa lỗi kiến thức — đáp án mới tên Apache POI SXSSF dùng để đọc file Excel stream (windowSize). SXSSF chỉ dùng để GHI (write-only streaming); đọc stream dùng POI event model/SAX. Đã sửa thành "(POI event model/SAX)". (Hunk design-087 cũng mâu thuẫn với design-093 đã ghi đúng "SXSSF chỉ dùng để ghi".)
- Các đoạn "Trả lời mẫu" mới còn lại (design-084, 085, 086, 088, 092, 093, 094, 095, 096): review kỹ thuật không tìm thấy lỗi (API/flag, cơ chế, số liệu) và không có chữ nước ngoài lẫn vào.
- node --check js/data/q-system-design.js: OK. validate.js: không lỗi thuộc file này. check-owned.js: OK. Lỗi validate.js còn lại (lessons-testing, projects, path, index-light cũ) nằm trong file không sở hữu, do trạng thái worktree trước, không do task này.
