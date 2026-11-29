# T2959R — Fact-check nội dung mới của T2959

Status: DONE
Agent: opencode
Owns: `js/data/q-aws.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T2959 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- Không có lỗi cú pháp/markup; `node --check js/data/q-aws.js` OK; `node scripts/validate.js` không báo lỗi nào cho `q-aws.js` (các lỗi còn lại thuộc file khác/task khác, không sở hữu).
- Sửa 2 lỗi kiến thức ở **aws-110**:
  - Mô tả failover Aurora Global bị ngược: "tự động (managed planned failover)" → sửa thành "thủ công (managed planned failover) hoặc tự động (unplanned failover khi region chính sự cố)" (managed planned failover là thao tác có chủ đích, không phải tự động).
  - Bỏ số liệu vô căn cứ "Bank Indonesia yêu cầu RTO < 4h" → "đạt yêu cầu regulator về RTO/RPO".
- aws-108, aws-109: không có lỗi kiến thức (số liệu EKS control plane 73 USD/tháng, giới hạn partition DynamoDB ~3000 RCU/1000 WCU, write sharding, GSI projection, RPO/RTO, cross-region ~0.02 USD/GB đều đúng). Không chỉnh văn phong/bố cục.
