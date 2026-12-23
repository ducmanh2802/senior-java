# T4262R — Fact-check nội dung mới của T4262

Status: DONE
Agent: opencode
Owns: `js/data/labs-review.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4262 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Review toàn bộ js/data/labs-review.js (27 lab review; lab-review-026 "Hoàn tiền đơn hàng" và lab-review-027 "Client gọi đối tác thanh toán" là nội dung mới của T4262, cả hai đã có trong working tree).

Kết quả kiểm tra kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ, markup, ký tự lạ): **không có lỗi kiến thức**. Mã PR trong artifacts là nội dung bị review (gồm lỗi cố định); các phần answer/rubric đã xác định đúng vấn đề và đề xuất sửa khớp AGENTS.md (Java 17/21, Spring Boot 3.3, Hibernate 6, PostgreSQL 15, Kafka 3.x: self-invocation @Transactional, N+1, idempotency, outbox/AFTER_COMMIT, ShedLock, compareTo BigDecimal, múi giờ Asia/Ho_Chi_Minh, PCI-DSS không log thẻ/token, timeout RestClient, Caffeine atomic cache…).

- node scripts/validate.js js/data/labs-review.js → `OK — không có lỗi.` (exit 0)
- node scripts/check-owned.js tasks/T4262R-review.md → `check-owned: OK (js/data/labs-review.js)`
- Không chỉnh văn phong/độ dài/bố cục theo chỉ thị task; không thêm/xoá mục.
- Lỗi pre-existing ở js/data/clean.js (clean-010.explain: inline code {{ }} lồng nhau) không thuộc file sở hữu (clean.js do task mục 18 sở hữu), không được sửa theo quy tắc quyền sở hữu; validate toàn repo vẫn báo lỗi đó nhưng không liên quan đến file này.
