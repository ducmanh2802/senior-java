# T3854R — Fact-check nội dung mới của T3854

Status: DONE
Agent: opencode
Owns: `js/data/q-concurrency-jvm.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3854 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Đã review toàn bộ diff của `js/data/q-concurrency-jvm.js`. Các thay đổi đều là bổ sung thêm câu kết vào phần "Trả lời mẫu khi phỏng vấn" của 10 câu hỏi hiện có (không thêm câu hỏi mới, không sửa phần kiến thức chính). Nội dung bổ sung đều đúng kỹ thuật:
- GC tuning: nhấn mạnh team thường đổi flag GC mù quáng thay vì đo allocation rate/heap sizing trước
- ClassNotFoundException vs NoClassDefFoundError: thêm nhắc quy trình khử nhiễu nhanh
- Escape analysis: bổ sung nguyên tắc không hy sinh readability cho tối ưu không được spec cam kết
- False sharing: thêm khuyến nghị ưu tiên LongAdder/redesign trước @Contended
- G1 vs ZGC: xoá phần "Trả lời mẫu" trùng lặp (bug ở HEAD)
- Volatile/DCL: enum singleton an toàn nhất (chống reflection/serialization); không bao giờ cho DCL thiếu volatile qua review trên ARM/Graviton
- ClassLoader: ClassLoader leak là nguyên nhân phổ biến metaspace OOM trong CI/CD deploy nhiều lần/ngày
- String.intern: chỉ intern chuỗi có tập giá trị duy nhất nhỏ và cố định
- Tiered compilation: không bao giờ đo hiệu năng ngay sau khởi động (C1 chưa chuyển sang C2)
- Native Memory Tracking: summary rẻ hơn detail, chỉ bật detail khi đã khoanh hạng mục nghi ngờ

node scripts/validate.js → OK. node scripts/check-owned.js tasks/T3854R-review.md → OK.
