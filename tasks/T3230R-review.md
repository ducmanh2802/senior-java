# T3230R — Fact-check nội dung mới của T3230

Status: DONE
Agent: opencode
Owns: `js/data/quiz-cca-2.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3230 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Không có lỗi kiến thức. Nội dung mới của T3230 (các câu qz-ccaf-047..051) chỉ chỉnh cho phương án nhiễu hợp lý hơn và làm rõ giải thích; mọi khẳng định kỹ thuật đều đúng:
- qz-ccaf-047: ngữ cảnh phiên có giới hạn, phần đầu bị lược bỏ khi quá dài; CLAUDE.md nạp lại mỗi phiên; mở phiên mới với tóm tắt — đúng.
- qz-ccaf-048: hook gắn sự kiện công cụ; "fail closed" = hiện lỗi, yêu cầu sửa/bỏ qua có ý thức, không giả thành công — đúng.
- qz-ccaf-049: nhiều phiên không tự hợp nhất, không khóa tệp; CLAUDE.local.md là tệp hướng dẫn local, không phải cơ chế khóa — đúng.
- qz-ccaf-050: căn chỉnh mức phân tích theo độ phức tạp; lời hứa của mô hình không phải bằng chứng — đúng.
- qz-ccaf-051: bí mật không để trong CLAUDE.md/settings; dùng biến môi trường/secret manager — đúng.
Markup hợp lệ (dùng {{CLAUDE.md}}, không backtick/`${`), chỉ mục đáp án 0..3 hợp lệ. `node --check` OK. Không sửa nội dung ở HEAD, không thêm/xoá mục.

Lưu ý validate: `node scripts/validate.js` hiện còn lỗi KHÔNG thuộc file này — `lessons-nextjs.js` (file ?? untracked của agent khác, chứa lesson-frontend-001..006 sai chỗ) và cảnh báo index cũ (`index-light.js`, `related-index.js` do agent khác sửa). `quiz-cca-2.js` không có lỗi nào trong validate.
