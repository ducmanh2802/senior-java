# T3753 — Rà soát chất lượng 10 câu hỏi trong q-java.js (chủ đề core)

Status: DONE
Agent: (free)
Owns: `js/data/q-java.js`
Audit-ids: core-110 core-111 core-112 core-113 core-114 core-115 core-116 core-117 core-118 core-119

## Bối cảnh
Nội dung do model free viết, chưa được kiểm chéo có hệ thống. Task này rà soát đúng 10 id ghi ở dòng `Audit-ids:` (mỗi id chỉ được rà một lần, không chọn id khác).

## Việc cần làm
1. Đọc từng câu trong danh sách: `node scripts/qtool.js show js/data/q-java.js <id>...`. KHÔNG đọc cả file.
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
`node --check js/data/q-java.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T3753-audit-q-core-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| core-110 | ### Trả lời mẫu khi phỏng vấn ~87 từ (< 150) | Viết lại 176 từ, giọng Senior, giữ ý kiến kỹ thuật |
| core-111 | ### Trả lời mẫu khi phỏng vấn ~55 từ (< 100) | Viết lại 172 từ, bổ sung CompletableFuture + error code |
| core-112 | ### Trả lời mẫu khi phỏng vấn ~45 từ (< 100) | Viết lại 169 từ, bổ sung sealed/pattern matching + ví dụ |
| core-113 | ### Trả lời mẫu khi phỏng vấn ~118 từ (< 150) | Mở rộng 173 từ, bổ sung rollbackFor + async |
| core-114 | ### Trả lời mẫu khi phỏng vấn ~96 từ (< 100) | Viết lại 161 từ, bổ sung null resource + idempotent close |
| core-115 | ### Trả lời mẫu khi phỏng vấn ~95 từ (< 100) | Viết lại 170 từ, bổ sung covariant/generic + bài học thực tế |
| core-116 | ### Trả lời mẫu khi phỏng vấn ~101 từ (< 150) | Mở rộng 176 từ, bổ sung frame layout + Compressed OOPs |
| core-117 | ### Trả lời mẫu khi phỏng vấn ~145 từ (< 150) | Mở rộng 200 từ, bổ sung 3 giai đoạn + TCCL |
| core-118 | ### Trả lời mẫu khi phỏng vấn ~144 từ (< 150) | Mở rộng 199 từ, bổ sung bộ đếm reentrant + volatile |
| core-119 | ### Trả lời mẫu khi phỏng vấn ~124 từ (< 150) | Mở rộng 194 từ, bổ sung this()/super() chi tiết + equals/hashCode |

Markup, ~~~seq/~~~flow actors, sections (Tóm tắt, Ví dụ đời thực, Senior tip, follow) và kỹ thuật đã kiểm tra: không lỗi.
Reviewed-by: kilo (T3753R)
