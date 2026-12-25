# T4663R — Fact-check nội dung mới của T4663

Status: DONE
Agent: opencode
Owns: `js/data/quiz-design.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4663 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Review 10 câu trắc nghiệm mới (qz-scenario-061 → qz-scenario-070) trong js/data/quiz-design.js:
- Không có lỗi kiến thức (API/flag, mặc định, cơ chế, số liệu đều đúng với Java 17/21, Spring Boot 3.x, Kafka 3.x).
- Markup hợp lệ: không backtick bên trong đáp án, không `${`, level đặt ngay sau topic, multi: true kèm (Chọn 2) và answer tăng dần.
- Không chữ nước ngoài lẫn vào (ngoài thuật ngữ kỹ thuật tiếng Anh theo quy ước).
- Ghi notes "không có lỗi" vì không sửa nội dung.
- Đã chạy node scripts/build-light-index.js và node scripts/validate.js → OK.
- check-owned: OK.
