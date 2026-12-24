# T3225R — Fact-check nội dung mới của T3225

Status: DONE
Agent: opencode
Owns: `js/data/quiz-autotest.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3225 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Không có lỗi kiến thức trong js/data/quiz-autotest.js. Đã fact-check toàn bộ nội dung mới của T3225 (câu hỏi qz-autotest-072, 074, 078, 083–089 rewrite; qz-autotest-090–100 mới): Playwright poll loop (không có expect.poll trong Java), Selenium Select, Testcontainers Ryuk, networkidle ~500ms, setInputFiles, waitForResponse vs waitForRequest, invisibilityOfElementLocated, POM trả về trang đích, RequestSpecBuilder, RestAssured cookie, Allure environment.properties/history, Testcontainers cần Docker trên CI — tất cả đúng kỹ thuật. Không có backtick/${} trong template literal, không có ký tự nước ngoài. node --check OK, check-owned: OK. Lỗi validate.js còn lại là của lessons-spring.js/labs-thread.js (không sở hữu, không sửa).
