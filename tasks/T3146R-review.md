# T3146R — Fact-check nội dung mới của T3146

Status: DONE
Agent: opencode
Owns: `js/data/quiz-ccao-1.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3146 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Review toàn bộ 105 câu trắc nghiệm (qz-ccao-001 → qz-ccao-105) trong js/data/quiz-ccao-1.js (topic claude).
- Không tìm thấy lỗi kiến thức: các đáp án và giải thích về đánh giá output AI, quy trình làm việc, sử dụng phụ trách, bảo mật dữ liệu, prompting, chọn bề mặt (Project/Claude Code/API), kiến thức cấu hình và khắc phục sự cố đều đúng kỹ thuật, không bịa API/flag, không số liệu vô căn cứ.
- Không có lỗi markup: không có backtick bên trong nội dung template literal, không có `${`, multi-answer có "(Choose 2)" và mảng answer tăng dần hợp lệ, level chỉ nhận mid/senior/lead và đặt ngay sau topic.
- Không có chữ nước ngoài lẫn vào ngoài từ khóa/domain tiếng Anh cố định của file ([Output Evaluation], [Workflow Integration]…).
- Không có lỗi nào cần sửa trực tiếp trong câu hỏi/đáp án.
- Hành động thực hiện: chạy `node scripts/build-light-index.js` rồi `node scripts/validate.js` → in ra "OK — không có lỗi." (index-light.js là artifact sinh lại theo quy tắc AGENTS.md mục 6; các cảnh báo còn lại của validate là về assess.js / related-index.js của các topic khác, không nằm trong quyền sở hữu task này.)
