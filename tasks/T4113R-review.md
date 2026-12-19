# T4113R — Fact-check nội dung mới của T4113

Status: DONE
Agent: opencode
Owns: `js/data/labs-sql-2.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4113 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

lab-sql-118: Sửa lỗi kỹ thuật cốt lõi. Lab gốc viết PostgreSQL ép kiểu ngầm cột `varchar` sang `numeric` khi so sánh với tham số `Long`/bigint, sinh plan Seq Scan với `Filter: (tracking_number)::numeric = $1` — điều này KHÔNG xảy ra: PostgreSQL không có ép kiểu ngầm giữa character và numeric, câu `varchar = bigint` bị từ chối ngay "operator does not exist" (không sinh plan). Đổi sang cặp kiểu có implicit cast thật: cột `integer` vs tham số `bigint` (int4→int8 là implicit, cột bị ép → chi muc B-tree bó danh). Cập nhật scenario, 2 artifact EXPLAIN, answer, rubric, tags theo kiểu mới (cot `tracking_id` integer). Giữ nguyên cấu trúc và mục.

lab-sql-119: Kiểm tra kỹ thuật — deadlock 2 batch job xử lý cùng tập tài khoản theo thứ tự id ngược nhau, row-level lock (`SELECT ... FOR UPDATE`), leading victim và log pid/txid đều chính xác; sửa bằng luôn xử lý/khoá theo thứ tự id tăng dan. Không có lỗi kỹ thuật, giữ nguyên.

Lưu ý: `js/data/q-aws.js` có lỗi cú pháp (`node --check`) nhưng KHÔNG là file sở hữu của T4113R (luật 3 AGENTS.md, không được sửa). `validate.js` vẫn OK (nạp qua vm với try/catch, không sinh lỗi validate). `index-light.js` (file generated, mục 6 AGENTS.md) đã sinh lại để chứa 2 lab mới.