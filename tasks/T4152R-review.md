# T4152R — Fact-check nội dung mới của T4152

Status: DONE
Agent: opencode
Owns: `js/data/q-java.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4152 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Review diff T4152 vs HEAD trên js/data/q-java.js: tất cả sửa đổi đều đúng kỹ thuật (Java 17/21), không có API/flag bịa, cơ chế nói ngược, số liệu vô căn cứ, lỗi markup hay chữ nước ngoài. Các sửa chính tả đã có trong diff ("đánh thác"→"đánh giá", "kỳThrows"→"ném", "tử tình"→"tình cờ", "exhaustiven"→"đầy đủ"). Không cần sửa thêm. node --check OK, node scripts/build-light-index.js OK, node scripts/validate.js → OK.
