# T4001R — Fact-check nội dung mới của T4001

Status: DONE
Agent: opencode
Owns: `js/data/q-kotlin.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4001 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Đã review diff giữa HEAD và working tree cho `js/data/q-kotlin.js`. Diff chỉ thay đổi 2 đoạn "Trả lời mẫu khi phỏng vấn":
- kotlin-063: mở rộng câu trả lời phỏng vấn về SAM conversion/platform type, thêm chi tiết bytecode, adapter pattern, contract test
- kotlin-066: mở rộng câu trả lời phỏng vấn về null-safety tại ranh giới Java, adapter với require, @NullMarked, -Xjsr305=strict, contract test

Kết quả review:
- Không có lỗi kỹ thuật: nội dung đúng với Java 17/21, Kotlin 1.9+, Spring Boot 3.x, JSpecify, JSR-305
- Không có lỗi markup: không có backtick, không có `${`, dùng đúng {{code}}, **bold**, ### heading
- Không có ký tự Trung/Nhật/Hàn lẫn vào
- node scripts/validate.js → OK
- node scripts/check-owned.js → OK
- node scripts/build-light-index.js → OK
