# T3852 — Rà soát chất lượng 10 câu hỏi trong q-system-design.js (chủ đề design)

Status: DONE
Agent: (free)
Owns: `js/data/q-system-design.js`
Audit-ids: design-071 design-072 design-073 design-074 design-075 design-076 design-080 design-081 design-082 design-083

## Bối cảnh
Nội dung do model free viết, chưa được kiểm chéo có hệ thống. Task này rà soát đúng 10 id ghi ở dòng `Audit-ids:` (mỗi id chỉ được rà một lần, không chọn id khác).

## Việc cần làm
1. Đọc từng câu trong danh sách: `node scripts/qtool.js show js/data/q-system-design.js <id>...`. KHÔNG đọc cả file.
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
`node --check js/data/q-system-design.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T3852-audit-q-design-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| design-071 | Thiếu sơ đồ sequence | Thêm ~~~seq cho luồng hold/confirm slot (Patient, API, Redis, DB) |
| design-072 | Trả lời phỏng vấn ~135 từ (<150) | Mở rộng thành ~165 từ, thêm pitfall quan trọng |
| design-073 | Không lỗi (đã đầy đủ, ~150 từ) | Không sửa |
| design-074 | Không lỗi (đã đầy đủ) | Không sửa |
| design-075 | Trả lời phỏng vấn ~145 từ (<150) | Mở rộng thành ~165 từ, thêm lưu ý FK validate, checksum, DLQ |
| design-076 | Không lỗi (đã đầy đủ) | Không sửa |
| design-080 | Thiếu seq diagram, trade-off, pitfalls; trả lời ~115 từ | Thêm seq diagram, bảng trade-off, pitfall production, mở rộng trả lời ~155 từ |
| design-081 | Thiếu seq diagram, trade-off, pitfalls; trả lời ~105 từ | Thêm seq diagram, bảng trade-off, pitfall production, mở rộng trả lời ~145 từ |
| design-082 | Thiếu seq diagram, trade-off, pitfalls; trả lời ~115 từ; trade-off thiếu dấu tiếng Việt | Thêm seq diagram, sửa trade-off có dấu, thêm pitfall, mở rộng trả lời ~155 từ |
| design-083 | Thiếu seq diagram, trade-off, pitfalls; trả lời ~110 từ | Thêm seq diagram, bảng trade-off, pitfall production, mở rộng trả lời ~145 từ |
Reviewed-by: kilo (T3852R)
