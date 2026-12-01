# T3073R — Fact-check nội dung mới của T3073

Status: DONE
Agent: opencode
Owns: `js/data/q-devops.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3073 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Lỗi đã sửa trong js/data/q-devops.js (chỉ file sở hữu của T3073R):
- devops-237 (line ~21489): "spring-core 2.7.18" là sai — 2.7.18 là phiên bản Spring Boot, artifact spring-core không bao giờ có version này; sửa thành "spring-core 5.3.x" (khớp Spring 5.3/Spring Boot 2.7 trong ví dụ).
- devops-238 (line ~21513): "l leak" → "leak".
- devops-238 (line ~21555): "khôngidoneous" (từ Anh ghép liền) → bỏ, giữ "cũ, có lỗ hổng".
- devops-239 (line ~21647): "bên whom" → "bên nào".
- devops-239 (line ~21655): "cấu hìnhGradle" → "cấu hình Gradle".

Không có lỗi markup, backtick, ${ không thoát, refs URLs, id/trùng/mã level trong q-devops.js; node --check và validate.js không báo lỗi cho file này.

Khối blast (không do T3073R sở hữu, không sửa theo luật 3 AGENTS.md): node scripts/build-light-index.js và validate.js đều lỗi do js/data/q-microservices.js trong working tree có lỗi cú pháp (backtick trong template literal tại line 12291; file này OK tại HEAD, lỗi do nội dung task khác chưa commit). Do đó index-light.js không tái sinh được và validate.js không in OK toàn repo — chặn bởi file ngoài quyền sở hữu, đã ghi nhận chứ không tự can thiệp.
