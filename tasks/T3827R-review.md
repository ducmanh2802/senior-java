# T3827R — Fact-check nội dung mới của T3827

Status: DONE
Agent: opencode
Owns: `js/data/q-concurrency-jvm.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3827 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Lỗi kỹ thuật đã sửa (theo id):
- `js/data/q-concurrency-jvm.js`: trong `**Tóm tắt:**` của câu playbook OOM (topic jvm, level lead), viết "4 pha xử lý khi sự cố xảy ra" nhưng liệt kê chỉ 3 pha xử lý (Cấp cứu, Thu thập và phân tích, Phòng ngừa) → sửa thành "3 pha xử lý khi sự cố xảy ra".

Hai 주장 kỹ thuật trong nội dung mới đã kiểm tra và KHÔNG cần sửa:
- NMT category "Other" chứa direct buffer memory từ JDK 11+ (trước đó là "Internal") — đúng, xác nhận qua nhiều nguồn (JDK NMT doc, async-profiler, StackOverflow apangin).
- G1 log ghi "(Evacuation Failure)" ngay trong dòng Pause thay cho dòng riêng "To-space exhausted" từ JDK 18 (JDK-8269022) — đúng.

validate.js: không lỗi liên quan đến file sở hữu (lỗi còn lại trong `lessons-testing.js` là của agent khác, không vào phạm vi sở hữu, không đụng). check-owned: OK.
