# T4013 — Rà soát chất lượng 4 câu hỏi trong q-microservices.js (chủ đề microservices)

Status: DONE
Agent: (free)
Owns: `js/data/q-microservices.js`
Audit-ids: microservices-169 microservices-170 microservices-171 microservices-172

## Bối cảnh
Nội dung do model free viết, chưa được kiểm chéo có hệ thống. Task này rà soát đúng 4 id ghi ở dòng `Audit-ids:` (mỗi id chỉ được rà một lần, không chọn id khác).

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
`node --check js/data/q-microservices.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4013-audit-q-microservices-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| microservices-169 | Duplicate "Tóm tắt:" section (2 occurrences); "Trả lời mẫu khi phỏng vấn" ~130 từ (thiếu 150-220) | Gộp 2 "Tóm tắt" thành 1; mở rộng "Trả lời mẫu" thành ~180 từ |
| microservices-170 | "Trả lời mẫu khi phỏng vấn" ~100 từ (thiếu 150-220) | Mở rộng "Trả lời mẫu" thành ~160 từ, thêm kinh nghiệm vận hành Kafka |
| microservices-171 | "Trả lời mẫu khi phỏng vấn" ~105 từ (thiếu 150-220) | Mở rộng "Trả lời mẫu" thành ~170 từ, thêm Two Generals problem, duplicate suppressed metric |
| microservices-172 | "Trả lời mẫu khi phỏng vấn" ~130 từ (thiếu 150-220) | Mở rộng "Trả lời mẫu" thành ~190 từ, thêm deadlock, monitoring topic retry chi tiết |
Reviewed-by: kilo (T4013R)
