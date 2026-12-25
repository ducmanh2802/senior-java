# T4650R — Fact-check nội dung mới của T4650

Status: DONE
Agent: opencode
Owns: `js/data/q-microservices.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4650 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- microservices-199: xoá đoạn `### follow` + danh sách `- [ ... ]` bị dán nhầm vào trong template literal `a` (trùng lặp trường `follow:` thực và làm gãy cấu trúc template literal).
- microservices-200: cùng xoá đoạn `### follow` dính vào `a`; sửa API bịa `rec.consumerGroupMetadata()` → `consumer.groupMetadata()` (`ConsumerRecord` không có phương thức này; metadata nhóm lấy từ consumer).
- microservices-201: xoá đoạn `### follow` + danh sách `- [ ... ]` bị dán nhầm vào trong `a`.
- Kết quả: `node --check` OK; `validate.js` không báo lỗi nào tên `q-microservices.js` / microservices-199/200/201. Lỗi còn lại của `validate.js` (`lesson-core-017`, `lesson-core-018` body < 2500) nằm trong `lessons-core.js` do task khác (T4653) đang sửa, không thuộc file sở hữu của task này nên không chạm theo quy định AGENTS.md (chỉ sửa file sở hữu, không ghi đè người khác).
