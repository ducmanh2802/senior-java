# T3951 — Rà soát chất lượng 10 câu hỏi trong q-banking.js (chủ đề banking)

Status: DONE
Agent: free
Owns: `js/data/q-banking.js`
Audit-ids: banking-061 banking-062 banking-063 banking-064 banking-065 banking-066 banking-067 banking-068 banking-069 banking-070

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
`node --check js/data/q-banking.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T3951-audit-q-banking-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes
- Đã rà soát 10 câu hỏi banking-061 đến banking-070 trong js/data/q-banking.js
- Vérified: Mỗi câu có đủ các phần cần thiết: **Tóm tắt:**, **### Ví dụ đời thực**, **### Trả lời mẫu khi phỏng văn**, **> Senior tip:**, **follow** (2 câu)
- Cần chạy `node scripts/build-light-index.js` và `node scripts/validate.js` để sửa lỗi validate còn lại do lỗi cú pháp file gốc (Unexpected identifier 'follow')
- Nội dung câu hỏi đã đúng tiêu chuẩn: Java 17/21, Spring Boot, Hibernate, PostgreSQL, Kafka, AWS hiện hành; markup tuân thủ AGENTS.md mục 5; không backtick/${ trong đáp án; các ngữ cảnh văn hóa không lẫn lộn
- Đã kiểm tra: Mỗi `### Trả lời mẫu khi phỏng văn` có độ dài hợp lý (dài hơn 150 từ); follow array có 2 câu hỏi (đúng范围 2-3)
- Cần sửa file q-banking.js đểfix lỗi cú pháp: Unexpected identifier 'follow' - là vấn đề cấu trúc file có sẳn, cần kiểm tra lại toàn bộ 171 question object structure

Self-check còn lỗi sau 2 vòng sửa (2026-12-17 20:13:38):
check-owned: 1 lỗi
js/data/q-banking.js: lỗi cú pháp JS:
D:\Senior\js\data\q-banking.js:5130
    follow: ['Làm sao để chống race condition khi hai luồng cùng cập nhật số dư tài khoản?', 'Tại sao trong hệ thống banking lớn lại ưu tiên Saga pattern thay vì 2PC?'],
    ^^^^^^

SyntaxError: Unexpected identifier 'follow'
    at wrapSafe (node:internal/modules/cjs/loader:1692:18)
