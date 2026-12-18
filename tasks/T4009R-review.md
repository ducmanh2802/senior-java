# T4009R — Fact-check nội dung mới của T4009

Status: DONE
Agent: opencode
Owns: `js/data/q-frontend.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4009 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Lỗi đã sửa (chỉ nội dung mới của T4009, ids frontend-050/051/052):
- frontend-050: "Store dễ c-coupled" → "Store dễ bị phụ thuộc chặt chẽ" (từ Anh lẫn vào); "UI không hiển dữ liệu sai" → "hiển thị"; "UI hiển dữ liệu giả" → "hiển thị"; "badge hiển sai" → "hiển thị"; "Hệ thống bán s-é-commerce" → "Hệ thống thương mại điện tử" (token hỏng).
- frontend-051: "Mất focus, disoriented" → "Mất focus, người dùng bị lạc hướng" (từ Anh lẫn vào).
- frontend-052: không có lỗi kiến thức/markup.
Markup đã kiểm tra: không backtick, không `${`, fences ~~~ đóng đúng, id topic-frontend hợp lệ.
`node --check` OK, `node scripts/build-light-index.js` OK, `node scripts/validate.js` không báo lỗi tên file này (lỗi labs-thread-test.js là file không khai báo trong manifest, tồn tại từ trước, không thuộc task này), `node scripts/check-owned.js` → OK.

Status: DONE
