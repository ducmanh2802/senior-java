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

- lesson-jvm-055 (JIT): xóa mã sự kiện JFR bịa "jdk.CodeCacheFull" (không tồn tại trong JDK 17) ở mục 4 "Code cache" và ở explain câu check 3; giữ lại `jcmd <pid> Compiler.codecache` (lệnh thực). lesson-jvm-056 (JFR): đã kiểm tra kỹ các sự kiện JFR (CPULoad, GCHeapSummary, ObjectAllocationSample, JavaMonitorEnter, SocketRead/Write, ThreadStart/ThreadEnd, OldObjectSample, ExecutionSample) và lệnh jcmd — đều chính xác, không sửa.
- Đã chạy node scripts/test-lessons.js (lesson-jvm-055: 5/5, lesson-jvm-056: 8/8) và node scripts/build-light-index.js (sinh lại index-light.js).
- check-owned: OK (js/data/lessons-jvm.js).
