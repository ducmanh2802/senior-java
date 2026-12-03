# T3344R — Fact-check nội dung mới của T3344

Status: DONE
Agent: opencode
Owns: `js/data/q-osnet.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3344 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- osnet-016: Sửa lỗi kỹ thuật — ndots=5 là giá trị K8s đặt mặc định trong /etc/resolv.conf của Pod (không phải default của glibc; glibc mặc định là ndots:1).
- osnet-019: Sửa typo — "Ứngxử lý ngay" → "Ứng xử lý ngay".
- osnet-012: Sửa typo — "làanti-pattern" → "là anti-pattern".
- osnet-014: Sửa chữ nước ngoài lẫn vào — "الضغط" (tiếng Arab) → "áp lực".
- Không có lỗi kiến thức còn lại trong osnet-011 đến osnet-020 (TLS, mTLS, SNI, TLS handshake CPU, DNS cache, K8s DNS, HTTP/1.1-2-3, gRPC LB, conntrack, Happy Eyeballs).
- node scripts/validate.js: q-osnet.js không báo lỗi (các LỖI còn lại nằm trong lessons-*.js, không thuộc quyền sở hữu task này).
