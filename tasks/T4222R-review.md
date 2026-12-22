# T4222R — Fact-check nội dung mới của T4222

Status: DONE
Agent: opencode
Owns: `js/data/q-banking.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4222 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

- banking-095: sửa lỗi kỹ thuật "đối luồng đi từ ngân hàng phát hành đến ngân hàng thu mua" → "đại luồng đi từ ...". Luồng chargeback khởi đầu từ ngân hàng phát hành → hội thẻ → ngân hàng thu mua là đại luồng (luồng chính), "đối luồng" (luồng ngược chiều) là sai.
- Các đổi khác của T4222 đã giữ: `giao giải quyết`→`giải quyết`, `Hạn hạn`→`Hạn`, `hòm tiền`→`số dư khả dụng` (không sai kiến thức), bỏ từ nối "Song" (văn phong). Không thêm/bớt nội dung, không sửa nội dung HEAD.
- validate.js: OK — không có lỗi. check-owned: OK.
