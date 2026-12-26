# T4688R — Fact-check nội dung mới của T4688

Status: DONE
Agent: opencode
Owns: `js/data/labs-incident.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4688 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

lab-incident-084: sửa lỗi flag `javax.net.ssl.trustStore` lấy giá trị `classpath:truststore.jks` — JSSE chỉ chấp nhận đường dẫn file cho trustStore system property, không phải classpath resource (xem mẫu đúng đã có tại cùng file:3317 `/opt/java/cacerts`). Đã đổi thành `/etc/order-service/truststore.jks`.
lab-incident-085: không có lỗi kiến thức — mặc định `networkaddress.cache.ttl` = 30s trên JDK 17 khi không có security manager đã kiểm tra đúng nguồn JDK 17 (`InetAddressCachePolicy.DEFAULT_POSITIVE = 30`); cơ chế failover DNS/HikariCP đúng.
Không thêm/xoá mục, không sửa nội dung đã có ở HEAD.
