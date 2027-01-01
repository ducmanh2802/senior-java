# T4781 — Rà soát chất lượng 3 câu hỏi trong q-sql.js (chủ đề sql)

Status: DONE
Agent: claude
Owns: `js/data/q-sql.js`
Audit-ids: sql-193 sql-194 sql-195

## Bối cảnh
Nội dung do model free viết, chưa được kiểm chéo có hệ thống. Task này rà soát đúng 3 id ghi ở dòng `Audit-ids:` (mỗi id chỉ được rà một lần, không chọn id khác).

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
`node --check js/data/q-sql.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4781-audit-q-sql-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes
- Claude 2027-01-01 (workflow auditor + phản biện, bản sao D:/tmp-claude/au1). Đồng thời là review cho 3 câu mới của T4765.

| id | lỗi | đã sửa |
|---|---|---|
| sql-193 | cú pháp frame mặc định sai (RANGE UNBOUNDED PRECEDING TO CURRENT ROW); thiếu ý peer row; trả lời mẫu nói index tránh được sort khi chạy cả tháng (mâu thuẫn) | RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW + peer row; giải thích LAST_VALUE; index chỉ giúp khi lọc theo account, cả tháng xem EXPLAIN ANALYZE / work_mem |
| sql-194 | dấu điều chỉnh sai (-900.000 thay vì +900.000); UPDATE thiếu số dư đầu kỳ (SUM OVER bắt đầu từ 0); code Java lỗi | +900.000 ở 3 chỗ; CTE opening từ account_snapshot + SUM() OVER; sửa code và thứ tự effective_from, created_at, id |
| sql-195 | truy vấn không ORDER BY là Append, không phải Merge Append; CREATE INDEX CONCURRENTLY không chạy trên bảng partitioned; mâu thuẫn DEFAULT partition vs lỗi 'no partition of relation found for row'; 'shared memory phình' sai | Append vs Merge Append; quy trình ON ONLY → CONCURRENTLY từng partition → ATTACH PARTITION; tách 2 trường hợp có/không DEFAULT; relcache từng backend + max_locks_per_transaction |
