# T3927R — Fact-check nội dung mới của T3927

Status: DONE
Agent: opencode
Owns: `js/data/sd-problems.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3927 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Lỗi đã sửa (sd-122, sd-123 — nội dung mới của T3927):
- sd-122: định nghĩa RFID sai ("tần suất Radio Identification"), chữ nước ngoài "dotting", lỗi chính tả "vancement thẻ" → viết lại đúng: "RFID (Radio Frequency Identification): nhận diện bằng sóng vô tuyến, thẻ đọc không cần tiếp xúc...".
- sd-122: sơ đồ ~~~seq có 7 actors (vượt giới hạn 2–6, Diagram.parseSeq ném lỗi) → gộp "Edge buffer" vào "Máy chấm công", giữ 6 actors, văn bản từng bước ≤ 60 ký tự.
- sd-123: `CREATE TABLE transaction` — "transaction" là từ khóa reserved của PostgreSQL 15 (lỗi cú pháp) → đổi tên bảng thành `payment_transaction`.
- sd-123: chính tả "nghính"→"nghề", "ấn thanh"→"âm thanh", "đốiazol"→"đối soát".
validate.js → OK. check-owned: OK.
