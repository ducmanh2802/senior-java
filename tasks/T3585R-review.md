# T3585R — Fact-check nội dung mới của T3585

Status: DONE
Agent: opencode
Owns: `js/data/q-banking.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3585 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- banking-076 (line 4160): sửa ký tự lạ (Khmer "trាន") thành "tránh" trong đáp án mẫu. Validator full không bắt được do regex chỉ quét CJK/Hiragana/Katakana/Cyrillic/Arabic/Thai, bỏ sót chữ Khmer U+1780-U+17FF.
- Không tìm thấy lỗi kỹ thuật khác (API bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ) và không có lỗi markup nào trong 150 câu banking-001→banking-150.
- Focused validator (chỉ q-banking.js): 0 lỗi, 4 cảnh báo (đáp án ngắn banking-141/142/143/144 — cảnh báo không phải lỗi, không sửa theo quy tắc "không chỉnh văn phong, độ dài").
