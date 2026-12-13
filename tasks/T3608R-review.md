# T3608R — Fact-check nội dung mới của T3608

Status: DONE
Agent: opencode
Owns: `js/data/q-java.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3608 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

- Không có lỗi: phần mới của T3608 trong `js/data/q-java.js` chỉ gồm 2 nhãn `seen`, đã đối chiếu trực tiếp với bài Viblo nguồn (xuất bản 20/05/2025, URL mở được):
  - `collections-003` — Naver, 2025, technical: bài kể vòng technical của Naver có hỏi "ArrayList khác LinkedList thế nào" — khớp câu hỏi và công ty.
  - `modern-001` — NAB, 2025, technical: bài kể NAB hỏi "Java 8 có gì mới, stream hoạt động ra sao" — khớp chủ đề Stream/lazy evaluation của câu và công ty.
- Không sửa nội dung nào trong `js/data/q-java.js` (không có API/flag bịa, mặc định sai hay cơ chế nói ngược trong phần mới; phần mới không chứa markup).
- `node scripts/validate.js` → `OK — không có lỗi.` (3 cảnh báo index cũ là việc có sẵn của file khác trong worktree, không thuộc file sở hữu); `node scripts/check-owned.js tasks/T3608R-review.md` → `check-owned: OK`.

