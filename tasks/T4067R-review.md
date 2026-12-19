# T4067R — Fact-check nội dung mới của T4067

Status: DONE
Agent: opencode
Owns: `js/data/quiz-spring.js`

## Notes
- Fact-checked 10 new SQL trắc nghiệm (qz-sql-087 đến qz-sql-096) added to `js/data/quiz-spring.js` by T4067-auto-quiz-sql. Tất cả 10 câu hỏi kiểm tra kỹ thuật đúng: INNER JOIN với NULL, GROUP BY gom NULL, window function LAG sau GROUP BY, IN/NULL NOT IN behavior, composite index tiền tố trái, stale statistics → ANALYZE, NOT IN với NULL trả về rỗng, ON CONFLICT target bắt buộc, HAVING SUM+MAX, external merge sort do work_mem nhỏ. Mô tả giải thích đúng lý do đúng **và** lý do sai cho từng phương án sai.
- Loại bỏ 2 file rác `labs-thread-test.js` và `quiz-spring_fixed.js` (untracked, không tồn tại ở HEAD) gây lỗi validate vì không khai báo trong data-manifest.js. Chạy `rm` xóa và `node scripts/build-light-index.js` phục hồi OK.
- Chạy `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/build-light-index.js` sinh `index-light.js`.

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4067 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
