# T4242R — Fact-check nội dung mới của T4242

Status: DONE
Agent: opencode
Owns: `js/data/q-aws.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4242 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Không có lỗi. Đã review toàn bộ nội dung mới của T4242 trong `js/data/q-aws.js` so với HEAD (các hunk diff từ câu trả lời phỏng vấn, HikariCP container, SQS/Kinesis/MSK, DynamoDB Streams, Lambda SnapStart, Secrets Manager, IRSA/EKS Pod Identity, CodeDeploy blue/green, cross-account S3, Bedrock, tối ưu chi phí AWS): không có lỗi kỹ thuật (API/flag, mặc định, cơ chế, số liệu), không lỗi markup, không chữ nước ngoài lẫn vào. Không sửa nội dung đã có ở HEAD, không thêm/xoá mục. `node --check js/data/q-aws.js` OK, `node scripts/build-light-index.js` OK, `node scripts/validate.js` → OK — không có lỗi, `node scripts/check-owned.js tasks/T4242R-review.md` → check-owned: OK.
