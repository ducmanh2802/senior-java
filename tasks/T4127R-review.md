# T4127R — Fact-check nội dung mới của T4127

Status: CANCELLED
Agent: opencode
Owns: `js/data/q-concurrency-jvm.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4127 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

Status: DONE

## Notes
Đã review 4 đáp án mới của T4127 trong js/data/q-concurrency-jvm.js (concurrency-122, jvm-124, jvm-125, jvm-126). Sửa 2 lỗi kỹ thuật:
- concurrency-122 (SimpleLatch): countDown() mô tả giảm count 1 vô điều kiện mâu thuẫn với invariant 0 <= count và với claim gọi countDown thêm khi count = 0 vẫn giữ 0 → đổi thành "chỉ giảm count 1 khi count > 0 (gọi thêm khi đã 0 thì không làm gì)", tuân thủ java.util.concurrent.CountDownLatch.
- jvm-125 (OOM/NMT): ví dụ thực trong đáp án nói heap 2.5 g + stack 1.2 g + direct 900 m + metaspace 400 m + code cache 300 m + overhead 1 g = 6.3 g nhưng claim RSS 8.9 g (sai tổng và không khớp đề bài jvm-125 có heap 3.4 g, 2000 thread stack 2.0 g, direct 1.8 g → tổng 8.9 g) → chỉnh thành "giờ cao điểm heap 3.4 g, RSS 8.9 g do 2000 thread (stack 2.0 g) + direct buffer 1.8 g + metaspace 400 m + code cache 300 m + JVM overhead 1 g".
jvm-124 (G1/ZGC) và jvm-126 (JFR) đã kiểm tra kỹ thuật: MaxGCPauseMillis là mục tiêu không phải cam kết, ZGC generational là JDK 21, jdk.ObjectAllocationInNewTLAB là sự kiện JFR thực, cú pháp jcmd/jfr CLI đúng → không sửa.
Markup: không backtick, không ${, không HTML → OK. node --check OK, node scripts/validate.js → OK, check-owned: OK.

- 2026-12-20T07:30 pipeline-doctor: huỷ review treo (task gốc đã commit / Verify-failed / không còn), vì nó chặn commit của các task khác cùng file.
