# T3431R — Fact-check nội dung mới của T3431

Status: DONE
Agent: opencode
Owns: `js/data/q-aws.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3431 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Đã fact-check 3 câu mới aws-127/128/129 trong `js/data/q-aws.js`, sửa các lỗi kỹ thuật sau (không sửa nội dung ở HEAD, không thêm/xoá mục, không chỉnh văn phong):

- **aws-127:** (1) Interface endpoint không đi qua route prefix-list trong route table (prefix-list chỉ dành cho gateway endpoint S3/DynamoDB); traffic tới IP private của ENI endpoint theo route local trong CIDR VPC — đã sửa bước 2 mục "Cơ chế từng bước". (2) Thứ tự chấp nhận kết nối PrivateLink bị ngược: đối tác tạo interface endpoint và gửi yêu cầu, phía cung cấp (ngân hàng) mới chấp nhận — đã sửa bước 3 và tiêu đề mục "Lỗi hay gặp". (3) Bỏ khẳng định Security Group của NLB tham chiếu Security Group của endpoint phía đối tác (không tham chiếu chéo Security Group được giữa hai VPC/account khác nhau); thay bằng endpoint policy giới hạn principal ARN của đối tác. (4) CloudTrail không ghi lời gọi HTTP nghiệp vụ của đối tác qua PrivateLink (chỉ ghi API quản trị AWS như tạo/chấp nhận kết nối endpoint); đã sửa thành VPC Flow Logs + log ứng dụng/NLB cho lưu lượng qua endpoint.
- **aws-128:** (1) Thread-local không tự hết hạn sau 10 giây và không truyền sang request kế tiếp (request sau có thể chạy trên luồng khác trong thread pool, và khóa phải xóa khi transaction kết thúc để không rò rỉ sang request dùng lại luồng) — đã viết lại các bước cơ chế: set khóa trước khi transaction bắt đầu, clear ở finally/afterCompletion, và read-your-writes giữa hai request dựa trên mốc ghi ở session/cookie hoặc cột updatedAt. (2) `socket-timeout` không phải thuộc tính HikariCP và dòng `networkaddress.cache.ttl=5` đặt trong block yaml là sai chỗ — đã bỏ khỏi yaml, ghi rõ socketTimeout là thuộc tính JDBC driver đặt trong JDBC URL và TTL cache DNS đặt ở JVM lúc khởi động; sửa luôn các chỗ nhắc "HikariCP socket-timeout" và "gắn nhãn thread trong 10 giây" ở Ví dụ đời thực/Trả lời mẫu.
- **aws-129:** (1) Số học unit cost lẫn đơn vị "triệu/USD" sai: 15 triệu cho 6 triệu giao dịch không thể cho ra 2.500 USD/1 triệu giao dịch như đã viết, và "8 triệu cho 200 báo cáo = 40.000 USD/trăm nghìn báo cáo" cũng sai quy đổi — đã thống nhất theo hoá đơn 40.000 USD/tháng: thanh toán 15.000 USD/6 triệu giao dịch = 2,50 USD/1.000 giao dịch; báo cáo 8.000 USD/200 báo cáo = 40 USD/báo cáo, sau xử lý còn 2.400 USD/200 báo cáo = 12 USD/báo cáo (thay câu "giảm xuống một nửa" không khớp số liệu cũ); ví dụ "áo A/B chi 5/4 triệu USD" đổi thành 5.000/4.000 USD. (2) AWS Budgets chỉ cảnh báo chi phí/sử dụng AWS, không tự cảnh báo unit cost (chi phí chia số giao dịch của hệ thống) — đã sửa thành Budgets cho tổng chi phí/dự báo và CloudWatch alarm trên metric unit cost tự tính.

Kiểm chứng: `node --check js/data/q-aws.js` OK; `node scripts/validate.js` in `OK — không có lỗi.` (các cảnh báo còn lại về banking/path/related-index/search-index là có sẵn, không thuộc file này). Không chạy test-lessons vì task không sửa bài học. Không git commit.
