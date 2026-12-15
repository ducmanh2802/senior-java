# T3815R — Fact-check nội dung mới của T3815

Status: DONE
Agent: opencode
Owns: `js/data/q-concurrency-jvm.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3815 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Không có lỗi. Đã fact-check toàn bộ nội dung mới trong `git diff HEAD` của `js/data/q-concurrency-jvm.js` (jvm-007…jvm-023, concurrency-116…118): không phát hiện lỗi kỹ thuật, lỗi markup hay ký tự nước ngoài lẫn vào, nên không sửa dòng nào trong file dữ liệu. Các khẳng định dễ sai đã đối chiếu nguồn chính thức và đều đúng: DriverManager do platform class loader nạp từ Java 9 (java.sql deprivileged, JDK-8154189/JDK-8211295); `jfr view` có từ JDK 21 (release note JDK 21); `-XX:+ZGenerational` obsolete từ JDK 24 (JEP 490, generational mặc định từ JDK 23 theo JEP 474); tag `-Xlog:gc+age=trace` tồn tại; fix `offer()` ném NPE với phần tử null khớp `put()` và hợp đồng BlockingQueue; fix TokenBucket giữ mốc `lastNanos` không đi ngược (`Math.max(now, cur.lastNanos())`) nhất quán với invariant đã nêu. Kiểm tra: `node scripts/check-owned.js tasks/T3815R-review.md` → `check-owned: OK`; `bash scripts/verify-staged.sh HEAD` → OK (validate toàn cục trên worktree hiện báo lỗi ở file của agent khác đang làm chung, không có lỗi nào thuộc file này).
