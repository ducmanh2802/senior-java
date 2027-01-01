# T4771R — Fact-check nội dung mới của T4771

Status: DONE
Agent: opencode
Owns: `js/data/q-concurrency-jvm.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4771 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- jvm-099 code block: code cũ `hints.reflection().registerType(HintsPredicates.onPackage("com.app.dto"))` không hợp lệ (Spring 6.1 `ReflectionHints` không có overload nhận `Predicate`; `HintsPredicates` không dùng để đăng ký). Đã sửa thành khai báo rõ từng class với `MemberCategory.INVOKE_DECLARED_CONSTRUCTORS`/`INVOKE_PUBLIC_METHODS` (API đúng, kiểm tra theo javadoc Spring 6.2). `hints.proxies().registerJdkProxy(PaymentService.class)` hợp lệ.
- Comment trong code: sửa câu "không có API 'quét cả package' một dòng" thành ghi rõ `RuntimeHints` không quét package trong registrar; Spring 6.2+ có `@ReflectiveScan` ở tầng config (để tránh hiểu sai). `validate.js` và `check-owned.js` đều OK.
