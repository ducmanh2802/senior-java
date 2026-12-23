# T4313 — Rà soát chất lượng 10 câu hỏi trong q-banking.js (chủ đề banking)

Status: DONE
Agent: (free)
Owns: `js/data/q-banking.js`
Audit-ids: banking-151 banking-152 banking-153 banking-154 banking-155 banking-156 banking-157 banking-158 banking-159 banking-160

## Bối cảnh
Nội dung do model free viết, chưa được kiểm chéo có hệ thống. Task này rà soát đúng 10 id ghi ở dòng `Audit-ids:` (mỗi id chỉ được rà một lần, không chọn id khác).

## Việc cần làm
1. Đọc từng câu trong danh sách: `node scripts/qtool.js show js/data/q-banking.js <id>...`. KHÔNG đọc cả file.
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
`node --check js/data/q-banking.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4313-audit-q-banking-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| banking-151 | không lỗi | không lỗi |
| banking-152 | không lỗi | không lỗi |
| banking-153 | không lỗi | không lỗi |
| banking-154 | không lỗi | không lỗi |
| banking-155 | không lỗi | không lỗi |
| banking-156 | không lỗi | không lỗi |
| banking-157 | `### Trả lời mẫu khi phỏng vấn` chỉ 146 từ, dưới mức 150 từ yêu cầu | Bổ sung 1 câu cuối (giới hạn thứ tự chỉ trong một phân vùng/kênh + cách dùng mốc thời gian sở) → 186 từ |
| banking-158 | `### Trả lời mẫu khi phỏng vấn` chỉ 144 từ, dưới mức 150 từ yêu cầu | Bổ sung 1 câu (ngưỡng chờ phụ thuộc mức tải và loại mã, phải theo dõi) → 173 từ |
| banking-159 | không lỗi | không lỗi |
| banking-160 | `### Trả lời mẫu khi phỏng vấn` chỉ 145 từ, dưới mức 150 từ yêu cầu | Bổ sung 1 câu (lệnh thua nhận lại số dư thật từ DB để khách hiểu lý do) → 176 từ |

Kiểm tra: `node --check js/data/q-banking.js` OK; `node scripts/build-light-index.js` OK; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4313-audit-q-banking-1.md` → `check-owned: OK`. Chỉ sửa nội dung `a` của 3 id trên bằng qtool `@@ fix`; số object không đổi.
Reviewed-by: kilo (T4313R)
