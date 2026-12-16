# T3832R — Fact-check nội dung mới của T3832

Status: CANCELLED
Agent: opencode
Owns: `js/data/q-security.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3832 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

Status: DONE
Agent: opencode
Owns: `js/data/q-security.js`

## Notes

Lỗi kỹ thuật đã sửa (mọi nội dung nằm trong phần mới của T3832, id security-147..155; nội dung tại HEAD không được chạm):

- security-147: Sai mặc định ESO — viết "ESO.syncPeriod (mặc định 1h)" → sửa thành "ESO.refreshInterval (mặc định 1 phút)" (khớp với q-security.js:11360 tại HEAD và tài liệu ESO). Không thêm/xoá mục.
- security-148: Sai định nghĩa JA3 — viết "hash({{IP + User-Agent + Accept-Language + TLS JA3}})" → JA3 chỉ là vân tay TLS ClientHello; sửa thành "vân tay TLS ClientHello (JA3) kết hợp IP + User-Agent + Accept-Language".
- security-150: Cùng lỗi security-147 — "ESO syncPeriod quá lâu (mặc định 1h)" → "ESO refreshInterval quá lâu (đặt 1h thay vì 1 phút mặc định)".

Không chỉnh văn phong, độ dài, bố cục; không thêm/xoá câu hỏi. `node --check js/data/q-security.js` OK, `node scripts/check-owned.js tasks/T3832R-review.md` → OK, validate.js không báo lỗi nào trên js/data/q-security.js.

### Blocker (không do task này, không thể tự xử lý theo quy tắc 3 AGENTS.md)
- `js/data/labs-sql-2.js` trong working tree có lỗi cú pháp (`]`, dòng 8828) do tác vụ khác để lại trước khi tôi nhận task; tại HEAD file này cú pháp OK (`node --check` qua). File này không thuộc quyền sở hữu của T3832R (mà Owns chỉ `js/data/q-security.js`), nên tôi không được sửa.
- Do labs-sql-2.js lỗi cú pháp, `node scripts/build-light-index.js` crash ngay khi nguồn dữ liệu → không tái sinh được `js/data/index-light.js` (validate báo "đã cũ"). index-light.js đã tham chiếu security-147 (được tái sinh bởi tác vụ khác trước đó). Cần tác vụ sở hữu labs-sql-2.js sửa xong rồi chạy build-light-index.js để validate in ra OK hoàn toàn.
- 2026-12-16T11:29 pipeline-doctor: huỷ review treo (task gốc đã commit / Verify-failed / không còn), vì nó chặn commit của các task khác cùng file.
