# T3436R — Fact-check nội dung mới của T3436

Status: DONE
Agent: opencode
Owns: `js/data/q-devops.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3436 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- devops-270: sửa lỗi ánh xạ tên biến môi trường Spring Boot relaxed binding. Property `app.datasource-url` gắn env `APP_DATASOURCE_URL` (không phải `SPRING_DATASOURCE_URL` — đó là `spring.datasource.url`). Đã sửa comment trong code block và prose "(APP_DATASOURCE_URL, APP_PAYMENT_API_BASE_URL)". Tương tự `paymentApiBaseUrl` → `APP_PAYMENT_API_BASE_URL`.
- devops-268, devops-269: không có lỗi kỹ thuật (cú pháp ~~~seq hợp lệ, SseEmitter/preStop/probe/SSE graceful shutdown, shadow vs canary, SLO + mẫu tuyệt đối đã kiểm tra).
- Unblocker (nội dung bỏ dang từ lần chạy T3436 trước, file không sở hữu): q-aws.js xóa backtick thô trong aws-127 (dùng {{socket-timeout}}) để build-light-index.js chạy được; sinh lại js/data/index-light.js theo AGENTS.md §6.
- Cảnh báo validate không liên quan task này, không sửa (file khác): q-java.js core-109, q-banking.js banking-141..144 (đáp án ngắn), path.js (bài học ngoài PATH), related-index.js/search-index.js (stale do build script không deterministic, chỉ warning).
- validate.js → OK — không có lỗi.