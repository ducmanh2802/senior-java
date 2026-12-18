# T4061R — Fact-check nội dung mới của T4061

Status: DONE
Agent: opencode
Owns: `js/data/q-java.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4061 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

- Review `git diff HEAD -- js/data/q-java.js`: 5 đoạn mới thêm ở cuối `Trả lời mẫu` của collections-063, collections-069, collections-070, collections-071, collections-072. Không có lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup hay chữ nước ngoài → không sửa `js/data/q-java.js`.
- Đã kiểm bằng JDK 17 trên máy: `List.copyOf`/`List.of` ném NPE khi có null, `Stream.toList()` cho null; `LinkedHashMap` access-order: `get`/`getOrDefault` cập nhật, `containsKey` không; claim "containsKey rồi get, nếu bị evict giữa 2 lần thì get trả null" đúng. `BigDecimal` vs `double` và "aggregate theo mã trước, mới top-K" cho bản phân tán đúng.
- `node --check js/data/q-java.js` OK; `node scripts/check-owned.js tasks/T4061R-review.md` → OK; `node scripts/validate.js q-java.js` → OK.
- Đã chạy `node scripts/build-light-index.js` (file sinh, hết lỗi index-light cũ). Full `node scripts/validate.js` còn 1 lỗi không thuộc task: `js/data/labs-thread-test.js` (untracked của agent khác, chưa khai báo trong `js/core/data-manifest.js`) — theo quy tắc 3/5 không sửa/xoá; `bash scripts/verify-staged.sh HEAD` → OK.
- Ngoài phạm vi (nội dung HEAD, không sửa theo luật): collections-071 ghi "computeIfAbsent() khi key đã có thì KHÔNG cập nhật access-order", nhưng JDK 17 thực tế cập nhật (kiểm: mapping không gọi, key chuyển cuối). Cần T4061/integrator xử lý nếu muốn sửa HEAD.
