# T3695R — Fact-check nội dung mới của T3695

Status: DONE
Agent: opencode
Owns: `js/data/q-concurrency-jvm.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3695 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Đã review toàn bộ 155 dòng thay đổi từ T3695 trong `js/data/q-concurrency-jvm.js` (questions jvm-027 đến jvm-111, concurrency-036 đến concurrency-115). Kiểm tra:
- API/flags JDK/JVM chính xác (CDS/AOT cache JEP 483/514/515, CRaC, ZGC generational, JFR events, NMT, container flags)
- Cơ chế kỹ thuật đúng (word tearing + JIT hoisting + jcstress, GC root, memory model, Amdahl law, ForkJoin work-stealing, CompletableFuture execution model)
- Không có markup lỗi (backtick, ${ escape đúng)
- Không có ký tự Trung/Nhật/Hàn lẫn vào
- Số liệu có căn cứ thực tế (startup CDS/AOT, p99 latency, RSS breakdown, speedup Amdahl)
- Validate: `node scripts/validate.js` pass cho file sở hữu (lỗi hiển thị nằm ở quiz-spring.js, index-light.js, related-index.js — không thuộc quyền sở hữu task này)
Không phát hiện lỗi kiến thức cần sửa.
