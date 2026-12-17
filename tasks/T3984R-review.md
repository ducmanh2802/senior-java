# T3984R — Fact-check nội dung mới của T3984

Status: DONE
Agent: opencode
Owns: `js/data/quiz-osnet.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3984 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Fact-check qz-osnet-061 → qz-osnet-075 (nội dung mới của T3984): cơ chế context switch (pidstat cswch/nvcswch), Coffman deadlock, minor/major page fault, fd/socket, NAT/PAT, TCP 3-way handshake, CLOSE_WAIT vs TIME_WAIT, DNS bản ghi/TTL, HTTP/1.1 vs HTTP/2, TLS Finished, CIDR /26-/27, virtual thread vs platform thread, L4 vs L7 — đều đúng kỹ thuật (Java 17/21, Linux, TCP/TLS). Markup {{code}}/###/** đúng, không backtick/`${`, thuật ngữ kỹ thuật giữ tiếng Anh theo quy ước. Không có lỗi kiến thức cần sửa, không chỉnh văn phong/bố cục. validate.js → OK, check-owned.js → OK.