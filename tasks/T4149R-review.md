# T4149R — Fact-check nội dung mới của T4149

Status: DONE
Agent: opencode
Owns: `js/data/quiz-osnet.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4149 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

- qz-osnet-087: sửa lỗi chữ lẫn tiếng ngoài "đừng sorpresa quando" → "đừng ngạc nhiên khi" trong Senior tip; sửa typo "tcpbug" → "tcpdump" trong đáp án D (explain).
- Các câu hỏi mới qz-osnet-086..095 đã review kỹ thuật (TCP/SACK, checksum offload, /etc/hosts + JVM DNS cache, HTTP/2 GOAWAY, K8s same-node networking, TCP Reno, chunked encoding, half-open connection, TCP_CORK/NODELAY, traceroute/ICMP): không còn lỗi kiến thức, markup đúng (không backtick/${}, multi có "(Chọn 2)", answer index hợp lệ).
- node scripts/validate.js → OK. node scripts/check-owned.js → OK.
