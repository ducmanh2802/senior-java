# T3188R — Fact-check nội dung mới của T3188

Status: DONE
Agent: opencode
Owns: `js/data/q-kotlin.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3188 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Nội dung mới của T3188 trong `js/data/q-kotlin.js` chỉ thay đổi heading: gỡ số thứ tự trước "### Trả lời mẫu khi phỏng vấn" và "### Ví dụ đời thực" (23 chỗ) cho nhất quán với phần còn lại của file. Không thêm/sửa nội dung kiến thức (API, flag, mặc định, cơ chế, số liệu), không lỗi markup (backtick, `${`, fence ~~~, {{}}), không chèn chữ nước ngoài.
- node --check js/data/q-kotlin.js: OK
- node scripts/validate.js js/data/q-kotlin.js: OK — không có lỗi.
Không cần sửa. Các LỖI validate khác (lessons-nextjs.js track file, related-index.js cũ) nằm ngoài file sở nhiệm của task này, không đụng.
