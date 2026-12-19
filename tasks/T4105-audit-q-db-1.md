# T4105 — Rà soát chất lượng 10 câu hỏi trong q-spring-data.js (chủ đề db)

Status: DONE
Agent: (free)
Owns: `js/data/q-spring-data.js`
Audit-ids: db-069 db-070 db-071 db-072 db-073 db-074 db-075 db-076 db-077 db-078

## Bối cảnh
Nội dung do model free viết, chưa được kiểm chéo có hệ thống. Task này rà soát đúng 10 id ghi ở dòng `Audit-ids:` (mỗi id chỉ được rà một lần, không chọn id khác).

## Việc cần làm
1. Đọc từng câu trong danh sách: `node scripts/qtool.js show js/data/q-spring-data.js <id>...`. KHÔNG đọc cả file.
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
`node --check js/data/q-spring-data.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4105-audit-q-db-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi tìm thấy | đã sửa |
|---|---|---|
| db-069 | Không lỗi. Đủ Tóm tắt / Ví dụ đời thực / Trả lời mẫu / Senior tip / follow; markup hợp lệ, không backtick, không `${`, fence ~~~ cân bằng; Trả lời mẫu 175 từ (∈150–220). | Không |
| db-070 | Không lỗi. Cùng kiểm tra trên; Trả lời mẫu 169 từ. | Không |
| db-071 | Trả lời mẫu chỉ 145 từ (<150). | Đã viết lại phần `### Trả lời mẫu khi phỏng vấn` → 199 từ, giọng ứng viên Senior, giữ nguyên ý kỹ thuật. |
| db-072 | Trả lời mẫu chỉ 141 từ (<150). | Đã viết lại phần `### Trả lời mẫu khi phỏng vấn` → 161 từ. |
| db-073 | Trả lời mẫu chỉ 111 từ (<150). | Đã viết lại phần `### Trả lời mẫu khi phỏng vấn` → 162 từ, bổ sung Lua atomic, failover 1-2s. |
| db-074 | Trả lời mẫu chỉ 99 từ (<150). | Đã viết lại phần `### Trả lời mẫu khi phỏng vấn` → 203 từ, bổ sung WAIT/fsync, SLO durability Tier 1-3. |
| db-075 | Trả lời mẫu chỉ 124 từ (<150). | Đã viết lại phần `### Trả lời mẫu khi phỏng vấn` → 167 từ, bổ sung checklist production. |
| db-076 | Trả lời mẫu chỉ 117 từ (<150). | Đã viết lại phần `### Trả lời mẫu khi phỏng vấn` → 166 từ, bổ sung EXPLAIN, index ghép, DATE() hàm. |
| db-077 | Không lỗi. Cùng kiểm tra trên; Trả lời mẫu 158 từ; ~~~seq actors đầy đủ (Ứng dụng, Cơ sở dữ liệu). | Không |
| db-078 | Trả lời mẫu chỉ 129 từ (<150). | Đã viết lại phần `### Trả lời mẫu khi phỏng vấn` → 163 từ, bổ sung JOIN, SELECT *, số liệu 20.001→1 query. |

Tất cả 10 id: không backtick, không `${`, không ký tự Trung/Nhật/Hàn, không đầu dòng `+- ` hỏng, không heading `###` trùng, số object không đổi, không đổi id.

Ghi chặn: `node scripts/build-light-index.js` và `node scripts/validate.js` không thể in OK trong worktree này do file `js/data/lessons-modern.js` (KHÔNG thuộc sở hữu task này, đã bị hỏng trước khi bắt đầu) gây lỗi "Invalid or unexpected token", làm dừng toàn bộ validate-chain; `index-light.js` stale là hậu quả của cùng nguyên nhân. Lỗi validate không liên quan `q-spring-data.js` hay db-069..db-078. `node --check js/data/q-spring-data.js` OK; `node scripts/check-owned.js tasks/T4105-audit-q-db-1.md` in `check-owned: OK`. Luật AGENTS.md mục 3 cấm sửa file không sở hữu, nên không thể sửa lessons-modern.js; đề xuất integrator khôi phục/sửa lessons-modern.js rồi chạy lại build-light-index + validate.
Reviewed-by: kilo (T4105R)
