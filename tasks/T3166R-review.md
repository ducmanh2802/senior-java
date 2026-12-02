# T3166R — Fact-check nội dung mới của T3166

Status: DONE
Agent: opencode
Owns: `js/data/q-autotest.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3166 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Đã review 5 section "Trả lời mẫu khi phỏng vấn" mới thêm trong T3166 (autotest-001, 002, 006, 016, 023). Tất cả đều chính xác kỹ thuật:
- autotest-001: Test pyramid vs trophy, ROI prioritization (unit > API > UI), số liệu khớp ví dụ đời thực
- autotest-002: Selenium 4 W3C WebDriver, Selenium Manager 4.6+, version mismatch workaround (pin version → host driver nội bộ)
- autotest-006: 5 lớp framework (config, DriverFactory ThreadLocal<BrowserContext>, Page Object, Allure), nguyên tắc bắt đầu nhỏ
- autotest-016: Playwright Browser/Context/Page, ThreadLocal isolation, Docker image, Selenium Grid 4 Router/Distributor/Node, sharding, test độc lập điều kiện tiên quyết
- autotest-023: APIRequestContext gọi HTTP trực tiếp, page.route network interception, cảnh báo over-mocking, giữ ít nhất 1 test gọi API thật

Không có lỗi kiến thức, không lỗi markup, không có chữ nước ngoài lẫn vào. Validation pass: "OK — không có lỗi."
