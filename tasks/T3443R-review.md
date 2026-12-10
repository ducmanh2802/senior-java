# T3443R — Fact-check nội dung mới của T3443

Status: DONE
Agent: opencode
Owns: `js/data/lessons-spring.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3443 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Đã fact-check toàn bộ nội dung mới của T3443 trong `js/data/lessons-spring.js` (2 bài: `lesson-spring-027`, `lesson-spring-028`) đối chiếu Java 17/21, Spring Framework 6.x / Spring Boot 3.x, Micrometer. Các lỗi kiến thức đã sửa trực tiếp:

- `lesson-spring-027` (body, mục "Thay bean"): nói sai cơ chế trả `null` — Spring thật **giữ kết quả trước và dừng lượt** (các BPP sau không được gọi; xem Javadoc `BeanPostProcessor` 6.2: "if null, no subsequent BeanPostProcessors will be invoked"), không phải "bean biến mất khỏi container / NPE". Đã sửa câu chữ trong body, câu Liên hệ phỏng vấn số 4 và `explain` của câu check số 4; quy tắc mini-container (ném lỗi ngay) giữ nguyên vì prompt bài tập tự định nghĩa, và đã ghi rõ mini-container chặt hơn Spring thật.
- `lesson-spring-027` (body, pitfall thay bean): nói sai thời điểm inject — `populateBean` chạy trên bean gốc **trước cả chuỗi before**, nên instance thay thế không được inject lại dù thay ở before hay after. Đã sửa câu kết (bỏ gợi ý "thay ở lượt before" như cách khắc phục).
- `lesson-spring-027` (ví dụ đời thực): "repository và chuỗi connection bị tạo hai lần" — early init tạo bean một lần, chỉ là sớm hơn bình thường. Đã đổi thành "bị kéo khởi tạo sớm theo đường vòng".
- `lesson-spring-028` (metric): tên metric Micrometer bịa/sai — `executor.queue` → `executor.queued` (docs Micrometer, ExecutorServiceMetrics).
- `lesson-spring-028` (@Async + @Transactional): khẳng định gửi email đồng bộ trong cùng `@Transactional` "là an toàn" là sai — email có thể đã gửi rồi commit mới thất bại/rollback. Đã sửa thành nêu rõ cửa sổ không nhất quán này (outbox vẫn là mẫu chuẩn như bài đã nêu).
- `lesson-spring-028` (shutdown): gán việc chờ executor cho `spring.lifecycle.timeout-per-shutdown-phase` và gọi là `@PreDestroy` của `ThreadPoolTaskExecutor` — sai cơ chế/property. Đã sửa thành destroy của `ThreadPoolTaskExecutor` với `spring.task.execution.shutdown.await-termination` / `await-termination-period` (Boot 3.x).

Không phát hiện lỗi ở: thứ tự PriorityOrdered → Ordered → không xếp hạng và cả hai lượt cùng thứ tự (027); chuỗi truyền kết quả before → init → after; thuật toán core → queue → max → reject, 4 rejection policy, mặc định `core-size=8` (Boot) và `queueCapacity=Integer.MAX_VALUE` (027/028); số học định luật Little và các đáp án check; code starter/reference/tests của cả hai bài (đã biên dịch + chạy thật bằng JDK 17: 027 RESULT 8/8, 028 RESULT 5/5, starter không pass hết).

Kiểm chứng: `node --check js/data/lessons-spring.js` OK; `node scripts/test-lessons.js lesson-spring-027` và `lesson-spring-028` đều pass; `node scripts/validate.js` không có dòng lỗi nào thuộc `lessons-spring.js` (validate toàn cục vẫn exit 1 do thay đổi dở dang của agent khác trong worktree chung — vd `labs-thread-057/058`, cộng cảnh báo `index-light.js`/`related-index.js`/`search-index.js` cũ và 027/028 chưa có trong PATH — các file này ngoài quyền sở hữu của task, integrator xử lý khi tích hợp/build lại index).
