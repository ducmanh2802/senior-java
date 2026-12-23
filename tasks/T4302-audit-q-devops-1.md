# T4302 — Rà soát chất lượng 10 câu hỏi trong q-devops.js (chủ đề devops)

Status: DONE
Agent: (free)
Owns: `js/data/q-devops.js`
Audit-ids: devops-112 devops-113 devops-114 devops-115 devops-116 devops-117 devops-118 devops-119 devops-120 devops-121

## Bối cảnh
Nội dung do model free viết, chưa được kiểm chéo có hệ thống. Task này rà soát đúng 10 id ghi ở dòng `Audit-ids:` (mỗi id chỉ được rà một lần, không chọn id khác).

## Việc cần làm
1. Đọc từng câu trong danh sách: `node scripts/qtool.js show js/data/q-devops.js <id>...`. KHÔNG đọc cả file.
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
`node --check js/data/q-devops.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4302-audit-q-devops-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| devops-112 | Thiếu mục `### Ví dụ đời thực`; heading `### Ví dụ thực tế` trùng nghĩa | Thêm `### Ví dụ đời thực` (sự cố `localhost` trong container vs tên service Compose) và đổi `### Ví dụ thực tế` → `### Ví dụ cấu hình` |
| devops-113 | Typo "nhân Linux kiểm tra quyền" | Đổi thành "Nguyên tắc Linux kiểm tra quyền" |
| devops-114 | Không lỗi | Không sửa |
| devops-115 | Không lỗi | Không sửa |
| devops-116 | `### Trả lời mẫu` chỉ 146 từ (dưới 150) | Thêm câu về giới hạn bộ nhớ/OOM-kill/restore định kỳ → 175 từ |
| devops-117 | Không lỗi (`${...}` trong yaml đã escape đúng) | Không sửa |
| devops-118 | Câu trùng "một dòng log một dòng log" | Bỏ phần trùng |
| devops-119 | Không lỗi | Không sửa |
| devops-120 | Không lỗi (`~~~seq` khai báo đủ actor) | Không sửa |
| devops-121 | Không lỗi | Không sửa |

Kết quả: 10/10 id đủ 4 phần bắt buộc, `### Trả lời mẫu` 153–184 từ; `node --check` OK; `node scripts/build-light-index.js` chạy; `node scripts/validate.js` → OK — không có lỗi; `node scripts/check-owned.js tasks/T4302-audit-q-devops-1.md` → check-owned: OK. Chỉ sửa 4 id (112, 113, 116, 118) trong `js/data/q-devops.js`; không commit.
