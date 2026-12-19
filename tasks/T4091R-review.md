# T4091R — Fact-check nội dung mới của T4091

Status: DONE
Agent: opencode
Owns: `js/data/q-devops.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4091 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Đã review nội dung mới `js/data/q-devops.js` (devops-293..298, phần thêm sau câu devops-292). Sửa các lỗi kỹ thuật:

- devops-293: Job 2 và bảng/mục lỗi hay gặp ghi "downstream/dependents" nhưng command dùng `-am` (also make = module phụ thuộc) → đổi thành "module phụ thuộc" cho khớp mechanism. Ví dụ "3 phút/module" với 40 module không khớp CI 25 phút → đổi thành "khoảng 12 phút cho 40 module" (10 phút compile + 12 phút integration + overhead ≈ 25 phút).
- devops-294: Dockerfile build stage dùng `eclipse-temurin:21-jre` nhưng có `./mvnw package` cần javac → đổi thành `eclipse-temurin:21-jdk`.
- devops-295: Recording rule "slow" dùng 6h/6x/30m nhưng text/policy nói ticket ≥1x trong 3d + 6h → sửa YAML thành `[3d]`, `> 1`, `for: 6h` cho khớp chính sách đã nêu.
- devops-297: Dockerfile build stage thiếu `COPY mvnw .mvn ./` nên `./mvnw` không tồn tại; runtime dùng tag `gcr.io/distroless/java:21` (không phải tag distroless chuẩn) → thêm COPY và đổi thành `gcr.io/distroless/java21-debian12`. Ví dụ "sửa một dòng code cũng push lại gần 450 MB" sai cơ chế Docker (chỉ push layer thay đổi) → sửa thành "chỉ đẩy lại layer jar thay đổi, không phải cả image 450 MB".

Không phát hiện thêm lỗi kiến thức/markup/CJK. `node scripts/build-light-index.js` đã chạy để sync `js/data/index-light.js` (file sinh, vì sửa nội dung câu hỏi làm nó cũ). `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4091R-review.md` → `check-owned: OK`. Không commit; không sửa nội dung file ngoài `js/data/q-devops.js` và file task này (chỉ regenerate file index sinh theo AGENTS.md).
