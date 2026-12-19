# T4103R — Fact-check nội dung mới của T4103

Status: DONE
Agent: opencode
Owns: `js/data/quiz-spring.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4103 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Không có lỗi kiến thức trong 10 câu mới của T4103 (qz-testing-111 → qz-testing-120, topic testing) trong js/data/quiz-spring.js:
- qz-testing-111 (@Nested PER_METHOD, @BeforeAll static): đúng.
- qz-testing-112 (@CsvSource ô rỗng = emptyValue "", không phải null; nullValues/@MethodSource): đúng.
- qz-testing-113 (MockitoExtension mặc định STRICT_STUBS, UnnecessaryStubbingException đối với stub chưa dùng dù assertion pass): đúng (xác nhận qua MockitoSettings.default = STRICT_STUBS).
- qz-testing-114 (spy: when() gọi method thật, doReturn() không gọi thật): đúng.
- qz-testing-115 (@ServiceConnection Boot 3.1+ tự cấu hình DataSource, không thay Docker, hỗ trợ nhiều DB qua ContainerConnectionDetailsFactory): đúng.
- qz-testing-116 (@MockBean deprecated Boot 3.4/SF 6.2, thay bằng @MockitoBean, vẫn chạy): đúng.
- qz-testing-117 (line coverage không đo assertion/giá trị): đúng.
- qz-testing-118 (mock bỏ qua biên persistence; cần @DataJpaTest/Testcontainers PostgreSQL thật): đúng.
- qz-testing-119 (@Async flaky: chờ chủ động CountDownLatch/Awaitility hoặc executor đồng bộ): đúng.
- qz-testing-120 (trộn giá trị thô và matcher → InvalidUseOfMatchersException; dùng eq()): đúng.
Không lỗi markup (không backtick, không ${) và không chữ nước ngoài lẫn vào. validate.js không báo lỗi cho quiz-spring.js; check-owned.js OK.
