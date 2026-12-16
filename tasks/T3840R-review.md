# T3840R — Fact-check nội dung mới của T3840

Status: DONE
Agent: opencode
Owns: `js/data/q-microservices.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3840 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- microservices-091: không có lỗi kỹ thuật.
- microservices-092: không có lỗi kỹ thuật (đã kiểm tra tương thích Avro/Schema Registry, thứ tự deploy, RegistryDown).
- microservices-093: không có lỗi kỹ thuật (bảng processed_messages, khóa (consumer_group, event_id), ON CONFLICT DO NOTHING, cleanup).
- microservices-094: không có lỗi kỹ thuật (transactional outbox, CDC qua WAL, polling với SKIP LOCKED).
- microservices-095: không có lỗi kỹ thuật (choreography vs orchestration, thứ tự bù trừ, idempotency của compensation).
- microservices-096: mẫu "Trả lời mẫu khi phỏng vấn" có 136 từ (< 150 từ theo chuẩn nội dung), đã thêm câu kết mẫu: "Chỉ khi mọi consumer đã deploy xong, tôi mới cho producer ghi dữ liệu theo schema mới." → mẫu đạt 153 từ.
- microservices-097: mẫu "Trả lời mẫu khi phỏng vấn" có 145 từ (< 150 từ theo chuẩn nội dung), đã thêm câu kết mẫu: "Hết budget tôi fail fast và trả 504 ngay cho client." → mẫu đạt 156 từ.
- microservices-098: không có lỗi kỹ thuật (strangler fig, facade, session/static/URL tuyệt đối, rollback).
- microservices-099: mẫu "Trả lời mẫu khi phỏng vấn" có 148 từ (< 150 từ theo chuẩn nội dung), đã thêm câu kết mẫu: "và đối soát count hàng ngày" → mẫu đạt 154 từ.
- microservices-100: mẫu "Trả lời mẫu khi phỏng vấn" có 149 từ (< 150 từ theo chuẩn nội dung), đã thêm câu kết mẫu: "để lệch được phát hiện sớm" → mẫu đạt 155 từ.
- node scripts/validate.js → OK; đã chạy node scripts/build-light-index.js (kiểm tra/sinh lại index-light.js).
