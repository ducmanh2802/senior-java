# T4551R — Fact-check nội dung mới của T4551

Status: DONE
Agent: opencode
Owns: `js/data/q-claude.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4551 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Bảng rà soát (mỗi id đúng một dòng):

| id | lỗi | đã sửa |
|---|---|---|
| claude-031 | không lỗi | - |
| claude-032 | không lỗi | - |
| claude-033 | không lỗi | - |
| claude-034 | không lỗi | - |
| claude-035 | không lỗi | - |
| claude-036 | không lỗi | - |
| claude-037 | không lỗi | - |
| claude-038 | không lỗi | - |
| claude-039 | không lỗi | - |
| claude-040 | không lỗi | - |

Nội dung mới của T4551 (đáp án phỏng vấn tiếng Việt, "### Ví dụ đời thực", gộp heading trùng) đã được review kỹ thuật: đúng API Claude/Claude Code, không bịa flag/mặc định, markup hợp lệ, không lẫn chữ nước ngoài. Không có lỗi kiến thức cần sửa. `node --check js/data/q-claude.js` OK, `node scripts/build-light-index.js` OK, `node scripts/validate.js` không báo lỗi cho q-claude.js, `node scripts/check-owned.js tasks/T4551R-review.md` → check-owned: OK.
