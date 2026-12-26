# T4702 — Tách cụm câu DynamoDB hot partition trùng nhau (3/3): aws-109, aws-115, aws-121, aws-167
Status: TODO
Agent: claude
Owns: `js/data/q-aws.js`
After: T4701

## Bối cảnh
Xem phần Bối cảnh của `tasks/T4700-fix-q-aws-dynamodb-overlap-1.md`: danh sách câu "gốc" không sửa, các câu DynamoDB khác không được lặp, quy tắc giữ id/level. Đọc cả 6 câu T4700/T4701 đã viết lại (aws-051, 064, 091, 085, 094, 103) để không trùng.

## Việc cần làm (task này)
1. **aws-109** → **multi-tenant SaaS, noisy neighbor**: bảng dùng chung (pool) lấy tenantId làm partition key; một tenant lớn làm nóng partition và ảnh hưởng tenant khác. Nội dung: phân tầng tenant (pool hay silo bảng riêng); rate limit theo tenant (API Gateway usage plan, token bucket); đo chi phí theo tenant; Contributor Insights theo tenant. Hiện chỉ 2856 ký tự, cần viết đủ chuẩn.
2. **aws-115** → **vòng đời dữ liệu 5 năm**: TTL (xoá trễ, không tốn WCU, bản ghi bị xoá vẫn đi qua Streams kèm userIdentity của dịch vụ) → Streams/Kinesis → Firehose → S3/Glacier để lưu trữ và đối soát; table class Standard-IA; Export to S3 + Athena cho phân tích; PITR. Bỏ phần thiết kế access pattern (đã có ở aws-146).
3. **aws-121** (lead) → **quyết định kiến trúc**: có nên đặt sổ cái thanh toán trên DynamoDB không. Nội dung: giới hạn TransactWriteItems (số item, kích thước, chi phí WCU gấp đôi); không có truy vấn ad-hoc/báo cáo; khó đối soát; phương án lai (DynamoDB cho idempotency key và hot path, Aurora PostgreSQL cho double-entry ledger, đồng bộ qua outbox hoặc Streams); tiêu chí chọn; rủi ro vận hành. Không lặp aws-005 (so sánh chung), aws-135 (cơ chế TransactWriteItems), aws-158.
4. **aws-167** → giữ góc **đổi key không downtime** (dual-write, backfill có giới hạn tốc độ, đối chiếu, cutover, rollback). Đổi kịch bản/số liệu: không dùng "merchant flash sale 5.000 giao dịch/giây" của aws-161. Cắt phần chẩn đoán trùng aws-131.

Mỗi câu:
- q theo phong cách phỏng vấn thật, có tình huống và số liệu **khác** các câu khác.
- Đáp án theo chuẩn mục 6 AGENTS.md, 3000–6000 ký tự.
- Đúng tài liệu AWS hiện hành: giới hạn và số liệu phải kiểm trên docs.aws.amazon.com.

## Nghiệm thu
- So với `git show HEAD:js/data/q-aws.js`: chỉ 4 id trên thay đổi, số object không đổi.
- `node scripts/check-owned.js tasks/T4702-fix-q-aws-dynamodb-overlap-3.md` → `check-owned: OK`; `node scripts/validate.js` không có lỗi mới.
- Notes: bảng id | góc cũ | góc mới | nguồn đã kiểm. Ghi thêm vào Notes: cụm DynamoDB sau 3 task còn chồng lấn chỗ nào (nếu có).

## Notes
