# T4186R — Fact-check nội dung mới của T4186

Status: DONE
Agent: opencode
Owns: `js/data/q-spring-data.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4186 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK (các lỗi LỖI còn lại nằm ở file không sở hữu: lessons-jvm.js, path.js, index-light.js… không liên quan q-spring-data.js). Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- T4186's new content in `js/data/q-spring-data.js` = 1 line (spring-168 `q`): "ở sao ra sao?" → "như thế nào?" (fix câu tiếng Việt hỏng).
- Kỹ thuật: OK — `@AutoConfigureBefore/After/Order`, `@ConditionalOnProperty`, `DataSourceAutoConfiguration` là API Spring Boot thực thụ; "gating kích hoạt bằng thuộc tính" mô tả đúng cơ chế conditional activation. Không có API bịa, số liệu vô căn cứ, cơ chế nói ngược.
- Markup/ngoại ngữ: không lỗi — không backtick/`${` trong diff, không ký tự Trung/Nhật/Hàn.
- Không lỗi kiến thức cần sửa → ghi "không có lỗi".
- check-owned: OK (js/data/q-spring-data.js). validate.js LỖI còn lại là của file khác (không sở hữu, không đụng theo luật 3).
