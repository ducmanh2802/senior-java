# T4312 — Rà soát chất lượng 10 câu hỏi trong q-devops.js (chủ đề devops)

Status: DONE
Agent: (free)
Owns: `js/data/q-devops.js`
Audit-ids: devops-152 devops-153 devops-154 devops-155 devops-156 devops-157 devops-158 devops-159 devops-160 devops-161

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
`node --check js/data/q-devops.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4312-audit-q-devops-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| devops-152 | không lỗi | không cần sửa |
| devops-153 | `### Trả lời mẫu khi phỏng vấn` 145 từ (<150) | Bổ sung nội dung lên 159 từ |
| devops-154 | không lỗi | không cần sửa |
| devops-155 | không lỗi | không cần sửa |
| devops-156 | `### Trả lời mẫu khi phỏng vấn` 148 từ (<150) | Bổ sung nội dung lên 165 từ |
| devops-157 | không lỗi | không cần sửa |
| devops-158 | Trùng mục **Tóm tắt:**; mục "Trả lời miệng 1 phút" trùng nội dung "Trả lời mẫu khi phỏng vấn" (~60 từ <150) | Xoá mục Tóm tắt trùng, xoá mục Trả lời miệng 1 phút, viết lại Trả lời mẫu khi phỏng vấn 152 từ |
| devops-159 | Trùng mục **Tóm tắt:**; mục "Trả lời miệng 1 phút" trùng nội dung "Trả lời mẫu khi phỏng vấn" (~80 từ <150) | Xoá mục Tóm tắt trùng, xoá mục Trả lời miệng 1 phút, viết lại Trả lời mẫu khi phỏng vấn 165 từ |
| devops-160 | Mục "Trả lời miệng 1 phút" trùng nội dung "Trả lời mẫu khi phỏng vấn" (~95 từ <150) | Xoá mục Trả lời miệng 1 phút, viết lại Trả lời mẫu khi phỏng vấn 158 từ |
| devops-161 | Mục "Trả lời miệng 1 phút" trùng gần đúng "Trả lời mẫu khi phỏng vấn"; viết sai "JDK 14+" | Xoá mục Trả lời miệng 1 phút, sửa "JDK 14+" → "JDK 18+", giữ Trả lời mẫu khi phỏng vấn 175 từ |
