# T3167R — Fact-check nội dung mới của T3167

Status: DONE
Agent: opencode
Owns: `js/data/q-aws.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3167 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- Đã review nội dung mới của T3167 trong js/data/q-aws.js (aws-064 DynamoDB partition key/hot partition/GSI, aws-065 Lambda cold start/SnapStart/Provisioned Concurrency).
- Không phát hiện lỗi kỹ thuật (cơ chế, API, default, số liệu đều đúng: GSI eventual consistency, SDK v2 retry backoff+jitter, SnapStart chỉ áp version/alias không $LATEST, Provisioned Concurrency trả phí dù idle, CRaC hook beforeCheckpoint/afterRestore, microVM 1 request/lần).
- Không lỗi markup (không backtick, không `${`, ~~~java cân bằng, bảng đúng cột, có **Tóm tắt:** / ### Trả lời mẫu khi phỏng vấn / > Senior tip:).
- Sửa 1 lỗi viết sai aws-065: "Chưa ví JVM nạp" → "Vì JVM nạp".
- node --check js/data/q-aws.js OK; node scripts/build-light-index.js OK; node scripts/validate.js → OK — không có lỗi.
