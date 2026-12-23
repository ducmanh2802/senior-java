# T3140R — Fact-check nội dung mới của T3140

Status: DONE
Agent: opencode
Owns: `js/data/quiz-autotest.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3140 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

- qz-autotest-072: sửa lỗi "API bịa" — đáp án dùng {{expect.poll(...)}} (API chỉ có của Node.js Playwright Test, KHÔNG tồn tại trong Playwright for Java; Java chỉ có assertThat cho locator/page/response). Thay bằng vòng lặp poll thủ công có timeout + assert, và viết lại explain theo hướng đó (playwright.dev/java docs xác nhận).
- Các câu còn lại (qz-autotest-001..100): đã review kỹ thuật (Playwright/Selenium/JUnit 5/Mockito/REST Assured/Testcontainers/Allure), markup {{}} hợp lệ, không backtick/${} trong template literal, multi-answer đúng format, level đặt ngay sau topic. Không có lỗi kiến thức khác, không chỉnh văn phong/bố cục.
- node scripts/validate.js → OK. node scripts/build-light-index.js đã chạy. node scripts/check-owned.js → OK.
