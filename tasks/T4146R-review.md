# T4146R — Fact-check nội dung mới của T4146

Status: DONE
Agent: kilo
Owns: `js/data/labs-incident.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4146 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Review nội dung mới của T4146: `lab-incident-070` và `lab-incident-071` trong `js/data/labs-incident.js` (chỉ phần được thêm ở HEAD; không sửa mục có sẵn, không thêm/xoá lab, question, artifact hay rubric).

- lab-incident-070 (Kafka consumer lag / rebalance liên tục):
  - Sửa stack: "Spring Boot 3.3, Spring Kafka 3.3, Kafka 3.8" -> "Spring Boot 3.4, Spring Kafka 3.3, Kafka 3.8". Spring Boot 3.3 quản lý Spring Kafka 3.2 và kafka-clients 3.7; Boot 3.4 quản lý Spring Kafka 3.3 và kafka-clients 3.8 (nên bộ ba trước không khớp).
  - Sửa tên exception: `OffsetCommitFailedException` (không có trong Kafka client) -> `org.apache.kafka.clients.consumer.CommitFailedException` với message thật "Offset commit cannot be completed since the consumer is not part of an active group ... kicked out of the group", khớp lab 003.
  - Sửa jstack: listener đang `WAITING (parking)` trong `KafkaMessageListenerContainer$ListenerConsumer.doRun` trong khi scenario nói xử lý block JDBC 6 phút (mâu thuẫn cơ chế) -> đổi thành `RUNNABLE` trong `PreparedStatement.executeUpdate`/`insertOrder` và bỏ ghi chú mâu thuẫn; cập nhật Dẫn chứng và rubric thành "listener RUNNABLE trong JDBC INSERT 6 phút, không gọi poll".
  - Sửa answer: "Kafka ... gửi LeaveGroupRequest" -> "consumer gửi LeaveGroupRequest rồi rejoin để nhận lại phân vùng" (khớp log và lab 003).
- lab-incident-071 (deadlock Java):
  - Sửa thuật ngữ jstack: "held lock" -> "locked" (jstack in `- locked`, không phải `held lock`) ở artifact và Dẫn chứng.
  - Sửa lỗi chính tả: "Điều kiện deadlock đủ đủ" -> "Bốn điều kiện deadlock đều thỏa mãn"; "test đánh đồng nhiều thread" -> "test nhiều thread".

Không có lỗi kiến thức khác: `max.poll.records`/`max.poll.interval.ms` mặc định 500/300000, `CommitFailedException`, cooperative rebalancing từ Kafka 2.4, eager mặc định (RangeAssignor trước CooperativeStickyAssignor), 4 điều kiện Coffman, `ThreadMXBean.findMonitorDeadlockedThreads()`, thứ tự khóa và `tryLock` đều đúng.

`node scripts/validate.js` -> `OK — không có lỗi.` (có warning related-index/search-index stale, không phải lỗi). `node scripts/check-owned.js tasks/T4146R-review.md` -> `check-owned: OK`.
