# T3902R — Fact-check nội dung mới của T3902

Status: DONE
Agent: opencode
Owns: `js/data/q-concurrency-jvm.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3902 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

- concurrency-066 (dòng 5775): FFM API đã chính thức từ Java 22 (JEP 454), không phải chỉ dùng được Java 25 LTS. Sửa: "Java 22 đã chính thức (JEP 454), không cần preview flag và dùng được trong production."
- concurrency-065 (dòng 6213): JEP 505 không tồn tại. Sửa: chỉ nêu JEP 453 (Java 21) và JEP 481 (Java 24, preview thứ hai), API vẫn chưa chính thức.
- concurrency-033 (dòng 7086): ScopedValue (JEP 429) đã chính thức từ JDK 21, không phải preview JDK 21–24 và chính thức JDK 25.
