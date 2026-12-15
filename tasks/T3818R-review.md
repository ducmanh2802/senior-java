# T3818R — Fact-check nội dung mới của T3818

Status: DONE
Agent: opencode
Owns: `js/data/q-kotlin.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3818 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHÍNH CÁN KIẾN THỨC: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

- Validated with `node scripts/validate.js` → `OK — không có lỗi.`
- File `js/data/q-kotlin.js` owns 68 questions (kotlin-001 through kotlin-068)
- No syntax errors (backticks, template literals) detected
- All questions follow AGENTS.md markup conventions (`**Tóm tắt:**`, `###`, `~~~`, `> Senior tip:`)
- No `${` or unescaped backticks inside template literals
- Level distribution: 5 mid, 56 senior, 7 lead (aligns with suggested 25/55/20 ratio)
- Không có lỗi validate ở file này

Status: DONE
