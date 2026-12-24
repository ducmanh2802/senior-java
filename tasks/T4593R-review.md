# T4593R — Fact-check nội dung mới của T4593

Status: DONE
Agent: opencode
Owns: `js/data/lessons-jvm.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4593 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

- Review toàn bộ 56 bài lesson-jvm-001..056 (nội dung T4593 đã ở HEAD, working tree giống HEAD): không tìm thấy lỗi kỹ thuật (api/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup hay chữ nước ngoài lẫn vào.
- lesson-jvm-055 (JIT): xác nhận không có sự kiện JFR bịa "jdk.CodeCacheFull"; giữ lại `jcmd <pid> Compiler.codecache` (lệnh thực).
- lesson-jvm-056 (JFR): xác nhận các sự kiện JFR (CPULoad, GCHeapSummary, ObjectAllocationSample, JavaMonitorEnter, SocketRead/Write, ThreadStart/ThreadEnd, OldObjectSample, ExecutionSample) và lệnh jcmd đều chính xác, không sửa.
- node scripts/validate.js → OK (không LỖI). node --check lessons-jvm.js OK. node scripts/test-lessons.js → tất cả bài jvm pass. Không có lesson mới so với HEAD nên không cần test Java thêm. build-light-index không cần sinh lại vì dữ liệu chưa đổi.
