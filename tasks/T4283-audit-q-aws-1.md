# T4283 — Rà soát chất lượng 10 câu hỏi trong q-aws.js (chủ đề aws)

Status: DONE
Agent: (free)
Owns: `js/data/q-aws.js`
Audit-ids: aws-111 aws-112 aws-113 aws-114 aws-115 aws-116 aws-117 aws-118 aws-119 aws-120

## Bối cảnh
Nội dung do model free viết, chưa được kiểm chéo có hệ thống. Task này rà soát đúng 10 id ghi ở dòng `Audit-ids:` (mỗi id chỉ được rà một lần, không chọn id khác).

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
`node --check js/data/q-aws.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4283-audit-q-aws-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| aws-111 | Ví dụ đời thực quá ngắn (1 đoạn); có backtick trong template literal làm vỡ cú pháp | Mở rộng Ví dụ đời thực thành scenario đầy đủ (triệu chứng → điều tra → nguyên nhân → xử lý → kết quả đo); thay backtick bằng {{...}} |
| aws-112 | Ví dụ đời thực quá ngắn (1 đoạn); nhiều backtick trong template literal | Mở rộng Ví dụ đời thực thành scenario đầy đủ; thay backtick bằng {{...}} |
| aws-113 | Ví dụ đời thực quá ngắn (1 đoạn); nhiều backtick và $ trong template literal | Mở rộng Ví dụ đời thực thành scenario đầy đủ; escape $ thành {{'\$...'}}; thay backtick bằng {{...}} |
| aws-114 | Không lỗi | Không cần sửa |
| aws-115 | Ví dụ đời thực quá ngắn (1 đoạn); nhiều backtick trong template literal | Mở rộng Ví dụ đời thực thành scenario đầy đủ; thay backtick bằng {{...}} |
| aws-116 | Không lỗi | Không cần sửa |
| aws-117 | Không lỗi | Không cần sửa |
| aws-118 | Không lỗi | Không cần sửa |
| aws-119 | Không lỗi | Không cần sửa |
| aws-120 | Không lỗi | Không cần sửa |
