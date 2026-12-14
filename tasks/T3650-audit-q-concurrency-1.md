# T3650 — Rà soát chất lượng 10 câu hỏi trong q-concurrency-jvm.js (chủ đề concurrency)

Status: DONE
Agent: (free)
Owns: `js/data/q-concurrency-jvm.js`
Audit-ids: concurrency-021 concurrency-022 concurrency-023 concurrency-024 concurrency-025 concurrency-026 concurrency-027 concurrency-028 concurrency-029 concurrency-030

## Bối cảnh
Nội dung do model free viết, chưa được kiểm chéo có hệ thống. Task này rà soát đúng 10 id ghi ở dòng `Audit-ids:` (mỗi id chỉ được rà một lần, không chọn id khác).

## Việc cần làm
1. Đọc từng câu trong danh sách: `node scripts/qtool.js show js/data/q-concurrency-jvm.js <id>...`. KHÔNG đọc cả file.
2. Với MỖI câu kiểm tra:
   - Đúng kỹ thuật Java 17/21, Spring Boot 3.x/4.x, Hibernate 6/7, PostgreSQL 15+, Kafka 3.x, AWS hiện hành: không bịa API/flag/giá trị mặc định, đúng cơ chế, số liệu hợp lý, không nói đã lỗi thời.
   - Markup đúng AGENTS.md mục 5 (không backtick, không `${`, ~~~ khối đóng mở đủ, ~~~seq/~~~flow đúng cú pháp).
   - Không lẫn chữ Trung/Nhật/Hàn hay từ nước ngoài lạc vào.
   - Đủ các phần theo mục 6: **Tóm tắt:**, ### Ví dụ đời thực, ### Trả lời mẫu khi phỏng vấn, > Senior tip:, follow.
3. **Chỉ sửa chỗ SAI/THIẾU.** Không viết lại cho hay hơn, không kéo dài cho đủ chữ, không xoá mục, không đổi id. Không chắc thì viết ở mức nguyên lý, bỏ chi tiết bịa. Số object trước/sau phải bằng nhau.

## Luật
- Đọc AGENTS.md (mục 4–6). Chỉ sửa file Owns, và chỉ các id trong Audit-ids (qtool `apply` với `@@ fix` an toàn nhất).
- Ngoại lệ cho luật "chỉ thêm": task rà soát được sửa nội dung có sẵn.
- Không commit.

## Nghiệm thu
`node --check js/data/q-concurrency-jvm.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T3650-audit-q-concurrency-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

Đã rà cả 10 câu theo AGENTS mục 5-6 (kỹ thuật, markup, đủ phần bắt buộc, không lẫn ký tự lạ); chỉ sửa đúng các chỗ ghi dưới đây, không đổi id và không thay đổi số object.

| id | lỗi | đã sửa |
|---|---|---|
| concurrency-021 | không lỗi | không sửa |
| concurrency-022 | Ví dụ đời thực ghi executor ThreadPoolTaskExecutor như mặc định với core 8, max 20, queue 100, trong khi đây là cấu hình của ứng dụng chứ không phải mặc định của framework | Đổi thành executor được cấu hình core 8, max 20, queue 100 |
| concurrency-023 | Ví dụ bounded buffer mâu thuẫn cơ chế: với một consumer, entry producer vừa push đã làm buffer không rỗng nên không thể remove trên buffer rỗng như mô tả | Chuyển ví dụ thành hai consumer; consumer thứ hai lấy entry trước, consumer thứ nhất thức dậy với if nên vẫn remove trên buffer rỗng |
| concurrency-024 | không lỗi | không sửa |
| concurrency-025 | Thiếu mục Trả lời mẫu khi phỏng vấn; nguyên nhân trong ví dụ flash sale gọi nhầm check-then-act là lost update dù câu UPDATE used = used + 1 đã nguyên tử ở DB | Bổ sung mục Trả lời mẫu khi phỏng vấn; sửa nguyên nhân ví dụ thành check-then-act (kiểm tra ở Java rồi mới UPDATE) |
| concurrency-026 | Thiếu mục Trả lời mẫu khi phỏng vấn | Bổ sung mục Trả lời mẫu khi phỏng vấn trước Senior tip |
| concurrency-027 | Thiếu mục Trả lời mẫu khi phỏng vấn | Bổ sung mục Trả lời mẫu khi phỏng vấn trước Senior tip |
| concurrency-028 | không lỗi | không sửa |
| concurrency-029 | không lỗi | không sửa |
| concurrency-030 | Dòng Senior tip bị thụt 2 space nên không render thành blockquote; trường refs rỗng thừa; snippet SingleFlight chưa xử lý trường hợp loaderPool.execute bị reject khiến future kẹt vĩnh viễn trong map | Bỏ thụt lề Senior tip; xoá refs rỗng; thêm try/catch quanh execute để completeExceptionally, remove(key, created) rồi throw lại |
Reviewed-by: kilo (T3650R)
