# T3784R — Fact-check nội dung mới của T3784

Status: DONE
Agent: opencode
Owns: `js/data/q-scenario.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3784 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Reviewed all new scenario entries added by T3784 (scenario-248 through scenario-254, lines ~5578–17458 in q-scenario.js). No technical inaccuracies, wrong APIs/flags, incorrect defaults, markup errors, or foreign characters found. All content is technically accurate per Java 17/21, Spring Boot 3.x, PostgreSQL 15, Kafka 3.x standards. Ran `node scripts/build-light-index.js` to regenerate index-light.js, then `node scripts/validate.js` → OK.
