# T3765 — Rà soát chất lượng 10 câu hỏi trong q-sql.js (chủ đề sql)

Status: DONE
Agent: (free)
Owns: `js/data/q-sql.js`
Audit-ids: sql-071 sql-072 sql-073 sql-074 sql-075 sql-076 sql-077 sql-078 sql-079 sql-080

## Bối cảnh
Nội dung do model free viết, chưa được kiểm chéo có hệ thống. Task này rà soát đúng 10 id ghi ở dòng `Audit-ids:` (mỗi id chỉ được rà một lần, không chọn id khác).

## Việc cần làm
1. Đọc từng câu trong danh sách: `node scripts/qtool.js show js/data/q-sql.js <id>...`. KHÔNG đọc cả file.
2. Với MỖI câu kiểm tra:
   - Đúng kỹ thuật Java 17/21, Spring Boot 3.x/4.x, Hibernate 6/7, PostgreSQL 15+, Kafka 3.x, AWS hiện hành: không bịa API/flag/giá trị mặc định, đúng cơ chế, số liệu hợp lý, không nói đã lỗi thời.
   - Markup đúng AGENTS.md mục 5 (không backtick, không `${`, ~~~ khối đóng mở đủ, ~~~seq/~~~flow đúng cú pháp).
   - Không lẫn chữ Trung/Nhật/Hàn hay từ nước ngoài lạc vào.
   - Đủ các phần theo mục 6: **Tóm tắt:**, ### Ví dụ đời thực, ### Trả lời mẫu khi phỏng vấn, > Senior tip:, follow.
   - Mỗi id phải có `### Trả lời mẫu khi phỏng vấn` dài **150–220 từ** (đếm thật); thiếu hoặc dưới 100 từ thì **thêm/viết lại** (giọng nói tự nhiên của ứng viên Senior).
   - Không có mục trùng lặp (ví dụ hai heading "Cơ chế" / hai "### Ví dụ đời thực"): gộp lại; không còn từ rác/chữ vô nghĩa, không còn dấu đầu dòng hỏng kiểu `+- ` (đổi thành `- `).
   - Mọi ~~~seq phải khai báo đủ actor ở dòng `actors:` (mọi tên xuất hiện trong mũi tên đều phải có trong danh sách).
3. **Chỉ sửa chỗ SAI/THIẾU.** Không viết lại cho hay hơn, không kéo dài cho đủ chữ, không xoá mục, không đổi id. Không chắc thì viết ở mức nguyên lý, bỏ chi tiết bịa. Số object trước/sau phải bằng nhau.

## Luật
- Đọc AGENTS.md (mục 4–6). Chỉ sửa file Owns, và chỉ các id trong Audit-ids (qtool `apply` với `@@ fix` an toàn nhất).
- Ngoại lệ cho luật "chỉ thêm": task rà soát được sửa nội dung có sẵn.
- Không commit.

## Nghiệm thu
`node --check js/data/q-sql.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T3765-audit-q-sql-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| sql-071 | Không lỗi | không lỗi |
| sql-072 | Không lỗi | không lỗi |
| sql-073 | Không lỗi | không lỗi |
| sql-074 | Không lỗi | không lỗi |
| sql-075 | `### Trả lời mẫu khi phỏng vấn` chỉ 87 từ (<100), thiếu chi tiết đọc plan | Bổ sung chi tiết BUFFERS, misestimate, rollback cho query ghi → 175 từ |
| sql-076 | `### Trả lời mẫu khi phỏng vấn` chỉ 62 từ (<100) | Bổ sung ví dụ index, partial index, chi phí write, pg_stat_user_indexes → 162 từ |
| sql-077 | `### Trả lời mẫu khi phỏng vấn` chỉ 67 từ (<100) | Bổ sung deadlock_timeout, pg_prepared_xacts, replication slot, advisory lock trộn lẫn → 156 từ |
| sql-078 | `### Trả lời mẫu khi phỏng vấn` chỉ 69 từ (<100) | Bổ sung partial index, sweeper, idempotency, so sánh NOWAIT → 161 từ |
| sql-079 | `### Trả lời mẫu khi phỏng vấn` chỉ 67 từ (<100) | Bổ sung autovacuum ngưỡng, pg_repack vs VACUUM FULL, wraparound, long-running tx → 155 từ |
| sql-080 | `### Trả lời mẫu khi phỏng vấn` chỉ 106 từ (<150) | Bổ sung double-entry chi tiết, FOR UPDATE thứ tự id, affected rows, reversal → 160 từ |
Reviewed-by: kilo (T3765R)
