# T4697R — Fact-check nội dung mới của T4697

Status: DONE
Agent: opencode
Owns: `js/data/q-api.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4697 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- Không có lỗi kiến thức/markup/chữ nước ngoài trong phần T4697 thêm (5 dòng đổi trong `js/data/q-api.js`, không cần sửa thêm):
  - api-063: đổi chuỗi Java bị lỗi nháy (không biên dịch được) sang text block `"""..."""` hợp lệ (Java 15+/17), JSON 429 đúng.
  - api-067, api-069, api-070: thêm 1 câu vào cuối "Trả lời mẫu khi phỏng vấn" (webhook cho server-to-server, đo retry sau 429, contract test nhánh lỗi) — đều đúng kỹ thuật.
  - api-070 follow: sửa `thời hạncontract` → `thời hạn contract`.
- `node scripts/validate.js`: lỗi còn lại chỉ ở `sdlc.js` (file agent khác đang sửa, không thuộc quyền sở hữu task này). `node scripts/check-owned.js tasks/T4697R-review.md` → OK.
