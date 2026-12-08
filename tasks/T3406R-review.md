# T3406R — Fact-check nội dung mới của T3406

Status: DONE
Agent: opencode
Owns: `js/data/q-security.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3406 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Đã review 4 câu hỏi mới (security-122, 123, 124, 125):
- security-122: BCrypt vs MD5/SHA-256/AES — kiến thức đúng (hash vs mã hoá, cost factor, salt, AES reversible, Argon2id tip)
- security-123: Session cookie vs JWT — kiến thức đúng (server-side vs stateless, HttpOnly cookie, logout/revoke, CSRF, BFF/refresh rotation)
- security-124: SQL Injection — kiến thức đúng (PreparedStatement cơ chế, bypass ORDER BY/LIKE/dynamic identifiers, whitelist)
- security-125: HTTPS/TLS — kiến thức đúng (handshake 3 giai đoạn, certificate.verify, AES-GCM, Spring Boot PEM config, mTLS/HSTS/OCSP)

Không phát hiện lỗi kỹ thuật, API/flag bịa, mặc định sai, cơ chế ngược, số liệu vô căn cứ. Không có lỗi markup (không backtick, không `${`). Có chút bất nhất nhỏ về trình bày (security-122 nhắc SHA-1 ngoài SHA-256, security-125 ghi "3 bước" liệt kê 4 mục) nhưng KHÔNG phải lỗi kiến thức. Theo hướng dẫn: không chỉnh văn phong/bố cục. Kết luận: **không có lỗi**.
