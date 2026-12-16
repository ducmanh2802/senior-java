# T3848R — Fact-check nội dung mới của T3848

Status: DONE
Agent: opencode
Owns: `js/data/lessons-spring.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3848 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Đã fact-check toàn bộ nội dung mới (lesson-spring-033..036) trong `js/data/lessons-spring.js`. Sửa 1 lỗi kiến thức:

- **lesson-spring-035**: câu "Method được đánh dấu không được có tham số và chỉ có tối đa một method như vậy cho mỗi annotation trên một bean" là sai với Spring — `CommonAnnotationBeanPostProcessor` gọi **mọi** method được đánh dấu trên bean (kể cả ở superclass, giữ thứ tự superclass trước). Đã sửa thành: method không được có tham số; Spring gọi mọi method được đánh dấu nên quy ước thực tế là chỉ khai báo một method cho mỗi annotation. Sau sửa chạy lại `node scripts/build-light-index.js` để validate không báo index-light cũ.

Các khẳng định còn lại đã đối chiếu và đúng, không sửa: phase mặc định `Integer.MAX_VALUE` của SmartLifecycle, start tăng dần/stop giảm dần, `dependsOn` thắng phase, `stop(Runnable callback)` + timeout 30s/phiên; thứ tự phân giải executor của `@Async` (tên trong annotation → AsyncConfigurer → TaskExecutor duy nhất → bean `taskExecutor` → SimpleAsyncTaskExecutor) và giới hạn kiểu trả về void/Future; thứ tự populate ở `postProcessAfterInstantiation` (false bỏ qua toàn bộ populate), nhóm Aware sau populate, `@PostConstruct` trong lượt beforeInit, ba lớp destroy; pool lập lịch mặc định 1 thread, fixedRate chạy bù các mốc quá hạn, fixedDelay đếm từ lúc hoàn thành, lỗi job được ErrorHandler ghi log mà lịch vẫn tiếp tục.

Nghiệm thu: `node scripts/validate.js` → OK (còn cảnh báo related-index/search-index cũ từ thay đổi của worktree ngoài phạm vi sở hữu); `node scripts/test-lessons.js` cho từng bài 033–036 (bỏ cache, biên dịch thật JDK 17) đều pass (6/6, 8/8, 6/6, 7/7); `node scripts/check-owned.js tasks/T3848R-review.md` → OK.
