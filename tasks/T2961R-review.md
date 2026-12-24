# T2961R — Fact-check nội dung mới của T2961

Status: DONE
Agent: opencode
Owns: `js/data/lessons-security.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T2961 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Đã review 8 bài học mới (lesson-security-023 đến lesson-security-030). Kết quả:
- Không có lỗi kỹ thuật: tham số Argon2id (t=3, m=64MB, p=4) đúng OWASP 2023; JWT exp boundary (now >= exp) đúng RFC 7519; AES-GCM IV 12 byte; PBKDF2 600k iterations; so sánh constant-time bằng MessageDigest.isEqual; HKDF không bị lạm dụng; JWKS cache TTL + refresh 1 lần; algorithm confusion bị chặn đúng (whitelist alg, không fallback HMAC).
- Không có lỗi markup: dùng {{code}} cho inline code, ~~~java cho code block, ### cho heading, > cho tip, bảng markdown đúng chuẩn, không có backtick hay ${ trong template literal.
- Không có chữ nước ngoài lẫn vào (kiểm tra CJK unified ideographs: không có).
- Validation errors hiện tại: chỉ có lỗi "related" field trỏ đến question ID không tồn tại — đây là lỗi sẵn có của toàn repo (tất cả lessons đều bị), không do bài mới gây ra. Build-light-index fail do lỗi cú pháp sẵn có ở q-java.js (không thuộc file mình sở hữu). Theo AGENTS.md §3 không sửa file người khác.
