# T4070R — Fact-check nội dung mới của T4070

Status: DONE
Agent: opencode
Owns: `js/data/q-aws.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4070 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Lỗi đã sửa (chỉ nội dung mới của T4070, ids aws-154..aws-162; nội dung đã có ở HEAD không đụng):
- aws-154: `HikariConfig.setValidationQuery()`/`setTestOnBorrow()` đã bị gỡ trong HikariCP 5 (Spring Boot 3) → đổi thành `setConnectionTestQuery("SELECT 1")`, xoá `setTestOnBorrow(true)`.
- aws-157: sai cơ chế Spot — ECS gửi SIGKILL sau `stopTimeout` (mặc định 30s), không phải sau 120s (120s là thời gian cảnh báo trước). Sửa thời gian chờ shutdown hook 110s → 25 giây trong tóm tắt, cơ chế, mã Java, trả lời mẫu, Senior tip, ví dụ đời thực và follow-up; bổ sung lưu ý tăng stopTimeout nếu cần lâu hơn.
- aws-159: sơ đồ seq gán sai hành động promote DB / scale task cho Route53 → sửa actor và mũi tên; sửa lỗi gõ "2 len 20" → "2 lên 20".
- aws-160: số liệu chi phí Lambda sai nội bộ (5.184.000 GB-giây là con số của 10 req/s, không phải 200 req/s) → sửa GB-giây và USD/x tháng cho Fargate (~160), EKS (~220), Lambda (~1.800 / ~90) theo mức xấp xỉ ap-southeast-1.
- aws-162: sai mặc định JVM `networkaddress.cache.ttl` (là -1 = cache mãi, không phải 30-60 giây) → sửa; sơ đồ seq gán sai promote/scale cho Route53 → sửa actor và mũi tên.

Lỗi validate còn lại là đã có ở HEAD, không phải do task này và nằm ngoài file sở hữu: `labs-thread-test.js`, `quiz-spring_fixed.js` không khai báo trong `js/core/data-manifest.js`; `path.js`/`related-index.js`/`search-index.js` đã cũ. `js/data/q-aws.js` sạch: validate không báo lỗi file này, `check-owned: OK`.
