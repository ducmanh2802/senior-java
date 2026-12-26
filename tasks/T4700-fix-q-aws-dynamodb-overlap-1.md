# T4700 — Tách cụm câu DynamoDB hot partition trùng nhau (1/3): aws-051, aws-064, aws-091
Status: TODO
Agent: claude
Owns: `js/data/q-aws.js`

## Bối cảnh
`js/data/q-aws.js` có khoảng 15 câu cùng xoay quanh "partition key + hot partition + shard suffix + GSI" cho bảng thanh toán DynamoDB: aws-006, 051, 064, 085, 091, 094, 103, 109, 115, 121, 131, 146, 161, 167, 170. Nhiều câu dùng cùng kịch bản ("merchant flash sale 5.000 giao dịch/giây"), cùng số 1.000 WCU, cùng lời giải `merchantId#0..9`, nên người học ôn SRS gặp lại một đáp án nhiều lần (reviewer T4672 báo aws-161/167/170). Việc tách được chia 3 task tuần tự T4700 → T4701 → T4702; mỗi task chuyển 3–4 câu sang một góc riêng. Giữ id và level (tiến độ SRS gắn với id); được đổi q, a, follow, tags; refs/seen chỉ giữ nếu vẫn khớp nội dung mới.

Các câu "gốc" sau **không sửa** trong chuỗi task này, và câu mới không được lặp nội dung của chúng:
- aws-006: nền tảng PK/SK, hash, item collection, hot partition là gì, GSI cơ bản.
- aws-146: thiết kế key theo 4 access pattern của bảng thanh toán.
- aws-161: write sharding (shard suffix cố định) cho merchant flash sale, kèm GSI theo merchant + thời gian.
- aws-131: chẩn đoán partition key theo ngày bị throttle giờ trưa.
- aws-170: IoT telemetry (khi nào KHÔNG cần shard).
- Các câu DynamoDB khác: aws-005 (so sánh RDS/Aurora/DynamoDB), aws-070 (Streams + TTL gửi email), aws-135 (TransactWriteItems chuyển tiền), aws-158 (cập nhật số dư đồng thời), aws-173 (single-table).

## Việc cần làm (task này)
1. **aws-051** → cơ chế **adaptive capacity, burst capacity, split for heat**: mỗi cơ chế làm gì và phản ứng nhanh cỡ nào; vì sao không cứu được một key đơn lẻ vượt trần một partition (~1.000 WCU / ~3.000 RCU); vì sao sort key tăng dần (timestamp) làm split for heat không hiệu quả; on-demand cũng bị giới hạn theo partition và theo đỉnh trước đó (warm throughput). Nhận biết qua CloudWatch (ThrottledRequests, Contributor Insights). Hiện chỉ 3520 ký tự, cần viết đủ chuẩn.
2. **aws-064** → **ứng dụng Java (AWS SDK for Java 2.x) xử lý throttle**: ProvisionedThroughputExceededException, ThrottlingException, RequestLimitExceeded khác nhau thế nào; retry mode standard và adaptive (RetryStrategy của SDK 2.x); exponential backoff + jitter; BatchWriteItem trả UnprocessedItems phải tự retry; idempotency khi retry PutItem (condition expression); giới hạn concurrency (bulkhead) để không gây retry storm. Code ≤ 30 dòng, chỉ dùng API thật của SDK 2.x. Nếu cần kiểm API thì tải jar về D:/tmp-claude/T4700/ rồi dùng javap; không bịa.
3. **aws-091** → **GSI vừa là nguồn hot partition vừa gây back-pressure**: GSI có partition riêng; GSI theo status (PENDING/SUCCESS) hoặc theo ngày tạo sẽ nóng; ghi vào GSI bị throttle làm **bảng gốc bị throttle theo**; write amplification (mỗi GSI tốn thêm WCU); projection KEYS_ONLY/INCLUDE/ALL và chi phí; sparse GSI cho "giao dịch đang PENDING"; GSI eventual consistency và hệ quả cho luồng đối soát.

Mỗi câu:
- q theo phong cách phỏng vấn thật, có tình huống và số liệu **khác** các câu gốc. Không dùng lại "merchant flash sale 5.000 giao dịch/giây", không dùng lại team/số liệu của câu khác.
- Đáp án theo chuẩn mục 6 AGENTS.md (Tóm tắt, cơ chế, Ví dụ đời thực có số liệu, Trả lời mẫu 150–220 từ, Senior tip), 3000–6000 ký tự.
- Đúng tài liệu AWS hiện hành. Chỗ không chắc thì viết ít lại.

## Nghiệm thu
- So với `git show HEAD:js/data/q-aws.js`: chỉ 3 id trên thay đổi, số object không đổi.
- `node scripts/check-owned.js tasks/T4700-fix-q-aws-dynamodb-overlap-1.md` → `check-owned: OK`; `node scripts/validate.js` không có lỗi mới.
- Notes: bảng id | góc cũ | góc mới | nguồn đã kiểm (AWS docs).

## Notes
