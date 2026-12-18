# T4060R — Fact-check nội dung mới của T4060

Status: DONE
Agent: opencode
Owns: `js/data/q-microservices.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4060 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Lỗi đã sửa (theo diff HEAD → working tree, 2 id):
- microservices-161: Sửa mô tả mTLS STRICT sai — cũ viết "service Java cũ không gửi certificate sẽ bị từ chối handshake" (gישה cho Java app tự xử lý TLS, sai với Istio sidecar model). Mới: "sidecar không có/không nhận được chứng chỉ workload thì kết nối bị từ chối"; bổ sung "nếu app tự bật TLS mà không tin CA của Istio thì có thể gặp SSLHandshakeException". Cơ chế đúng: sidecar Envoy gánh mTLS, không phải app Java.
- microservices-170: Sửa chữ tiếng Việt không dấu lẫn vào (tiếng nước ngoài viết không dấu) trong 4 chỗ: tiêu đề seq diagram "man hinh tong quan" → "màn hình tổng quan"; tiêu đề phần "Vi du ma Java" → "Ví dụ mã Java"; chú thích Java "va" → "và", "dung" → "dùng"; chú thích Java "KHONG duoc goi mang khac" → "không được gọi mạng khác".

Không có lỗi kiến thức kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ) trong nội dung mới. Không chỉnh văn phong, độ dài, bố cục. Không thêm/xoá mục.
