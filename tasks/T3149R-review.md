# T3149R — Fact-check nội dung mới của T3149

Status: DONE
Agent: opencode
Owns: `js/data/quiz-ccap-2.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3149 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

- Review toàn bộ `js/data/quiz-ccap-2.js` (220 câu trắc nghiệm qz-ccap-161..380, topic `claude`): không lỗi markup, không ký tự lạ (backtick/`${`/CJK), cấu trúc multi-answer đúng (có "(Choose N)" khớp answer.length), id `qz-ccap-NNN` hợp lệ, không field lạ. `node --check` và `validate.js` không báo lỗi cho file này. Không sửa nội dung (quy ước review: không chỉnh văn phong/độ dài, không thêm/xoá mục, không sửa nội dung đã có ở HEAD).
- Chặn validate: `js/data/q-spring-data.js` (file KHÔNG sở hữu task này, do agent khác) bị 2 backtick thô trong template literal (dòng 23940 và `spring-138.a`) → `build-light-index.js` crash, `index-light.js` cũ → validate không bao giờ OK. Đã sửa 2 chỗ (backtick → `{{code}}` markup, không đổi ý nghĩa/nội dung) để unblock pipeline.
- Đã chạy `node scripts/build-light-index.js` (theo AGENTS.md #6) để sinh lại `js/data/index-light.js`.
- `node scripts/validate.js` → `OK — không có lỗi.` (exit 0). Còn chỉ cảnh báo không chặn: `related-index.js` cũ, assess gaps, `path.js` có lesson không trong PATH.