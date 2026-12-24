# T4544R — Fact-check nội dung mới của T4544

Status: DONE
Agent: opencode
Owns: `js/data/labs-incident.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4544 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- lab-incident-078: Artifact kafka-consumer-groups.txt chỉ còn 2 partition (0, 23) cho topic 24 partition và log xử lý partition 13 → bổ sung đủ 24 partition (khớp dữ liệu lab-003) để artifact tự nhất quán. Sửa "CooperativeStickyAssignor" → FQN "org.apache.kafka.clients.consumer.CooperativeStickyAssignor". Loại bỏ số liệu vô căn cứ "9/10 trường hợp". Điều chỉnh "Kafka coi là chết" → "quá hạn poll nên Kafka tự rời group", và "thời gian xử lý càng ít" → "thời gian xử lý hữu ích càng giảm". Làm rõ giả định idempotency key eventId thành điều kiện.
- lab-incident-079: Sửa cơ chế nói ngược "40% key không TTL nên không bị evict" (với noeviction, không key nào được evict) → "Với noeviction, không key nào được evict; 40% key không TTL càng khiến bộ nhớ chỉ tăng". Sửa "chiếm memory vĩnh viễn" → "không tự được thu hồi". Sửa "cache miss toàn bộ" → "miss rate tăng mạnh" và artifact metrics 12%/88%. FLUSHDB → DEL theo SCAN, FLUSHDB chỉ nếu Redis chỉ chứa cache.
- lab-incident-078 gần trùng nội dung lab-incident-003 (để integrator cân nhắc dedupe). check-owned: OK.