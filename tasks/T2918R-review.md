# T2918R — Fact-check nội dung mới của T2918

Status: DONE
Agent: opencode
Owns: `js/data/quiz-autotest.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T2918 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Không có lỗi kiến thức. Đã fact-check 10 mục mới (qz-autotest-081…090) về Playwright for Java:
- 081 waitForResponse (chờ response) vs waitForRequest (chỉ chờ gửi) — đúng.
- 082 locator theo role/text + web-first assertion assertThat tự retry — đúng.
- 083 networkidle chờ ~500ms không còn request — đúng.
- 084 screenshot trong @AfterEach khi fail — đúng.
- 085 locator.press("Enter") — đúng.
- 086 lợi ích POM (gom locator/hành động, giảm trùng lặp) — đúng.
- 087 setInputFiles(Paths.get(...)) cho input file — đúng.
- 088 frameLocator vào iframe — đúng.
- 089 route + fulfill để mock API — đúng.
- 090 test độc lập + locator ổn định — đúng.
Không có lỗi markup, không lẫn chữ nước ngoài, không backtick/`${` trong template literal.
`node --check js/data/quiz-autotest.js` → OK; file nạp đủ 90 trắc nghiệm autotest.
Lỗi validate còn lại đều ở file KHÔNG sở hữu (q-english.js, projects.js, toeic-lr-3b.js, index-light.js cũ do agent khác sửa dữ liệu) — không phải do task này.
