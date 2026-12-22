# T4247 — Rà soát chất lượng 10 câu hỏi trong q-devops.js (chủ đề devops)

Status: DONE
Agent: (free)
Owns: `js/data/q-devops.js`
Audit-ids: devops-001 devops-002 devops-003 devops-004 devops-005 devops-006 devops-007 devops-008 devops-009 devops-010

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
`node --check js/data/q-devops.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4247-audit-q-devops-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| devops-001 | `### Trả lời mẫu khi phỏng vấn` dài 137 từ (< 150) | Bổ sung câu nhắc quét image, kiểm tra {{docker history}}, chọn distroless/JRE và Buildpacks → 171 từ |
| devops-002 | `### Trả lời mẫu khi phỏng vấn` dài 131 từ (< 150) | Bổ sung câu xác minh bằng {{-XshowSettings:system}} và theo dõi metric throttling → 153 từ |
| devops-003 | `### Trả lời mẫu khi phỏng vấn` dài 140 từ (< 150); yêu cầu kỹ thuật sai ("ingress-nginx ngừng bảo trì tháng 3/2026", "không còn bản vá bảo mật") | Bổ sung câu kiểm tra label selector/EndpointSlice và readiness probe → 159 từ; thay yêu cầu sai thành Aussage chính xác: theo dõi CVE/bản vá thường xuyên, kế hoạch chuyển sang Gateway API khi cần |
| devops-004 | không lỗi | — |
| devops-005 | không lỗi | — |
| devops-006 | không lỗi | — |
| devops-007 | không lỗi | — |
| devops-008 | không lỗi | — |
| devops-009 | không lỗi | — |
| devops-010 | không lỗi | — |
Reviewed-by: kilo (T4247R)
