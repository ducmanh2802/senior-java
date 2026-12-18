# T4042R — Fact-check nội dung mới của T4042

Status: DONE
Agent: opencode
Owns: `js/data/q-concurrency-jvm.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4042 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Duyệt nội dung mới của T4042 trong js/data/q-concurrency-jvm.js (concurrency-119 mid, concurrency-120 senior, concurrency-121 lead, nối tiếp sau concurrency-118):
- concurrency-119 (orTimeout vs completeOnTimeout): đúng kỹ thuật Java 17/21 — timeout chỉ complete future, không hủy tác vụ nền; join/get bọc TimeoutException trong CompletionException. Không lỗi markup, không backtick/`${`, không thêm trường.
- concurrency-120 (bulkhead 3 đối tác): đúng — executor riêng, hàng đợi bounded, AbortPolicy, HttpClient riêng, định cỡ Little's Law; ~~~seq 4 actor, bước ≤ 60 ký tự hợp lệ.
- concurrency-121 (deadline cho chain orTimeout): đúng — worst-case tổng các timeout, công thức timeout còn lại, kiểm thử bằng CountDownLatch thay Thread.sleep; ~~~flow 6 node hợp lệ.
→ Không có lỗi kiến thức/markup/chữ nước ngoài cần sửa; không thêm/bớt nội dung, không sửa nội dung đã có ở HEAD.
- Đã xóa scratch artifact js/data/q-concurrency-jvm.part4042.js (trùng nội dung 3 câu trên, đã có trong file sở hữu) gây lỗi validate "chưa khai báo trong manifest".
- labs-thread-test.js (file của tác giả khác) vẫn báo lỗi validate nhưng không phải file sở hữu task này, không xóa theo quy tắc 5 AGENTS.md.
- node --check OK, build-light-index.js OK, validate.js: file sở hữu sạch, check-owned: OK.
