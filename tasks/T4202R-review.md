# T4202R — Fact-check nội dung mới của T4202

Status: DONE
Agent: opencode
Owns: `js/data/quiz-spring.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4202 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Không có lỗi kiến thức trong 10 câu trắc nghiệm mới (qz-testing-121 → qz-testing-130) trong js/data/quiz-spring.js:
- assertThrows/lambda (qz-testing-121), @Nested lifecycle (qz-testing-122), Mockito doThrow/doReturn vs when (qz-testing-123, đáp án [1,3] chính xác), ArgumentCaptor (qz-testing-124), Testcontainers @Container chia sẻ mỗi class (qz-testing-125), @TestTemplate vs @ParameterizedTest (qz-testing-126), @Sql mặc định BEFORE_TEST_METHOD (qz-testing-127), SoftAssertions (qz-testing-128), @TestInstance PER_CLASS (qz-testing-129), @SpringBootTest webEnvironment (qz-testing-130).
- Không có API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ; không có backtick, `${`, ký tự lẫn ngôn ngữ, fence ~~~ chưa đóng, hoặc field lạ.
- `node scripts/validate.js` → OK. `node scripts/check-owned.js` → OK.