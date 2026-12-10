# T3440R — Fact-check nội dung mới của T3440

Status: DONE
Agent: opencode
Owns: `js/data/q-microservices.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3440 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Review 3 câu hỏi mới của T3440 đã có sẵn trong `js/data/q-microservices.js`: microservices-154 (API Gateway + BFF-mobile version adapter), microservices-155 (sự cố Istio mTLS STRICT toàn cụm), microservices-156 (OpenTelemetry/Micrometer sampling, dữ liệu nhạy cảm trong span, batch consumer span link). Không có lỗi kiến thức (cơ chế/cờ API/số liệu đúng Java 17 + Spring Boot 3 + Istio/Kafka/OTel hiện hành), markup hợp lệ (`~~~seq`, `~~~java`, `~~~yaml`, `{{code}}` đã qua validator), không có ký tự/chữ nước ngoài lẫn vào, id không trùng và tăng dần (154–156). Không sửa nội dung đã có ở HEAD, không thêm/xoá mục.
`node --check js/data/q-microservices.js`: OK.
`node scripts/validate.js q-microservices.js`: OK — không có lỗi. `js/data/index-light.js` đã chứa 3 dòng microservices-154/155/156, nhất quán.
Lưu ý: `node scripts/validate.js` toàn kho không đạt do `labs-thread.js` lỗi cú pháp (`Unexpected identifier 'rubric'`) — file của task T3444 khác, không phải sở hữu task này, quy tắc 3/5 AGENTS.md cấm can thiệp; không liên quan đến nội dung file tôi review.
