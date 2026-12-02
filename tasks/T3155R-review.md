# T3155R — Fact-check nội dung mới của T3155

Status: DONE
Agent: opencode
Owns: `js/data/quiz-gaps.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3155 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/build-light-index.js → OK (regenerated js/data/index-light.js).
node scripts/validate.js → OK — không có lỗi.

## Notes
git diff HEAD -- js/data/quiz-gaps.js chỉ thêm field `level: 'mid' | 'senior' | 'lead'` vào các câu hỏi trắc nghiệm hiện có (sql, testing, ai, kotlin, banking, devops, frontend, behavioral, english). Không có thay đổi nội dung câu hỏi, đáp án, giải thích, markup, hay ngôn ngữ nước ngoài. Không có lỗi kỹ thuật nào cần sửa. Ghi Notes: "không có lỗi".
