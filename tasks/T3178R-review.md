# T3178R — Fact-check nội dung mới của T3178

Status: DONE
Agent: opencode
Owns: `js/data/q-concurrency-jvm.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3178 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- jvm-097: sửa "JDK 16+" thành "JDK 14+" cho jdk.jfr.consumer.EventStream (JFR Event Streaming = JEP 349, ra mắt JDK 14; JDK 16 chỉ là jdk.ObjectAllocationSample throttle 150/s — phần đó đã đúng, giữ nguyên). Các phần mới còn lại của T3178 trong q-concurrency-jvm.js đã kiểm tra kỹ thuật: đúng (ObjectAllocationSample throttle 150/s profile default đã xác nhận khớp JDK-8262902; matching engine, hot path, false sharing/@Contended, ZGC generational, RSS/NMT đều đúng). Lỗi validate.js còn lại (lessons-nextjs.js, related-index.js) là file khác/không do tác vụ này sở hữu, không sửa.