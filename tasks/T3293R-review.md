# T3293R — Fact-check nội dung mới của T3293

Status: DONE
Agent: opencode
Owns: `js/data/quiz-java.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3293 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Fact-check nội dung mới của T3293 trong `js/data/quiz-java.js` (xem `git diff HEAD -- js/data/quiz-java.js`, câu `qz-modern-072`):
- Không có lỗi kiến thức. `answer: 1` giữ nguyên và chính xác: `orElse(getDefault())` tính đối số eagerly → in `LOAD` 1 lần; `orElseGet(() -> getDefault())` lazy, không gọi vì `opt = Optional.of("An")` có giá trị.
- Các phương án sai mới (A/C/D) là bẫy ý sai và đã được explain bác đúng theo nội dung (không nhắc chữ cái A/B/C/D, khớp yêu cầu T3293).
- Markup OK: không backtick, không `${` trong template literal; `{{...}}` đúng chuẩn. Tên API / thuật ngữ (`orElse`, `orElseGet`, `eager`, `lazy`) giữ nguyên tiếng Anh theo AGENTS.md.
- Không sửa nội dung đã có ở HEAD; không thêm/xoá mục.
- Chạy: `node --check js/data/quiz-java.js` OK; `node scripts/build-light-index.js` OK (sinh lại `js/data/index-light.js`); `node scripts/validate.js js/data/quiz-java.js` → `OK — không có lỗi.`
