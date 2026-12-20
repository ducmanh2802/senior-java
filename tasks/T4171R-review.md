# T4171R — Fact-check nội dung mới của T4171

Status: DONE
Agent: opencode
Owns: `js/data/q-spring-data.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4171 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Lỗi đã sửa:
- spring-168 (line ~27626): Xóa `@AutoConfiguration` — annotation này không tồn tại trong Spring Boot. Chỉ dùng `@Configuration` + `@AutoConfigureBefore/After/Order`.
- spring-168 (line ~27653): Sửa lỗi đánh máy "ch đè" → "ghi đè" trong bảng trade-off của `@AutoConfigureOrder`.
Không có lỗi kỹ thuật khác trong spring-169, spring-170.
`check-owned: OK` cho `js/data/q-spring-data.js`.
`build-light-index.js` không thể chạy do lỗi cú pháp sẵn có trong `lessons-jvm.js` (không thuộc sở hữu task này, không thể sửa), nên `index-light.js` vẫn cũ — chặn `validate.js` đạt OK hoàn toàn.
