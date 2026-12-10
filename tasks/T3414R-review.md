# T3414R — Fact-check nội dung mới của T3414

Status: DONE
Agent: opencode
Owns: `js/data/q-devops.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3414 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- devops-265: sửa mâu thuẫn nội bộ — trước đó vừa nói sửa logic trong payment-api chỉ build chính nó, vừa nói tập ảnh hưởng gồm cả api-gateway vô điều kiện. Đã nêu rõ gateway chỉ vào tập ảnh hưởng khi đổi hợp đồng API mà gateway tích hợp.
- devops-266: sửa mặc định sai — image distroless biến thể `:nonroot` dùng UID/GID 65532 của tài khoản `nonroot`, không phải 65534 (đó là `nobody`). Đã đổi đồng bộ 65534 → 65532 ở định nghĩa, `COPY --chown`, `USER`, `runAsUser`, `fsGroup` và phần giải thích (đối chiếu nguồn chính thức GoogleContainerTools/distroless: `NONROOT = 65532`, `NOBODY = 65534`).
- devops-267: không có lỗi kiến thức (golden signals, phân tầng page/ticket theo triệu chứng vs bão hòa, lag Kafka và ngưỡng đều đúng bản chất; tên metric trong mẫu alert là tên minh họa rút gọn).
- Kiểm tra: `node --check js/data/q-devops.js` đạt; `node scripts/validate.js` không báo lỗi nào thuộc q-devops.js. Validate toàn cục hiện chưa OK do lỗi ngoài phạm vi sở hữu trong worktree dùng chung (lỗi cú pháp `lessons-collections.js`, file lạ `q-sql.js.bak`, các index sinh sẵn cũ từ task khác); bản HEAD qua `bash scripts/verify-staged.sh HEAD` đạt OK.
