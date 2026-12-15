# T3821R — Fact-check nội dung mới của T3821

Status: DONE
Agent: opencode
Owns: `js/data/quiz-spring.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3821 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- Đã fact-check toàn bộ nội dung mới của T3821 trong `js/data/quiz-spring.js` (10 câu `qz-security-078` → `qz-security-087`) theo chuẩn Spring Boot 3 / Spring Security 6 / OAuth 2.0. Sửa 2 lỗi kiến thức, không đổi đáp án đúng, không đổi văn phong/bố cục:
  - `qz-security-078`: phần "Cách sửa đúng" chỉ nêu chain web catch-all gắn `@Order(2)` mà không nói thứ tự của chain API — chain không gắn `@Order` mặc định ở mức ưu tiên thấp nhất nên gợi ý đó chưa đủ để chain web đứng cuối. Đã sửa thành đặt rõ chain API là `@Order(1)`, chain web `@Order(2)`.
  - `qz-security-083`: explain viết "đoạn log rò rỉ chứa cả code lẫn verifier" — access log của request `/authorize` chỉ chứa `code_challenge` (chính là verifier khi dùng `plain`); authorization code chỉ xuất hiện ở redirect response/callback sau đó. Đã sửa thành: log lộ sẵn verifier, attacker cần đồng thời chặn được code (ví dụ từ redirect) mới đổi được token — khớp với phương án đúng đã nêu điều kiện này.
- Các câu còn lại (`qz-security-079` lệch đồng hồ/`nbf`/leeway, `080` algorithm confusion RS256→HS256, `081` refresh token rotation race + khoảng dung nạp, `082` CSRF với JWT trong cookie/STATELESS, `084` authorization code dùng lại theo RFC 6749 mục 4.1.2, `085` timing side-channel + dummy hash, `086` SQL injection qua ORDER BY, `087` IDOR lồng nhau): kiểm tra đáp án, cơ chế, API/flag và dẫn chứng đều đúng kỹ thuật, không có lỗi cần sửa.
- Kiểm nhận: `node --check js/data/quiz-spring.js` OK; `node scripts/validate.js` in `OK — không có lỗi.` (các cảnh báo path/related-index/search-index có sẵn từ dữ liệu của task khác trong worktree, không thuộc file sở hữu); `node scripts/check-owned.js tasks/T3821R-review.md` in `check-owned: OK`. Chỉ sửa explain của 2 câu trên nên id/topic/level không đổi, không cần sinh lại `index-light.js`.
