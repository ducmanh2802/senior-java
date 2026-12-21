# T4220 — Rà soát chất lượng 6 câu hỏi trong q-spring-data.js (chủ đề spring)

Status: DONE
Agent: (free)
Owns: `js/data/q-spring-data.js`
Audit-ids: spring-171 spring-172 spring-173 spring-174 spring-175 spring-176

## Bối cảnh
Nội dung do model free viết, chưa được kiểm chéo có hệ thống. Task này rà soát đúng 6 id ghi ở dòng `Audit-ids:` (mỗi id chỉ được rà một lần, không chọn id khác).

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
`node --check js/data/q-spring-data.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4220-audit-q-spring-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| spring-171 | không lỗi | xác nhận markup sạch, Trả lời mẫu 155 từ (đủ 150–220) |
| spring-172 | không lỗi | xác nhận markup sạch, Trả lời mẫu 158 từ (đủ 150–220) |
| spring-173 | không lỗi | xác nhận markup sạch, Trả lời mẫu 157 từ (đủ 150–220) |
| spring-174 | Trả lời mẫu chỉ 142 từ (dưới 150) | bổ sung đoạn kết về strict null-safety module mới và không coi {{@Nullable}} thay kiểm tra null ranh giới API → 173 từ |
| spring-175 | Trả lời mẫu chỉ 112 từ (dưới 150) | bổ sung bắt lỗi HTTP → domain exception, unit test mock interface, timeout ngắn/retry hữu hạn đối chém gió → 170 từ |
| spring-176 | Trả lời mẫu chỉ 124 từ (dưới 150) | bổ sung retry/circuit breaker caller quan trọng, xuất metric latency/error-rate, một mẫu client trên team → 160 từ |
Reviewed-by: kilo (T4220R)
