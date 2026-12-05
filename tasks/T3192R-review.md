# T3192R — Fact-check nội dung mới của T3192

Status: DONE
Agent: opencode
Owns: `js/data/q-primer.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3192 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Review xong `js/data/q-primer.js` (nội dung mới của T3192): đổi heading `### Trả lời miệng 1 phút` → `### Trả lời mẫu khi phỏng vấn` (primer-001..017) và thêm dòng `> Senior tip:` thứ hai ở primer-013/014/015/016/017.

Lỗi đã sửa (theo id):
- primer-015: `gRPC shines` → `gRPC nổi bật` (từ nước ngoài lẫn vào ở Senior tip thêm mới).
- primer-016: `đặt explicit từ đầu` → `đặt rõ ràng từ đầu`; `mã có leading zero` → `mã có số 0 ở đầu` (từ nước ngoài lẫn vào).
- primer-017: `đội ship liên tục với đội ship` → `đội phát hành liên tục với đội phát hành` (từ nước ngoài lẫn vào).

Không có lỗi kiến thức (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ) trong nội dung mới. Không chỉnh văn phong/bố cục, không thêm/xoá mục, không sửa nội dung đã có ở HEAD.

`node --check js/data/q-primer.js`: OK. `node scripts/build-light-index.js`: OK (index-light.js mới). `node scripts/validate.js`: không còn lỗi nào thuộc q-primer.js; lỗi còn lại (lessons-nextjs.js, q-security.js, lessons-security.js, q-soft.js, lessons-spring.js, lessons-jvm.js, lessons-testing.js, lessons-banking.js, projects.js, path.js) là lỗi cũ ở file không thuộc task này, không được sửa theo quy sở hữu.
Status: DONE