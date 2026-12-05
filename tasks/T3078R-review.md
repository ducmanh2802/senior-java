# T3078R — Fact-check nội dung mới của T3078

Status: CANCELLED
Agent: opencode
Owns: `js/data/lessons-core.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3078 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- lesson-core-015: sửa lỗi cơ chế chuỗi lùi ResourceBundle — body và sơ đồ `~~~flow` trước đây viết `vi_VN → vi → locale mặc định → base`; với `getBundle(baseName, locale)` Java không tham khảo locale mặc định giữa chuỗi, đúng là `vi_VN → vi → base`. Đã xoá bước "locale mặc định" trong danh sách (body:2834-2837) và nhánh `default` trong sơ đồ flow.
- lesson-core-016: sửa sai sự thật — `Double.parseDouble("1.234,5")` ném `NumberFormatException`, không trả về 1.234. Cập nhật phần Ví dụ đời thực và mục Lỗi hay gặp.
- `node scripts/test-lessons.js`: lesson-core-015 (8/8), lesson-core-016 (7/7) pass.
- `node scripts/build-light-index.js` đã chạy (index-light.js regenerated vì thêm 2 bài học).
- `node scripts/validate.js js/data/lessons-core.js` → OK.
- Lưu ý: validate toàn cây vẫn báo lỗi cũ trong `js/data/q-concurrency-jvm.js` (file không thuộc nhiệm vụ T3078R, không sửa theo quy tắc quyền sở hữu); `related-index.js` cảnh báo đã cũ (tệp tạo tự động, không thuộc file sở hữu).
Status: DONE

- 2026-12-03T01:04 pipeline-doctor: huỷ review treo (task gốc đã commit / Verify-failed / không còn), vì nó chặn commit của các task khác cùng file.
