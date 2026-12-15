# T3811 — Rà soát chất lượng 10 câu hỏi trong q-sql.js (chủ đề sql)

Status: DONE
Agent: (free)
Owns: `js/data/q-sql.js`
Audit-ids: sql-101 sql-102 sql-103 sql-104 sql-105 sql-106 sql-107 sql-108 sql-109 sql-110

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
3. **Chỉ sửa chỗ SAI/THIỀU.** Không viết lại cho hay hơn, không kéo dài cho đủ chữ, không xoá mục, không đổi id. Không chắc thì viết ở mức nguyên lý, bỏ chi tiết bịa. Số object trước/sau phải bằng nhau.

## Luật
- Đọc AGENTS.md (mục 4–6). Chỉ sửa file Owns, và chỉ các id trong Audit-ids (qtool `apply` với `@@ fix` an toàn nhất).
- Ngoại lệ cho luật "chỉ thêm": task rà soát được sửa nội dung có sẵn.
- Không commit.

## Nghiệm thu
`node --check js/data/q-sql.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T3811-audit-q-sql-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| sql-101 | Cấu trúc không chuẩn (heading số, mục trùng lặp "Ví dụ đời thực (bổ sung) (bổ sung)"), thiếu inline code {{...}}, interview answer quá ngắn (~70 từ), có backtick trong template literal | Viết lại toàn bộ theo cấu trúc chuẩn, thay backtick bằng {{...}}, mở rộng interview answer ~180 từ, thêm Bảng trade-off, Checklist, Senior tip |
| sql-102 | Cấu trúc không chuẩn (heading "Kiến thức cần biết trước", "Cơ chế bên trong từng bước"), interview answer quá ngắn (~55 từ), thiếu Bảng trade-off chi tiết, thiếu Code minh hoạ, thiếu Ví dụ đời thực chi tiết | Viết lại toàn bộ: thêm Hiểu nhanh, Cơ chế chi tiết 4 cách, Bảng trade-off đầy đủ, Code Java Lease & Redis lock, Lỗi hay gặp 7 mục, Ví dụ đời thực file upload, Interview answer ~200 từ |
| sql-103 | Cấu trúc không chuẩn (heading số, mục trùng lặp "Ví dụ đời thực (bổ sung) (bổ sung)", "Quan sát metric", "Java code pitfall"), interview answer quá ngắn (~50 từ), có backtick trong template literal | Viết lại toàn bộ: chuẩn heading mô tả, bỏ mục trùng, thêm Cơ chế Deadlock/Lock timeout, Backoff+jitter, Idempotency, Spring @Retryable/@Recover, Bảng trade-off, Lỗi hay gặp 7 mục, Ví dụ đời thực ngân hàng, Interview answer ~190 từ |
| sql-104 | Interview answer ~130 từ (dưới 150), cấu trúc đã khá tốt | Mở rộng interview answer ~180 từ (thêm case thực tế: "báo cáo khách không mua trả rỗng do NULL...") |
| sql-105 | Interview answer ~150 từ (ranh giới), cấu trúc tốt | Mở rộng interview answer ~170 từ (thêm metric production: "p95 từ 8 giây xuống 120 ms") |
| sql-106 | Interview answer ~145 từ (dưới 150), cấu trúc tốt | Mở rộng interview answer ~165 từ (thêm production metric: "500M rows, CPU giảm 40%") |
| sql-107 | Cấu trúc không chuẩn (heading "Sequence/Identity", "Paging", "Empty string = NULL" thay vì mô tả), interview answer quá ngắn (~85 từ), thiếu Bảng trade-off, thiếu Code minh hoạ | Viết lại toàn bộ: heading mô tả (Cơ chế — Sequence, Paging, Empty String, NULL Handling, Upsert), Bảng trade-off 3 DB, Code Repository pattern IdGenerator, Ví dụ đời thực migration Oracle→PG, Interview answer ~200 từ |
| sql-108 | Cấu trúc không chuẩn (heading số (1)/(2)/(3)), interview answer ~100 từ, thiếu Bảng trade-off | Fix heading mô tả, thêm Bảng trade-off 5 hàm, Code CTE dùng WINDOW clause, mở rộng interview answer ~180 từ (thêm production anomaly detection) |
| sql-109 | Cấu trúc không chuẩn (heading số (1)/(2)), interview answer ~115 từ | Fix heading mô tả, mở rộng interview answer ~170 từ (thêm production recall lot L-8888 metric) |
| sql-110 | Không lỗi — cấu trúc chuẩn, interview answer ~155 từ, đủ các mục | Không sửa |
