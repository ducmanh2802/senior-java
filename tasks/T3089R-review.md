# T3089R — Fact-check nội dung mới của T3089

Status: DONE
Agent: opencode
Owns: `js/data/lessons-banking.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3089 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

- lesson-banking-043: sửa lỗi số liệu trong body — tỷ giá 24.500 lưu dạng số nguyên là 245000000 (×10.000, theo quy ước bài: 24.000 ⇒ 240000000), trước đó viết nhầm 2450000.
- lesson-banking-043 và lesson-banking-044: review kỹ thuật OK (khế toán kép FX revaluation: Nợ LCY shadow/Có FX gain khi diff>0 và ngược lại, reversal đầu kỳ, một nguồn tỷ giá trung tâm; card auth/clearing/settlement, partial capture, refund vs chargeback với reason code, phí scheme tách riêng). Code exercises/tests/reference nhất quán, markup hợp lệ (không backtick, không ${), không bịa API/số liệu.
- node scripts/test-lessons.js: 571/571 pass. node scripts/validate.js: OK — không có lỗi.
