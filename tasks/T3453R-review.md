# T3453R — Fact-check nội dung mới của T3453

Status: DONE
Agent: opencode
Owns: `js/data/q-aws.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3453 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Reviewed new content T3453 in js/data/q-aws.js (aws-130, aws-131, aws-132). Không có lỗi kiến thức, markup, hoặc chữ nước ngoài cần sửa: hạn chế Lambda 15 phút, EKS control plane ~$73/tháng, DynamoDB 1000 WCU/partition, khoá KMS thuộc một vùng, Aurora failover qua DNS, mã SDK v2 chính xác; `**Tóm tắt:**` đầu, `> Senior tip:` cuối, 3 follow-up, bảng và code block hợp lệ, không backtick/`${` bên trong nội dung, id aws-130→132 liên tiếp sau aws-129. `node --check js/data/q-aws.js` OK; validate.js không báo lỗi nào về q-aws/aws-13*.
repo-wide validate.js không in "OK" do lỗi trước đó ở file không sở hữu: lessons-microservices.js lỗi cú pháp (liên quan worktree khác, không được sửa theo AGENTS.md §3) và index-light/related-index/search-index đã cũ (build-light-index.js bị crash do lessons-microservices.js).