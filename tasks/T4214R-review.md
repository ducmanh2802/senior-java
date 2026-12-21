# T4214R — Fact-check nội dung mới của T4214

Status: DONE
Agent: opencode
Owns: `js/data/lessons-testing.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4214 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- Review nội dung mới của T4214 trong `js/data/lessons-testing.js`: lesson-testing-033 (test double: stub/mock/fake/spy, mid) và lesson-testing-034 (phi tre han theo ngay voi Clock.fixed, mid).
- Khong loi ki thuat (API/flag, co che, so lieu) va loi markup o 2 bai nay. validate.js khong bao loi lessons-testing.js.
- Chay node scripts/test-lessons.js: lesson-testing-033 = 4/4 PASS, lesson-testing-034 = 7/7 PASS (reference pass het, starter khong pass).
- validate.js con bao loi o quiz-ops.js (syntax, T12 chu so huu), index-light.js cu (build-light-index bi crash do quiz-ops.js, khong chay duoc), related-index/search-index cu — nhung loi nay o file khong thuoc nhiem vu T4214R va ton tai truoc khi bat dau, khong sua duoc vi pham luat chi sua file cua minh.
- Khong sua noi dung da co o HEAD, khong them/xoa muc.
