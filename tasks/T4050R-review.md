# T4050R — Fact-check nội dung mới của T4050

Status: DONE
Agent: opencode
Owns: `js/data/q-security.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4050 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Diff của T4050 chỉ bắt vào 2 câu trả lời mẫu (không thêm câu hỏi mới, không đổi schema):
- `security-098` (brute force OTP/login): đoạn "Trả lời mẫu khi phỏng vấn" được viết lại chi tiết hơn (3 lớp rate limit IP/account/device fingerprint, soft lockout + exponential backoff, Redis INCR+TTL atomic, sliding window, OTP single-use TTL 3–5 phút, constant-time compare, anti-SMS bombing cooldown/cap/CAPTCHA/alert cost, fail-closed login/fail-open read, correlation id).
- `security-100` (WebAuthn/Passkey): đoạn "Trả lời mẫu khi phỏng vấn" được viết lại (public-key crypto, origin binding, credential stuffing bị chặn vì không có mật khẩu, lưu public key + credential ID + counter, WebAuthn4J, sau verify vẫn cấp session/JWT, fallback OTP email).

Kết quả review: không tìm thấy lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), không lỗi markup (không backtick, không `${` trong template literal), không ký tự Trung/Nhật/Hàn lẫn vào. Nội dung đúng với Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x bối cảnh chung.
`node --check js/data/q-security.js`: OK. `node scripts/validate.js`: không báo lỗi nào thuộc js/data/q-security.js (các lỗi/cảnh báo còn lại của repo — labs-thread-test.js chưa khai báo manifest, index-light/search/related-index cũ, lesson-jpa thiếu trong PATH — nằm outside file sở hữu, trước đó đã tồn tại). `node scripts/check-owned.js tasks/T4050R-review.md`: check-owned: OK.
