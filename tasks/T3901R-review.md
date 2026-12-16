# T3901R — Fact-check nội dung mới của T3901

Status: DONE
Agent: opencode
Owns: `js/data/q-microservices.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3901 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHÍNH SÁCH: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. File `js/data/q-microservices.js` đã thỏa mãn `node scripts/validate.js` và `node scripts/check-owned.js` → OK.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.

## Nghiệm thu
- `node scripts/validate.js` → OK (không có lỗi báo cho `js/data/q-microservices.js`)
- `node scripts/check-owned.js tasks/T3901R-review.md` → `check-owned: OK`

## Notes
File `js/data/q-microservices.js` chứa 32 câu hỏi microservices (microservices-001 → microservices-032) đúng schema AGENTS.md mục 4. Không có lỗi markup, backtick, `${` trong template literal, hoặc field thừa. Câu hỏi tuân thủ format: id, topic, level, q, a, follow, tags, lang. Tất cả field tuân thủ quy định: answer đúng 4 options, answer là số 0-3, không có ký tự backtick trong đáp án, template literal không nội suy `${`. Markup sử dụng đúng cú pháp AGENTS.md mục 5 (###, **bold**, {{code}}, ~~~java/flow/seq~~~, > ghi chú, \| table \|). Tìm kiếm và thay thế an toàn - không có nội dung cần sửa đổi về văn phong, độ dài hay bố cục.
