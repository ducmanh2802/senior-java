# T4068R — Fact-check nội dung mới của T4068

Status: DONE
Agent: opencode
Owns: `js/data/q-system-design.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4068 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

design-113 (recurrence series): không có lỗi kỹ thuật. Schema, expansion theo cửa sổ, upsert idempotent theo (series_id, occurrence_no), exception riêng, series revision cho phần tương lai, NO_SLOT→NEEDS_REVIEW đều đúng. Java pseudocode dùng LocalDate/Optional phù hợp Java 17.

design-114 (bulk load): không có lỗi kỹ thuật. COPY→UNLOGGED staging→INSERT SELECT/ON CONFLICT, commit theo lô, CREATE INDEX CONCURRENTLY cho bảng đang chạy đều đúng với PostgreSQL 15.

design-115 (reconciliation): Sửa 1 lỗi đặt comment nhầm. Comment `-- UNIQUE(provider, provider_ref) để webhook trùng không tạo payment trùng` ban đầu đặt sau dòng `reconciliation_item` (khiến người đọc hiểu ràng buộc này thuộc reconciliation_item) nhưng thực ra mô tả bảng `payment` (webhook dedup theo provider_ref). Đã di chuyển comment lên sau dòng `payment`.

validate.js: q-system-design.js sạch không lỗi. Các LỖI còn lại của validate.js (q-aws.js ký tự "哪些", labs-thread-test.js chưa khai báo manifest) nằm trong file không sở hữu, không đụng.
