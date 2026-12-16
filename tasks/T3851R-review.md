# T3851R — Fact-check nội dung mới của T3851

Status: DONE
Agent: opencode
Owns: `js/data/q-concurrency-jvm.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3851 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Review toàn bộ diff mới của T3851 trong js/data/q-concurrency-jvm.js (9 vùng, phần lớn bổ sung kinh nghiệm vào các câu trả lời đã có). Không tìm thấy lỗi kỹ thuật (API/flag/cơ chế/số liệu), lỗi markup (không backtick, không `${` trong template literal), hay chữ nước ngoài lẫn vào trong phần mới. Các bổ sung đã kiểm chứng đúng: ZGC generational/Java 21, class identity = tên + defining loader, escape analysis không đảm bảo loại bỏ object, @Contended cần -XX:-RestrictContended và ưu tiên LongAdder trước, enum singleton chống reflection/serialization, ClassLoader leak gây Metaspace OOM khi redeploy, intern() chỉ cho tập giá trị nhỏ cố định, đừng đo hiệu năng ngay sau khởi động (C1 chưa chuyển C2), NMT summary rẻ hơn detail. Không sửa gì (không thêm/xoá mục theo qui tắc task).
node scripts/validate.js → OK. node scripts/check-owned.js tasks/T3851R-review.md → OK.
