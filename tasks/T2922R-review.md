# T2922R — Fact-check nội dung mới của T2922

Status: DONE
Agent: opencode
Owns: `js/data/q-banking.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T2922 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Review nội dung mới của T2922 trong `js/data/q-banking.js` (banking-116, banking-117, banking-118, banking-119, qua `git diff HEAD`):
- banking-119 "ví dụ đời thực": sửa sai số vô căn cứ — `50ms/entry` là 20 TPS (không phải 20k TPS); `2ms/entry` là 500 TPS/shard, 64 shard = 32k TPS tổng (không phải 32k TPS/shard = 2M TPS). Cập nhật cả đoạn "Trả lời mẫu khi phỏng vấn" cho nhất quán.
- camt.052/053 (banking-116): đã tra cứu ISO 20022 — camt.052 = BankToCustomerAccountReport, camt.053 = BankToCustomerStatement, hợp lệ, giữ nguyên.
- Không còn lỗi khác: không backtick, không `${`, các `~~~seq` (2–6 actor, mỗi bước ≤ 60 ký tự), table, markup hợp lệ; id banking-116..119 tăng duy nhất trong topic `banking`.
- `node --check js/data/q-banking.js`: OK. `node scripts/build-light-index.js`: đã sinh lại index-light.js. `node scripts/validate.js`: không báo lỗi nào thuộc q-banking.js. Các LỖI còn lại của validate (q-java.js modern-080, quiz-java.js qz-kotlin-053/054) là của file/task khác, không trong quyền sở hữu, không sửa.
