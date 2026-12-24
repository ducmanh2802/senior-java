# T4564 — Rà soát chất lượng 10 câu hỏi trong q-ai.js (chủ đề ai)

Status: DONE
Agent: (free)
Owns: `js/data/q-ai.js`
Audit-ids: ai-181 ai-182 ai-183 ai-184 ai-185 ai-186 ai-187 ai-188 ai-189 ai-190

## Bối cảnh
Nội dung do model free viết, chưa được kiểm chéo có hệ thống. Task này rà soát đúng 10 id ghi ở dòng `Audit-ids:` (mỗi id chỉ được rà một lần, không chọn id khác).

## Việc cần làm
1. Đọc từng câu trong danh sách: `node scripts/qtool.js show js/data/q-ai.js <id>...`. KHÔNG đọc cả file.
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
`node --check js/data/q-ai.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4564-audit-q-ai-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

Đã rà 10 id trong Audit-ids (mỗi id một lần), chỉ sửa `js/data/q-ai.js`. Không đổi id, không thêm/bỏ object.

| id | lỗi | đã sửa |
|---|---|---|
| ai-181 | không lỗi (đáp án 195 từ, đủ phần, markup/seq OK) | không sửa |
| ai-182 | không lỗi (đáp án 199 từ, `~~~seq` đủ 5 actor) | không sửa |
| ai-183 | Tổng thu hồi 5.960 USD không khớp các phần: (2.260−540)+1.700+1.200+800 = 5.420 | đổi "gây 1.700 USD thừa" → "gây 2.240 USD thừa"; tổng thành 5.960 (27,6%) và 5.960+600 ≥ 30% |
| ai-184 | "tổng 111 trên 120 (92,5%)" không khớp 102 + 17 − 7 = 112 | đổi thành "tổng 112 trên 120 (93,3%)" |
| ai-185 | không lỗi (đáp án 200 từ, số 79 = 48+31 và 31 = 26+5 khớp) | không sửa |
| ai-186 | không lỗi (đáp án 194 từ, 4+1,5+0,5 = 6% và 12.900/18.400 ≈ 30% khớp) | không sửa |
| ai-187 | thiếu `> Senior tip:` | thêm tip 1 câu (tách "từ chối đúng" / "trả lời đúng", ngưỡng riêng); đáp án vẫn 162 từ |
| ai-188 | thiếu `> Senior tip:` | thêm tip 1 câu (đo lại tỉ lệ tấn công sau mỗi đổi model/prompt); đáp án vẫn 188 từ |
| ai-189 | thiếu `> Senior tip:` | thêm tip 1 câu (chi phí trên mỗi kết quả thành công theo team); đáp án vẫn 154 từ |
| ai-190 | đáp án 144 từ, dưới mức 150 của yêu cầu 150–220 | thêm 1 câu thật về theo dõi chi phí thêm/re-ranking; đáp án 184 từ |

Kiểm tra sau khi sửa: `node --check js/data/q-ai.js` OK; `node scripts/qtool.js check js/data/q-ai.js <10 id>` → OK; đáp án 10 id đều 154–200 từ, không heading trùng, 0 ký tự CJK/loan, không backtick/`${`, `~~~` cân đối, đủ Tóm tắt/Ví dụ đời thực/Trả lời mẫu/Senior tip/follow; `node scripts/build-light-index.js` chạy OK; `node scripts/check-owned.js tasks/T4564-audit-q-ai-1.md` → `check-owned: OK`.

Validate cuối cùng: `node scripts/validate.js` → `OK — không có lỗi.` (giữa lúc chạy tạm có 3 lỗi trong `js/data/labs-gc.js` do agent khác đang sửa; sau đó validate hết lỗi và không có lỗi nào từ `q-ai.js`). Không có lỗi nào bị sửa ở file không thuộc task.
Reviewed-by: kilo (T4564R)
