# T3109R — Fact-check nội dung mới của T3109

Status: DONE
Agent: opencode
Owns: `js/data/lessons-testing.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3109 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Không có lỗi kiến thức trong 2 bài học mới (lesson-testing-023 fake broker idempotent, lesson-testing-024 Clock.tick rate bucket).
- validate.js: OK — không có lỗi.
- node --check js/data/lessons-testing.js: cú pháp OK.
- test-lessons.js lesson-testing-023: reference 6/6 pass, starter compile và không pass hết.
- test-lessons.js lesson-testing-024: reference 6/6 pass, starter compile và không pass hết.
- Các ID trong `related` đều có câu hỏi thật trong q-soft.js.
Không sửa nội dung (không lỗi kỹ thuật, không đánh giá văn phong/dộ dài/bố cục).