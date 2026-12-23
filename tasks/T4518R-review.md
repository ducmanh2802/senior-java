# T4518R — Fact-check nội dung mới của T4518

Status: DONE
Agent: opencode
Owns: `js/data/q-devops.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4518 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHƯA có kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Không có lỗi - đã rà soát toàn bộ diff của T4518 trong `js/data/q-devops.js` (Senior tips, mở rộng text, Víêm thực về HA etcd/K8s, sửa nguyên văn Istio native sidecar); không tìm thấy lỗi kỹ thuật nào: các API/flag dùng đúng ({{...}} placeholders đúng định dạng {{...}} và {{...}}), cơ chế mô tả đúng hướng, số liệu hợp lệ, markup chuẩn, không có ký tự Trung/Nhật/Hàn. `node scripts/validate.js` → OK; `node scripts/check-owned.js tasks/T4518R-review.md` → check-owned: OK.
