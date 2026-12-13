# T3433R — Fact-check nội dung mới của T3433

Status: DONE
Agent: opencode
Owns: `js/data/quiz-ops.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3433 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

- qz-aws-114, qz-aws-119, qz-aws-120: không có lỗi kiến thức.
- qz-aws-115: sửa tuyên bố `UUID.randomUUID()` "cũng trả cùng giá trị" (Lambda tự reseed SecureRandom/UUID CSPRNG sau restore; lỗi thật là instance/giá trị sinh trong init rồi cache); sửa code CRaC — phải đăng ký `Core.getGlobalContext().register(this)`, `HikariDataSource` đã `close()` không dùng lại được nên `afterRestore` phải tạo pool mới từ `HikariConfig` (bản cũ ghi "Hikari tự reconnect" sai); bỏ artifact bịa `spring-context-crac`, thay bằng dependency thật `org.crac:crac` + Spring Framework 6.1/Boot 3.2 tích hợp CRaC qua Lifecycle.
- qz-aws-116: `Communications link failure` là lỗi của MySQL Connector/J, không phải pgjdbc trên PostgreSQL — đổi option/explain sang `PSQLException: An I/O error occurred while sending to the backend` (SQLSTATE 08006); sửa mặc định DNS TTL của JVM (thường 30s khi không có SecurityManager, `-1` vĩnh viễn chỉ khi cấu hình đặt vậy); sửa khẳng định Hikari "không tự reconnect" (Hikari validate khi borrow và thay connection chết, nhưng không retry query/transaction đã fail giữa chừng).
- qz-aws-117: Intelligent-Tiering không tính retrieval fee theo GB như nội dung cũ (bảng cũ sai cả phí truy xuất lẫn % giá: Infrequent ~54% $0.0125, Archive Instant ~17% $0.004, Deep Archive ~4% $0.00099); Deep Archive Access là tier tùy chọn phải bật trước (180 ngày), không tự động mặc định; thời gian restore Deep Archive là Standard ~12h / Bulk ~48h (không "12-48h" chung chung, không có Expedited); bỏ khẳng định cơ chế "metadata thay đổi, không copy dữ liệu" không được AWS mô tả.
- qz-aws-118: sửa Senior tip — `eks.amazonaws.com/pod-identity-webhook` không phải tên cấu hình thật; Pod Identity cần add-on EKS Pod Identity Agent, role trust principal `pods.eks.amazonaws.com` và `PodIdentityAssociation` (webhook cấu hình tên `pod-identity-webhook`).
- qz-aws-121: sửa "chỉ thấy qua ListParts" — upload chưa hoàn tất thấy qua `ListMultipartUploads`, parts của từng upload qua `ListParts`.
- qz-aws-122: EventBridge Schema Registry chỉ hỗ trợ OpenAPI 3.0 / JSON Schema Draft 4 (không có Avro) và không tự validate/reject khi publish (validate phía client bằng code binding/thư viện); sửa retention Archive — mặc định `RetentionDays=0` là lưu vô hạn, không phải "mặc định 30 ngày, tối đa 365 ngày".
- qz-aws-123: sửa khẳng định sai "random suffix giữ thứ tự gần đúng per user" và Senior tip "compound key giữ thứ tự cục bộ" — Kinesis chỉ đảm bảo thứ tự trong shard, random partition key phá vỡ thứ tự theo entity; nếu bắt buộc thứ tự theo entity thì không được random key.
- Kiểm tra: `node --check js/data/quiz-ops.js` OK; `node scripts/validate.js` → `OK — không có lỗi.`
