# T4179R — Fact-check nội dung mới của T4179

Status: DONE
Agent: opencode
Owns: `js/data/sd-problems.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4179 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Lỗi đã sửa (nội dung mới của T4179, sd-142 và sd-143; sd-141 đã có ở HEAD không touche):
- sd-142: sơ đồ ~~~seq có 8 actors (vượt giới hạn 2–6 của js/core/diagram.js:41) → rút về 6 actors (Trình duyệt, API, PostgreSQL, Kafka, Stream processor, ClickHouse), xóa bước tham chiếu actor không khai báo (Dashboard, Cảnh báo).
- sd-142: chữ nước ngoài "(3) Câu trả lời ouvert" và rubric → "Câu trả lời mở"; reference/followups "câu trả lời opened" → "câu trả lời mở".
- sd-142: số liệu estimation không đúng phép (200 KB/ngày văn bản với 200.000 lượt x 100 từ) → ~120 MB/ngày.
- sd-142: câu bịa kỹ thuật "trung bình trị tuyệt độ trùng (MAD)" → "trung vị trị tuyệt độ sai số (MAD)" (2 chỗ).
- sd-143: sơ đồ ~~~seq có 8 actors → rút về 6 actors (Dịch vụ, Agent (Fluentbit), Collector (Kafka), Elasticsearch (nóng), S3 (lạnh), Cảnh báo), xóa bước tham chiếu Dashboard / "Phân tích dài hạn".

Không có lỗi kiến thức còn lại: estimate, schema PostgreSQL 15, outbox+Kafka, ClickHouse/Redis, MAD, row-level security đúng. Không chỉnh văn phong, độ dài, bố cục; không thêm/xoá mục.

node scripts/validate.js js/data/sd-problems.js → OK. node scripts/check-owned.js tasks/T4179R-review.md → OK.
