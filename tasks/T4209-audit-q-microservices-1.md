# T4209 — Rà soát chất lượng 6 câu hỏi trong q-microservices.js (chủ đề microservices)

Status: DONE
Agent: (free)
Owns: `js/data/q-microservices.js`
Audit-ids: microservices-179 microservices-180 microservices-181 microservices-182 microservices-183 microservices-184

## Bối cảnh
Nội dung do model free viết, chưa được kiểm chéo có hệ thống. Task này rà soát đúng 6 id ghi ở dòng `Audit-ids:` (mỗi id chỉ được rà một lần, không chọn id khác).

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
`node --check js/data/q-microservices.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4209-audit-q-microservices-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| microservices-179 | không lỗi | - |
| microservices-180 | không lỗi | - |
| microservices-181 | không lỗi | - |
| microservices-182 | `group.id/mot generation` thiếu dấu này; `Luôn coppia topic cần ghép theo key` (từ Ita-lêne) lạc vào đáp án | đã sửa: `một`, `cặp` |
| microservices-183 | không lỗi | - |
| microservices-184 | không lỗi | - |

Chi tiết kiểm tra file của mình: `node --check js/data/q-microservices.js` OK; `node scripts/validate.js q-microservices.js` OK (không lỗi nào về 6 id); `node scripts/check-owned.js` → OK. Không sửa question metadata, chỉ sửa 2 chữ sai trong đáp án microservices-182, số object không đổi.

Ghi chú về môi trường (không thuộc nhiệm vụ sửa của T4209): full `node scripts/validate.js` và `node scripts/build-light-index.js` không thể chạy OK vì `js/data/lessons-design.js` bị lỗi cú pháp (backtick `` `strategy` `` dòng 8267, ký tự Hán "造成" dòng 8279) — file đã bị thay đổi trong working tree sau HEAD, không phải tôi sửa, không thuộc quyền sở hữu T4209 (rule 3 AGENTS.md). Cần người tích hợp sửa `lessons-design.js` rồi chạy lại `build-light-index.js` + `validate.js` toàn diện.
Reviewed-by: kilo (T4209R)
