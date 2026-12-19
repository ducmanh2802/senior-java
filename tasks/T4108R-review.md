# T4108R — Fact-check nội dung mới của T4108

Status: DONE
Agent: opencode
Owns: `js/data/q-frontend.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4108 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Không có lỗi. Đã review 3 câu hỏi mới (frontend-053, frontend-054, frontend-055) trong js/data/q-frontend.js: toàn bộ các khái niệm kỹ thuật (history.replaceState/pushState/popstate, query params, Vue Router 4, virtual scroll + infinite scroll, Jakarta Bean Validation @AssertTrue, BindingResult) đúng, không bịa API/số liệu, markup `~~~`/`{{}}` hợp lệ, không có backtick/`${` nào làm vỡ template literal, không có chữ nước ngoài ngoài thuật ngữ kỹ thuật. Không chỉnh văn phong, độ dài, bố cục; không thêm/xoá mục; không sửa nội dung đã có ở HEAD.
node scripts/build-light-index.js → OK; node scripts/validate.js → OK; node scripts/check-owned.js → OK.