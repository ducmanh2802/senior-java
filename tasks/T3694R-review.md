# T3694R — Fact-check nội dung mới của T3694

Status: DONE

## Notes
Sửa 1 lỗi kỹ thuật trong câu trả lời mới:
- (java-xxx string codepoint) Câu "Cách này đảm bảo tên tiếng Việt, emoji, chữ Hán/Việt đều đúng độ dài" không đúng: codePoints().count() đếm code point, không phải grapheme cluster; emoji sequence vẫn nhiều code point. Đổi thành "đảm bảo tên tiếng Việt và chữ Hán/Việt đúng độ dài; emoji sequence (nhiều code point) vẫn cần ICU4J".
Các câu còn lại kiểm tra đều đúng kỹ thuật.
Agent: opencode
Owns: `js/data/q-java.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3694 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
