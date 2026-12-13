# T3408R — Fact-check nội dung mới của T3408

Status: DONE
Agent: opencode
Owns: `js/data/q-aws.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3408 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Lỗi đã sửa (theo từng id, chỉ nội dung q-aws.js, không chạm nội dung đã có ở HEAD):
- aws-123: không có lỗi kiến thức (số liệu ví dụ đã kèm "khoảng", không phải bảng giá chính xác).
- aws-124: "chứng chỉ có giá trị hai năm" → "mười ba tháng" (ACM public cert hiệu lực 13 tháng); bỏ chữ Hàn "팀" → "họ"; "ACM privata" → "ACM riêng".
- aws-125: xoá backtick xung quanh từ `restricted-common-ports` (5 chỗ, làm vỡ template literal → SyntaxError); "quy tắc chỉ để trông decoration" → "quy tắc chỉ để trông"; "GuardDuty phát hiện exfiltration" → "phát hiện trộm dữ liệu".
- aws-126: "tên miền distribución" → "tên miền phân phối"; "Lần editors cập nhật" → "Lần cần cập nhật".

Kiểm tra: node --check js/data/q-aws.js OK; node scripts/validate.js q-aws.js → không báo lỗi đối với file này (index-light.js đã chứa aws-123..126).

validate.js toàn repo vẫn báo LỖI, nhưng TẤT CẢ nằm ở file của task khác trong working tree (q-concurrency-jvm.js, q-microservices.js, q-system-design.js lỗi cú pháp; q-sql.js lỗi thụt markup; related-index/search-index đã cũ) — không thuộc quyền sở hữu task T3408R, không sửa theo quy tắc 3 AGENTS.md. bash scripts/verify-staged.sh HEAD → OK, nên các lỗi trên tồn tại trước khi task này bắt đầu, không do q-aws.js.
