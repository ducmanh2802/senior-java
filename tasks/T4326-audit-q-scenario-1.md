# T4326 — Rà soát chất lượng 10 câu hỏi trong q-scenario.js (chủ đề scenario)

Status: DONE
Agent: (free)
Owns: `js/data/q-scenario.js`
Audit-ids: scenario-231 scenario-232 scenario-233 scenario-234 scenario-235 scenario-236 scenario-237 scenario-238 scenario-239 scenario-240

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
`node --check js/data/q-scenario.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4326-audit-q-scenario-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

Bảng rà soát (mỗi id một dòng):

| id | lỗi | đã sửa |
|---|---|---|
| scenario-231 | Thiếu `### Ví dụ đời thực` và `### Trả lời mẫu khi phỏng vấn` | Thêm cả hai; đáp án mẫu 185 từ |
| scenario-232 | Thiếu `### Ví dụ đời thực` và `### Trả lời mẫu khi phỏng vấn` | Thêm cả hai; đáp án mẫu 169 từ |
| scenario-233 | Thiếu `### Ví dụ đời thực` và `### Trả lời mẫu khi phỏng vấn` | Thêm cả hai; đáp án mẫu 150 từ |
| scenario-234 | Thiếu `### Ví dụ đời thực` và `### Trả lời mẫu khi phỏng vấn` | Thêm cả hai; đáp án mẫu 174 từ |
| scenario-235 | Thiếu `### Ví dụ đời thực` và `### Trả lời mẫu khi phỏng vấn` | Thêm cả hai; đáp án mẫu 185 từ |
| scenario-236 | Thiếu hai mục trên; seq thiếu actor `StaffB` | Thêm hai mục; bổ sung `StaffB` vào `actors:` |
| scenario-237 | Thiếu hai mục trên; seq thiếu actor `User` | Thêm hai mục; bổ sung `User` vào `actors:` |
| scenario-238 | Thiếu `### Ví dụ đời thực` và `### Trả lời mẫu khi phỏng vấn` | Thêm cả hai; đáp án mẫu 184 từ |
| scenario-239 | Thiếu `### Ví dụ đời thực` và `### Trả lời mẫu khi phỏng vấn` | Thêm cả hai; đáp án mẫu 177 từ |
| scenario-240 | Thiếu `### Ví dụ đời thực` và `### Trả lời mẫu khi phỏng vấn` | Thêm cả hai; đáp án mẫu 180 từ |

Ghi chú: giữ nguyên `### Trả lời mẫu từng tầng` như phần đào sâu 5 tầng; `### Trả lời mẫu khi phỏng vấn` là bản nói 150–220 từ theo yêu cầu task. Không đổi id, không thêm/bỏ object (scenario vẫn 260 câu), không sửa file khác ngoài `js/data/q-scenario.js` và file task này.
Reviewed-by: kilo (T4326R)
