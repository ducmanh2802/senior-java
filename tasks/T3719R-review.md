# T3719R — Fact-check nội dung mới của T3719

Status: DONE
Agent: opencode
Owns: `js/data/lessons-modern.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3719 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- Đã fact-check toàn bộ nội dung mới của T3719 trong `js/data/lessons-modern.js` (lesson-modern-022, lesson-modern-023) so với chuẩn Java 17/21. Đa số nội dung đúng kỹ thuật: sealed/record/compact constructor, switch pattern matching JEP 441 + exhaustiveness, partitioningBy luôn có đủ hai key, teeing nhận đúng hai collector con, groupingBy ném NullPointerException khi classifier trả null (đã chạy thử xác nhận), stream dùng một lần rồi ném IllegalStateException. Chỉ sửa các lỗi cơ chế/số đếm sau, không chỉnh văn phong hay thêm/xoá nội dung, không đụng nội dung ở HEAD:
  - `lesson-modern-022`: (1) sửa đoạn giải thích exhaustiveness — compiler biết mọi subtype nhờ mệnh đề `permits` liệt kê tường minh, không phải "vì JVM biết object thật thuộc class nào". (2) Sửa định nghĩa poison message và ví dụ đời thực cùng cơ chế: Kafka broker không tự gửi lại message, chính consumer chưa xác nhận xử lý xong (chưa commit offset) nên lần lấy message tiếp theo đọc lại cùng message đó. (3) Sửa "không thuộc bốn tag trên" thành "ba tag đã biết" (APPROVED/DECLINED/INVALID; UnknownResult là nhánh dự phòng chứ không phải tag thứ tư).
  - `lesson-modern-023`: sửa câu trong ví dụ đời thực cho khớp code bài tập 1 — nhánh điều chỉnh được tách ngay trong lượt partitioningBy rồi đếm trên tập điều chỉnh, thay vì khẳng định "phần đếm điều chỉnh gộp vào lượt partitioning" (reference thực tế collect riêng trên danh sách adjustments).
- Kiểm tra: `node scripts/test-lessons.js lesson-modern-022` và `lesson-modern-023` đều `Lesson exercises OK: 2/2`; `node scripts/validate.js` in `OK — không có lỗi.` (cảnh báo cũ path/related/search index thuộc integrator); `node scripts/check-owned.js tasks/T3719R-review.md` in `check-owned: OK`. Không commit.
