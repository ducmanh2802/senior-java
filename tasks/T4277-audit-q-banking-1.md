# T4277 — Rà soát chất lượng 10 câu hỏi trong q-banking.js (chủ đề banking)

Status: DONE
Agent: (free)
Owns: `js/data/q-banking.js`
Audit-ids: banking-141 banking-142 banking-143 banking-144 banking-145 banking-146 banking-147 banking-148 banking-149 banking-150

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
`node --check js/data/q-banking.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4277-audit-q-banking-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| banking-141 | không lỗi | — |
| banking-142 | không lỗi | — |
| banking-143 | không lỗi | — |
| banking-144 | không lỗi | — |
| banking-145 | ### Trả lời mẫu khi phỏng vấn 128 từ, dưới ngưỡng 150 | Bổ sung thêm đoạn về integration layer gọi thẳng core, mã tham chiếu xuyên suốt, nâng cấp core chỉ sửa lớp tích hợp |
| banking-146 | ### Trả lời mẫu khi phỏng vấn 125 từ, dưới ngưỡng 150 | Bổ sung thêm đoạn về chưa có bằng chứng thì chưa kết luận, mốc leo thang và cửa sổ NOT_FOUND |
| banking-147 | ### Trả lời mẫu khi phỏng vấn 117 từ, dưới ngưỡng 150 | Bổ sung thêm đoạn về kiểm tra lại lúc xả hàng, ngưỡng tốc độ xả, kinh nghiệm ca đêm |
| banking-148 | ### Trả lời mẫu khi phỏng vấn 119 từ, dưới ngưỡng 150 | Bổ sung thêm đoạn về bảng trách nhiệm hub/core, nguồn sự thật thứ hai |
| banking-149 | ### Trả lời mẫu khi phỏng vấn 129 từ, dưới ngưỡng 150 | Bổ sung thêm đoạn về quy tắc bốn mắt cưỡng chế, checker không được sửa số tiền |
| banking-150 | ### Trả lời mẫu khi phỏng vấn 139 từ, dưới ngưỡng 150 | Bổ sung thêm đoạn về năng lực lead, thông báo khách nhất quán, đóng sự cố bằng đối soát |
Reviewed-by: kilo (T4277R)
