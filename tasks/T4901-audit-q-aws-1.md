# T4901 — Rà soát chất lượng 3 câu hỏi trong q-aws.js (chủ đề aws)

Status: DONE
Agent: (free)
Owns: `js/data/q-aws.js`
Audit-ids: aws-175 aws-176 aws-177

## Bối cảnh
Nội dung do model free viết, chưa được kiểm chéo có hệ thống. Task này rà soát đúng 3 id ghi ở dòng `Audit-ids:` (mỗi id chỉ được rà một lần, không chọn id khác).

## Việc cần làm
1. Đọc từng câu trong danh sách: `node scripts/qtool.js show js/data/q-aws.js <id>...`. KHÔNG đọc cả file.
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
`node --check js/data/q-aws.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4901-audit-q-aws-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| aws-175 | Trả lời mẫu 86 từ (<100); ví dụ chi phí lệch 1000× (500 task/21,6GB nhưng tính như 21,6TB); "~22 USD giờ" sai đơn vị; claim "SDK caching secret" không đúng cho SDK mặc định | Viết lại trả lời mẫu 176 từ; 500 → 500.000 task, 4,3 triệu → 4,3 tỷ, 21,6GB → 21,6TB, công thức theo GB; "~22 USD giờ" → "~22 USD/tháng"; thay bằng cache ở tầng ứng dụng |
| aws-176 | Trả lời mẫu 84 từ (<100); "thường giảm ~66%" quá mức (AWS: up to 66%); "DB wait_timeout" là setting MySQL, không có trong PostgreSQL | Viết lại trả lời mẫu 170 từ; 3 chỗ "~66%" → "có thể giảm tới ~66%"; thay wait_timeout bằng idle_session_timeout/keepalive của DB (YAML + Senior tip) |
| aws-177 | Trả lời mẫu 59 từ (<100); "zonal endpoint" không phải thuật ngữ AWS | Viết lại trả lời mẫu 159 từ; "dùng zonal endpoint" → "dùng endpoint ở từng AZ" |

Kiểm tra: `node --check` OK; `build-light-index` OK; `validate.js` → `OK — không có lỗi.`; `check-owned` → OK; số từ trả lời mẫu (có heading): 183/177/166.
Reviewed-by: opencode (T4901R)
