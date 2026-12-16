# T3833R — Fact-check nội dung mới của T3833

Status: DONE
Agent: opencode
Owns: `js/data/quiz-ops.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3833 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- qz-aws-134: bỏ khuyên dùng `bisectBatchOnFunctionError` cho SQS trong Senior tip — theo Lambda API docs, tuỳ chọn này chỉ áp dụng cho stream sources (Kinesis, DynamoDB Streams, Amazon MSK, self-managed Kafka), không áp dụng cho SQS (Standard lẫn FIFO); API CreateEventSourceMapping còn từ chối khi đặt cho SQS.
- qz-aws-135: sửa Senior tip — `RawMessageDelivery` không áp dụng cho subscription Lambda (Lambda luôn nhận envelope của SNS; raw chỉ có hiệu lực với SQS, HTTP(S) và Firehose), trước đây câu chữ ngụ ý chọn bật/tắt raw cho Lambda.
- qz-aws-141: (1) Pod Identity association không sửa namespace/ServiceAccount tại chỗ được (UpdatePodIdentityAssociation chỉ đổi role được) — sửa option đúng và explain thành xoá association cũ, tạo mới đúng cặp (prod, orders-worker); bỏ cụm "hết trạng thái pending" (association không có status pending; cơ chế thật là eventually consistent trong vài giây). (2) Sửa câu "không cần webhook tiêm token": EKS Pod Identity webhook (do AWS quản lý) vẫn gắn projected token (audience pods.eks.amazonaws.com) và env container credentials vào pod; khác biệt với IRSA là không cần annotation ServiceAccount/OIDC provider để SDK tự AssumeRoleWithWebIdentity, agent đổi token qua AssumeRoleForPodIdentity.
- qz-aws-142: sửa khẳng định sai về DNS — regional Private DNS của interface endpoint chọn ENI khỏe theo round robin, không đảm bảo resolve tới ENI cùng AZ và không tự hết phí chéo AZ; thêm ENI ở AZ-b đúng là để còn ENI khỏe khi AZ-a impaired (HA), còn muốn traffic luôn cùng AZ phải dùng zonal DNS name/IP của ENI ở AZ-b. Đã sửa option đúng, phần cơ chế phân giải theo AZ, Senior tip, đồng thời làm rõ quy tắc một subnet/ENI cho mỗi AZ.
- qz-aws-136, qz-aws-137, qz-aws-138, qz-aws-139, qz-aws-140, qz-aws-143: đã đối chiếu tài liệu AWS chính thức (EventBridge pattern numeric/prefix, Firehose buffer/dynamic prefix, SnapStart CRaC afterRestore, RDS Proxy pinning SET/temp table + SET LOCAL, S3 STANDARD_IA early deletion 30 ngày trong class, CloudWatch TreatMissingData) — không phát hiện lỗi kiến thức, không sửa.
- Kiểm tra: `node --check js/data/quiz-ops.js` OK; `node scripts/check-owned.js tasks/T3833R-review.md` in `check-owned: OK (js/data/quiz-ops.js)`; `node scripts/validate.js` không báo lỗi nào thuộc quiz-ops.js/qz-aws-134…143 nhưng vẫn exit 1 do lỗi ở file ngoài phạm vi sở hữu trong worktree dùng chung (lessons-security.js/projects.js/path.js tham chiếu security-xxx không tồn tại, index-light.js cũ) — integrator xử lý khi hợp nhất (chạy lại build-light-index sau khi các file đó hoàn tất). Task chỉ gồm quiz nên không chạy test-lessons.
