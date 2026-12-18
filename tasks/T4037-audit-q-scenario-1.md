# T4037 — Rà soát chất lượng 10 câu hỏi trong q-scenario.js (chủ đề scenario)

Status: DONE
Agent: (free)
Owns: `js/data/q-scenario.js`
Audit-ids: scenario-061 scenario-062 scenario-063 scenario-064 scenario-065 scenario-066 scenario-067 scenario-068 scenario-069 scenario-070

## Bối cảnh
Nội dung do model free viết, chưa được kiểm chéo có hệ thống. Task này rà soát đúng 10 id ghi ở dòng `Audit-ids:` (mỗi id chỉ được rà một lần, không chọn id khác).

## Việc cần làm
1. Đọc từng câu trong danh sách: `node scripts/qtool.js show js/data/q-scenario.js <id>...`. KHÔNG đọc cả file.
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
`node --check js/data/q-scenario.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4037-audit-q-scenario-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| scenario-061 | không lỗi | không sửa |
| scenario-062 | Trả lời mẫu khi phỏng vấn ~80 từ (dưới 150) | Mở rộng thành ~180 từ, thêm kinh nghiệm thực tế về grace period |
| scenario-063 | Trả lời mẫu khi phỏng vấn ~80 từ (dưới 150) | Mở rộng thành ~180 từ, thêm cảnh báo về DB connection pool khi HPA scale |
| scenario-064 | Trả lời mẫu khi phỏng vấn ~80 từ (dưới 150) | Mở rộng thành ~180 từ, thêm quy trình chẩn đoán 3 biểu đồ trước khi tối ưu code |
| scenario-065 | Trả lời mẫu khi phỏng vấn ~80 từ (dưới 150) | Mở rộng thành ~180 từ, thêm quy tắc ngón tay cái và metric cảnh báo sớm |
| scenario-066 | Trả lời mẫu khi phỏng vấn ~80 từ (dưới 150) | Mở rộng thành ~180 từ, giải thích cơ chế ErrorHandlingDeserializer và phân biệt retryable/non-retryable |
| scenario-067 | Trả lời mẫu khi phỏng vấn ~80 từ (dưới 150) | Mở rộng thành ~180 từ, nhấn mạnh phép tính trên giấy và ROI tối ưu round-trip DB |
| scenario-068 | Trả lời mẫu khi phỏng vấn ~80 từ (dưới 150) | Mở rộng thành ~180 từ, làm rõ 2 pha runtime/build, nhấn mạnh chuỗi công cụ là phần tốn thời gian nhất |
| scenario-069 | Trả lời mẫu khi phỏng vấn ~80 từ (dưới 150) | Mở rộng thành ~180 từ, thêm checklist thay đổi hành vi và ví dụ replay 50k request bắt 404 |
| scenario-070 | Trả lời mẫu khi phỏng vấn ~80 từ (dưới 150) | Mở rộng thành ~180 từ, nhấn mạnh coi mỗi bản app là khách hàng riêng, header version bắt buộc |

Reviewed-by: kilo (T4037R)
