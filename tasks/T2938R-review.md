# T2938R — Fact-check nội dung mới của T2938

Status: DONE
Agent: opencode
Owns: `js/data/quiz-ops.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T2938 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Nội dung mới của T2938 trong `js/data/quiz-ops.js` (lines 6255–6448): 10 câu trắc nghiệm AWS `qz-aws-084` → `qz-aws-093` (SNS fan-out, Lambda cold start multi, Multi-AZ vs Read Replica, S3 strong consistency, ECS task IAM role, S3 Gateway VPC Endpoint, CloudWatch alarm period/evaluation, Kinesis vs SQS, EventBridge vs SNS, SQS FIFO ordering). Đã kiểm kỹ thuật, không có lỗi markup (không backtick, không `${`), không thêm/xoá mục, không sửa nội dung HEAD.

`node scripts/validate.js js/data/quiz-ops.js`: không báo lỗi nội dung câu hỏi mới. Lỗi duy nhất là `index-light.js: đã cũ` (yêu cầu chạy `node scripts/build-light-index.js`).

**BLOCKER (ngoài quyền sở hữu task này):** `node scripts/build-light-index.js` crash tại `js/data/q-frontend.js:4350` (`Unexpected token 'if'`) do backtick `\`if/then/else\`` chưa escape bên trong template literal của câu `frontend-038` — nội dung chưa commit của task khác (không phải T2938, không sở hữu file). AGENTS.md §3 rule 3 cấm sửa file không sở hữu. Cần chủ task sở hữu `q-frontend.js` sửa syntax error, sau đó chạy `node scripts/build-light-index.js` rồi `node scripts/validate.js` cho đến `OK`.
