# T4026R — Fact-check nội dung mới của T4026

Status: DONE
Agent: opencode
Owns: `js/data/q-security.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4026 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Đã review toàn bộ câu hỏi bảo mật mới (security-001 đến security-024) do T4026 thêm vào `js/data/q-security.js`. Nội dung đúng kỹ thuật theo Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15. Không phát hiện lỗi API/flag bịa, mặc định sai, cơ chế ngược, số liệu vô căn cứ, lỗi markup, hay ký tự nước ngoài. Tất cả 24 câu hỏi tuân thủ schema: id duy nhất, topic khớp, level đúng, markup hợp lệ (không có backtick trong template literal, không có `${` unescape), options trùng lặp check cho quiz, field obligatory có présents. `node scripts/check-owned.js` → OK. `node scripts/validate.js` chỉ báo lỗi `labs-thread-test.js` (file không khai báo trong manifest, tồn tại từ trước, không thuộc task này) — lỗi sẵn có trong worktree chung, không liên quan đến `q-security.js`. File `q-security.js` đã được verify `node --check` trùng khớp, không có lỗi cú pháp template literal.
