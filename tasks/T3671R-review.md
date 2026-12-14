# T3671R — Fact-check nội dung mới của T3671

Status: DONE
Agent: opencode
Owns: `js/data/q-spring-data.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3671 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- `spring-043`: sửa gán JEP sai — AOT cache là JEP 483 (JDK 24), JEP 514 là JDK 25 chỉ đơn giản hoá lệnh tạo cache (một bước, `AOTCacheOutput`); bỏ khẳng định "cả object trên heap" (AOT cache lưu class đã đọc/parse, nạp, liên kết sẵn từ training run, khác CRaC khôi phục toàn bộ heap/threads). Cờ `-XX:AOTCache=app.aot` ghi rõ là cờ khi chạy thật.
- `spring-045`: bỏ "log startup info" khỏi mô tả `finishRefresh` — theo Spring Framework 6, `finishRefresh()` chỉ khởi tạo LifecycleProcessor, gọi `onRefresh()` (start SmartLifecycle phase thấp trước) rồi publish `ContextRefreshedEvent`; không có bước log startup info.
- Các phần mới còn lại đã đối chiếu và không có lỗi kiến thức: thứ tự SmartLifecycle trước ContextRefreshedEvent, JEP 491 bỏ pinning do synchronized từ JDK 24 (native frame vẫn pin), guard `ctx != null` trước `MDC.setContextMap(ctx)`, số học ví dụ CDS (35%: 4s→2,6s; tổng 12s→10,6s) nhất quán, các câu bổ sung về TransactionTemplate/MVC+virtual thread/test slice/self-invocation đúng bản chất.
- Kiểm tra: `node scripts/validate.js` → OK (chỉ còn cảnh báo cũ về related/search index ngoài phạm vi file này), `node scripts/check-owned.js tasks/T3671R-review.md` → OK. Không chạy test-lessons vì file sở hữu là câu hỏi tự luận, không phải bài học.
