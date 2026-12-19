# T4110R — Fact-check nội dung mới của T4110

Status: DONE
Agent: opencode
Owns: `js/data/q-system-design.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4110 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Reviewed các mục mới của T4110 trong `js/data/q-system-design.js`: `architecture-106`, `architecture-107`, `architecture-108`.
- `topic: 'architecture'` đã đăng ký ở `topics.js:23`, file sở hữu là `q-system-design.js` ✓
- ID đúng dạng `<topicId>-NNN` (3 chữ số): architecture-106/107/108 ✓
- Không tìm thấy lỗi kỹ thuật (API/flag bịa, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup (backtick, `${`, code fence, thẻ HTML), hoặc chữ nước ngoài (Trung/Nhật/Hàn/Cyrillic).
- `level` hợp lệ (senior/senior/lead), `follow` có 3 mục mỗi mục, không có field lạ.
- `node scripts/validate.js` → OK — không có lỗi.
- `node scripts/check-owned.js` → OK.

Không có lỗi kiến thức → không sửa gì, ghi Notes "không có lỗi" và xong.
