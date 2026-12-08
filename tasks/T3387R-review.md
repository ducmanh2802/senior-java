# T3387R — Fact-check nội dung mới của T3387

Status: DONE
Agent: opencode
Owns: `js/data/q-aws.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3387 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Lỗi kỹ thuật đã sửa trong q-aws.js (nội dung mới của T3387: aws-120, aws-121, aws-122):
- aws-120: sửa sai giới hạn Fargate — không phải "1000 task mỗi region". Theo AWS docs: default Fargate On-Demand là khoảng 6 vCPU chạy đồng bộ mỗi region (tùy tài khoản, có thể xin tăng), có tốc độ burst/sustained launch rate; tasks per service mặc định 5.000.
- aws-121: sửa cơ chế write sharding — phải áp trên partition key của bảng (nơi ghi thực sự lands), không phải GSI1 (sharding GSI1 không phân tán ghi bảng gốc, hot partition vẫn tồn tại). Đồng bộ lại phần ví dụ đời thực.
- aws-121/122: các con số DynamoDB (1000 WCU/phân vùng, 3000 RCU, WCU=1KB/s, RCU=4KB strongly consistent), TransactWriteItems, idempotency key, Aurora Global Database lag < 1s, RPO/RTO — đã đối chiếu, đúng.
- Không có backtick / `${` trong template literal, các id aws-120..122 tăng dần sau aws-119, tags hợp lệ.

Không chỉnh văn phong, độ dài, bố cục; không thêm/xoá mục; không sửa nội dung đã có ở HEAD.

Pre-existing (KHÔNG do task này, không chạm theo quy tắc 3): sd-problems.js lỗi cú pháp ('ota_mapping'), q-java.js core-099/100 ({{ }} lồng nhau), index-light.js/related-index.js/search-index.js cũ. Node scripts/validate.js thoát 1 do những lỗi đó; không có lỗi nào từ q-aws.js. build-light-index.js không chạy được vì crash toàn bộ vm context tại sd-problems.js của người khác.
