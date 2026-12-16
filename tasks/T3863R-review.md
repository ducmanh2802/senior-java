# T3863R — Fact-check nội dung mới của T3863

Status: DONE
Agent: opencode
Owns: `js/data/labs-gc.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3863 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

lab-gc-066: Sửa lỗi kỹ thuật — cause của System.gc() trong GC log dạng unified (JDK 17) là `System.gc()` chứ không phải `System`. Đã đổi `Pause Full (System)` → `Pause Full (System.gc())` ở 4 dòng artifact GC log, tóm tắt đáp án, bảng dẫn chứng, gợi ý 1, câu hỏi 2, lưu ý GC cause, rubric 1 và senior tip; đồng bộ cả mô tả cause. Các kiến thức còn lại (-XX:+DisableExplicitGC, -XX:+ExplicitGCInvokesConcurrent, jcmd GC.run, heap sau GC ổn định ⇒ không leak) đã xác nhận đúng với JDK 17.
lab-gc-067: không có lỗi kiến thức (finalize() delaying GC, hàng đợi Finalizer, Allocation Failure, deprecated for removal từ Java 9, try-with-resources/AutoCloseable/Cleaner) — giữ nguyên.
