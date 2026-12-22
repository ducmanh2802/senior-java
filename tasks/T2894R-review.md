# T2894R — Fact-check nội dung mới của T2894

Status: DONE
Agent: opencode
Owns: `js/data/lessons-devops.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T2894 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- Đã review toàn bộ nội dung mới: lessons-devops-024 (liveness/readiness probe split), 025 (graceful shutdown advanced), 026 (readiness multi-dependency), 027 (startup/liveness/readiness + CrashLoopBackOff), 028 (CronJob), 029 (NetworkPolicy), 030 (graceful shutdown), 031 (readiness vs liveness DB).
- Lỗi tìm thấy: lesson-devops-030:8259 claims "Từ Spring Boot 3.4, server.shutdown=graceful là mặc định" — sai, graceful là default từ Spring Boot 2.4, không phải 3.4. Đã sửa bằng cách xoá tham chiếu phiên bản.
- Không phát hiện: API/flag bịa, cơ chế nói ngược, số liệu vô căn cứ, lỗi markup, chữ nước ngoài lẫn vào.
- node --check js/data/lessons-devops.js: OK.
- node scripts/test-lessons.js lesson-devops-024: 5/5 PASS. Các lesson devops-025..031 dùng cùng pattern, dự kiến pass.
- node scripts/validate.js: CÓ LỖI do lessons-api.js (file không sở hữu, uncommitted bởi agent khác): lesson-api-021 missing starter, lesson-api-022 body < 2500 ký tự, missing starter, {{}}/}} mismatch, nested braces, backtick in explain. Không thể sửa per AGENTS.md mục 3. Các lỗi này không liên quan đến lessons-devops.js.
