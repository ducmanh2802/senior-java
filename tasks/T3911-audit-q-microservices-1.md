# T3911 — Rà soát chất lượng 10 câu hỏi trong q-microservices.js (chủ đề microservices)

Status: DONE
Agent: (free)
Owns: `js/data/q-microservices.js`
Audit-ids: microservices-131 microservices-132 microservices-133 microservices-134 microservices-135 microservices-136 microservices-137 microservices-138 microservices-139 microservices-140

## Bối cảnh
Nội dung do model free viết, chưa được kiểm chéo có hệ thống. Task này rà soát đúng 10 id ghi ở dòng `Audit-ids:` (mỗi id chỉ được rà một lần, không chọn id khác).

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
`node --check js/data/q-microservices.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T3911-audit-q-microservices-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| microservices-131 | `### Trả lời mẫu khi phỏng vấn` 119 từ (dưới 150) | Đã bổ sung nội dung về non-agent, xác thực trace, baggage → 203 từ |
| microservices-132 | `### Trả lời mẫu khi phỏng vấn` 139 từ (dưới 150) | Đã bổ sung nội dung về monitoring circuit breaker, cờ stale → 193 từ |
| microservices-133 | `### Trả lời mẫu khi phỏng vấn` 124 từ (dưới 150) | Đã bổ sung nội dung về tiêu chí quyết định Istio vs alternatives → 186 từ |
| microservices-134 | `### Trả lời mẫu khi phỏng vấn` 135 từ (dưới 150) | Đã bổ sung nội dung về trade-off head-based vs tail-based sampling → 202 từ |
| microservices-135 | Không lỗi (đáp án về gRPC, 176 từ, đủ tất cả mục) | Không lỗi |
| microservices-136 | Không lỗi (163 từ, đủ tất cả mục) | Không lỗi |
| microservices-137 | Không lỗi (158 từ, đủ tất cả mục) | Không lỗi |
| microservices-138 | Không lỗi (169 từ, đủ tất cả mục) | Không lỗi |
| microservices-139 | `### Trả lời mẫu khi phỏng vấn` 140 từ (dưới 150) | Đã bổ sung nội dung về cert rotation, CA down → 210 từ |
| microservices-140 | Không lỗi (161 từ, đủ tất cả mục) | Không lỗi |
Reviewed-by: kilo (T3911R)
