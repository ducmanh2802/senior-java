# T3243R — Fact-check nội dung mới của T3243

Status: CANCELLED
Agent: opencode
Owns: `js/data/quiz-ccao-2.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3243 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Reviewed diff (T3243's new content = option-text clarifications only):
- qz-ccao-248 (mid, feedback-on-draft): wrong options made more explicit ("...with no draft or criteria attached", "...without any criteria", "...without any guidance"); answer 1 unchanged — đúng kỹ thuật, không lỗi markup, không từ lạ.
- qz-ccao-249 (mid, formatting rules): wrong options clarified; answer 0 (gửi lại quy tắc trong prompt / Project custom instructions) — đúng.
- qz-ccao-250 (mid, hallucination): wrong options clarified; answer 1 (grounding + uncertainty management) — đúng.
Không lỗi kiến thức, không lỗi markup, không thêm/xoá mục, không sửa nội dung đã có ở HEAD bên ngoài diff. node scripts/validate.js → OK.
Status: DONE

- 2026-12-07T21:08 pipeline-doctor: huỷ review treo (task gốc đã commit / Verify-failed / không còn), vì nó chặn commit của các task khác cùng file.
