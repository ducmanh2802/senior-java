# T3023R — Fact-check nội dung mới của T3023

Status: DONE
Agent: opencode
Owns: `js/data/q-java.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3023 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Không có lỗi kiến thức trong nội dung MỚI của T3023 (`core-092`, `core-093`, `core-094`). Đã fact-check từng câu:
- `core-092` (Compact Strings JEP 254: `byte[]` + `coder` LATIN1=0/UTF16=1; cache `hash`; immutability/thread-safety; StringBuilder/StringBuffer/concat; cờ `-XX:-CompactStrings`) — đúng.
- `core-093` (checked vs unchecked; exception chaining giữ cause; suppressed exception trong try-with-resources; tránh swallow) — đúng; ví dụ `try-fail`/`close-fail` chạy đúng như mô tả.
- `core-094` (PECS; wildcard capture helper; `List<?>` không add được trừ null; thiết kế API service layer) — đúng.
Markup hợp lệ, không có backtick/`${` lậu, không lẫn chữ nước ngoài. Không sửa gì (đúng yêu cầu "không có lỗi thì ghi Notes và xong").

Nghiệm thu: `node scripts/validate.js` KHÔNG in OK vì một lỗi cú pháp ở `js/data/q-system-design.js:14596` (file của task T3024 đang chạy song song, KHÔNG thuộc quyền sở hữu của task này — theo luật 3 AGENTS.md không được tự sửa). Lỗi này làm design/architecture không nạp được → sinh 26 lỗi `path.js` + 15 lỗi `projects.js` (đều tham chiếu `design-*`/`architecture-*`/`lesson-jpa-*`) và chặn `node scripts/build-light-index.js` (nên `index-light.js` chưa sinh lại được, báo "đã cũ"). File `q-java.js` của task này: `node --check` OK và 0 lỗi trong validate. Đề xuất: integrator/T3024 sửa `q-system-design.js` rồi chạy lại `node scripts/build-light-index.js` + `node scripts/validate.js` để ra OK.
