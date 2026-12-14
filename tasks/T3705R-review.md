# T3705R — Fact-check nội dung mới của T3705

Status: DONE
Agent: opencode
Owns: `js/data/q-devops.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3705 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- devops-275: không phát hiện lỗi kỹ thuật (định nghĩa p50/p95, thuật toán LPT, code ShardPlanner, forkCount/JIT/Testcontainers, sàn shard đều đúng) — giữ nguyên.
- devops-276: (1) Định nghĩa CA bị đồng nhất với danh sách chứng chỉ: sửa thành CA là tổ chức ký phát, root certificate của họ nằm trong truststore. (2) Dockerfile thiếu bước đưa partner-ca.crt vào builder stage và keytool tạo truststore trống từ đầu sẽ làm mất toàn bộ CA công cộng mặc định của JDK: sửa thành COPY cert vào builder, copy cacerts gốc rồi mới import CA nội bộ. (3) Stage cuối COPY truststore.jks từ build context thay vì --from=builder nên truststore tạo ở builder bị bỏ: đã sửa COPY --from=builder. Câu giải thích truststore riêng sửa tương ứng.
- devops-277: (1) Recording rule dùng nhãn service/reason/status trên http_server_requests_seconds — các nhãn này không phải nhãn mặc định của bộ đo HTTP chuẩn và bộ lọc reason!~ trên series không có nhãn sẽ khớp tất cả, làm vô hiệu việc loại trừ: chuyển sang metric hành trình gateway tự phát payment_journey_requests_seconds với nhãn outcome/reason, ghi rõ điều kiện instrumentation. (2) Một recording rule cửa sổ 30m không thể phục vụ các cửa sổ burn-rate 5m/1h/6h/24h/3d: sửa thành mỗi cửa sổ một recording rule từ cùng cặp bộ đếm. (3) Bảng burn-rate ghi burn 6x/6h tiêu "5% trong một giờ" sai đơn vị theo chính công thức burn × cửa sổ / 720: sửa thành "5% trong sáu giờ".
- Kiểm tra: node --check js/data/q-devops.js OK; node scripts/check-owned.js tasks/T3705R-review.md → check-owned: OK. node scripts/validate.js toàn repo tại thời điểm review đang đỏ vì js/data/q-english.js của agent khác sửa dở trong cùng worktree (lỗi cú pháp + index-light cũ), không thuộc file sở hữu của task này; phần q-devops.js đã qua validate trong check-owned.
