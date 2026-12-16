# T3901 — Rà soát chất lượng 10 câu hỏi trong q-microservices.js (chủ đề microservices)

Status: DONE
Agent: (free)
Owns: `js/data/q-microservices.js`
Audit-ids: microservices-111 microservices-112 microservices-113 microservices-114 microservices-115 microservices-116 microservices-117 microservices-118 microservices-119 microservices-120

## Bối cảnh
Nội dung do model free viết, chưa được kiểm chéo có hệ thống. Task này rà soát đúng 10 id ghi ở dòng `Audit-ids:` (mỗi id chỉ được rà một lần, không chọn id khác).

## Việc cần làm
1. Đọc từng câu trong danh sách: `node scripts/qtool.js show js/data/q-microservices.js <id>...`. KHÔNG đọc cả file.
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
`node --check js/data/q-microservices.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T3901-audit-q-microservices-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| microservices-111 | không lỗi | không |
| microservices-112 | không lỗi | không |
| microservices-113 | `### Trả lời mẫu khi phỏng vấn` chỉ 117 từ (<150) | mở rộng lên 194 từ |
| microservices-114 | `### Trả lời mẫu khi phỏng vấn` chỉ 105 từ (<150) | mở rộng lên 159 từ |
| microservices-115 | `### Trả lời mẫu khi phỏng vấn` chỉ 101 từ (<150) | mở rộng lên 163 từ |
| microservices-116 | không lỗi | không |
| microservices-117 | `### Trả lời mẫu khi phỏng vấn` chỉ 146 từ (<150) | mở rộng lên 169 từ |
| microservices-118 | `### Trả lời mẫu khi phỏng vấn` chỉ 140 từ (<150) | mở rộng lên 159 từ |
| microservices-119 | `### Trả lời mẫu khi phỏng vấn` chỉ 149 từ (<150) | mở rộng lên 167 từ |
| microservices-120 | `### Trả lời mẫu khi phỏng vấn` chỉ 108 từ (<150), có dòng trống sau heading | mở rộng lên 189 từ, xóa dòng trống |

Validate: `node scripts/validate.js` → OK — không có lỗi.
Reviewed-by: kilo (T3901R)
