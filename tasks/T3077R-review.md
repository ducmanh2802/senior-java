# T3077R — Fact-check nội dung mới của T3077

Status: DONE
Agent: opencode
Owns: `js/data/lessons-devops.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3077 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- lesson-devops-032: đã rà soát kỹ thuật. Maven nearest-wins (depth nhỏ hơn thắng; cùng depth khai báo trước thắng), Gradle highest-version, BOM import và thứ tự ưu tiên dependencyManagement, NoSuchMethodError do runtime class shadowing, lệnh `mvn dependency:tree` / `-Dincludes` đều đúng. Mô phỏng Java DepResolver biên dịch và test pass. Không có lỗi kỹ thuật. validate.js OK.