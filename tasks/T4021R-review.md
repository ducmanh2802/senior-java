# T4021R — Fact-check nội dung mới của T4021

Status: DONE
Agent: opencode
Owns: `js/data/quiz-ops.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4021 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Không có lỗi. 10 câu hỏi AWS mới (qz-aws-144 đến qz-aws-153) đều đúng kỹ thuật:
- qz-aws-144: SQS FIFO deduplication ID chỉ ngăn trùng gửi 5 phút, không thay thế handler idempotent
- qz-aws-145: SNS subscription filter policy dùng đúng cho việc lọc message theo subscriber
- qz-aws-146: Kinesis partition key đảm bảo thứ tự per-user, enhanced fan-out cho consumer độc lập, replay 24h mặc định
- qz-aws-147: Multi-AZ chỉ cùng region, read replica cross-region bất đồng bộ, promote thủ công
- qz-aws-148: SnapStart gắn snapshot vào phiên bản đã publish, invoke đầu tiên có thể vẫn cold start
- qz-aws-149: Intelligent-Tiering tự động phân tầng, không phí retrieval, có phí monitoring/object/tháng
- qz-aws-150: ECS tách execution role (hạ tầng) và task role (app), credential qua metadata
- qz-aws-151: CloudWatch Logs dùng Interface VPC Endpoint (PrivateLink), không phải Gateway endpoint
- qz-aws-152: Metric filter tạo custom metric, cần TreatMissingData tránh INSUFFICIENT_DATA
- qz-aws-153: EventBridge Schedule (cron) cho Lambda chạy theo lịch, hỗ trợ múi giờ
Validation: node scripts/validate.js → OK, check-owned: OK, node --check js/data/quiz-ops.js → OK.
