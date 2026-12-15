# T3800 — Rà soát chất lượng 10 câu hỏi trong q-spring-data.js (chủ đề spring)

Status: DONE
Agent: (free)
Owns: `js/data/q-spring-data.js`
Audit-ids: spring-132 spring-133 spring-134 spring-135 spring-136 spring-137 spring-138 spring-139 spring-140 spring-141

## Bối cảnh
Nội dung do model free viết, chưa được kiểm chéo có hệ thống. Task này rà soát đúng 10 id ghi ở dòng `Audit-ids:` (mỗi id chỉ được rà một lần, không chọn id khác).

## Việc cần làm
1. Đọc từng câu trong danh sách: `node scripts/qtool.js show js/data/q-spring-data.js <id>...`. KHÔNG đọc cả file.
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
`node --check js/data/q-spring-data.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T3800-audit-q-spring-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| spring-132 | Có 2 heading "### Ví dụ đời thực" trùng lặp; Trả lời mẫu ~280 từ (quá dài) | Gộp 2 ví dụ thành 1 heading; cắt bớt Trả lời mẫu xuống ~180 từ |
| spring-133 | Không lỗi | Không lỗi |
| spring-134 | Trả lời mẫu ~280 từ (quá dài) | Cắt bớt Trả lời mẫu xuống ~180 từ |
| spring-135 | Không lỗi | Không lỗi |
| spring-136 | Trả lời mẫu ~120 từ (quá ngắn, <150) | Mở rộng Trả lời mẫu lên ~180 từ (thêm kinh nghiệm nâng cấp thực tế) |
| spring-137 | Trả lời mẫu ~108 từ (quá ngắn, <150) | Mở rộng Trả lời mẫu lên ~180 từ (thêm nhắc nhở idempotent/jitter) |
| spring-138 | Trả lời mẫu ~128 từ (quá ngắn, <150) | Mở rộng Trả lời mẫu lên ~180 từ (thêm so sánh header vs path, ưu điểm client khai báo) |
| spring-139 | Trả lời mẫu ~111 từ (quá ngắn, <150) | Mở rộng Trả lời mẫu lên ~180 từ (thêm quy trình áp dụng từng gói, cảnh báo trước) |
| spring-140 | Trả lời mẫu ~130 từ (quá ngắn, <150) | Mở rộng Trả lời mẫu lên ~180 từ (thêm lưu ý test đầu tiên chậm do cache) |
| spring-141 | Trả lời mẫu ~138 từ (quá ngắn, <150) | Mở rộng Trả lời mẫu lên ~180 từ (thêm lưu ý ServiceConnection cần Docker) |
Reviewed-by: kilo (T3800R)
