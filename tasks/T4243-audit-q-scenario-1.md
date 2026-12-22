# T4243 — Rà soát chất lượng 10 câu hỏi trong q-scenario.js (chủ đề scenario)

Status: DONE
Agent: (free)
Owns: `js/data/q-scenario.js`
Audit-ids: scenario-161 scenario-162 scenario-163 scenario-164 scenario-165 scenario-166 scenario-167 scenario-168 scenario-169 scenario-170

## Bối cảnh
Nội dung do model free viết, chưa được kiểm chéo có hệ thống. Task này rà soát đúng 10 id ghi ở dòng `Audit-ids:` (mỗi id chỉ được rà một lần, không chọn id khác).

## Việc cần làm
1. Đọc từng câu trong danh sách: `node scripts/qtool.js show js/data/q-scenario.js <id>...`. KHÔNG đọc cả file.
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
`node --check js/data/q-scenario.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4243-audit-q-scenario-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| scenario-161 | không lỗi | không cần sửa |
| scenario-162 | Trả lời mẫu khi phỏng vấn ~120 từ (dưới 150) | Mở rộng thành ~180 từ, thêm chi tiết mitigate, root cause, fix gốc, prevent |
| scenario-163 | Trả lời mẫu khi phỏng vấn ~130 từ (dưới 150) | Mở rộng thành ~165 từ, làm rõ 3 lớp giải pháp, thêm test rolling restart |
| scenario-164 | Trả lời mẫu khi phỏng vấn ~145 từ (gần ngưỡng) | Mở rộng thành ~165 từ, thêm vòng đời task, claim SKIP LOCKED, giám sát |
| scenario-165 | Trả lời mẫu khi phỏng vấn ~90 từ (rất thấp) | Viết lại thành ~165 từ, 3 lớp: idempotency key + transaction, outbox, reconciliation job |
| scenario-166 | Trả lời mẫu khi phỏng vấn ~100 từ (dưới 150) | Mở rộng thành ~155 từ, thêm dedup key, token bucket bypass P1, aggregation template, số liệu thực tế |
| scenario-167 | Trả lời mẫu khi phỏng vấn ~130 từ (dưới 150) | Mở rộng thành ~160 từ, liệt kê bảng, recursive CTE, index, partition, pitfall so_luong_dung |
| scenario-168 | Trả lời mẫu khi phỏng vấn ~130 từ (dưới 150) | Mở rộng thành ~165 từ, phân biệt planned/unplanned stop, micro-stop, Performance >100%, số liệu M-03 |
| scenario-169 | Trả lời mẫu khi phỏng vấn ~130 từ (dưới 150) | Mở rộng thành ~160 từ, state machine chi tiết, copy routing_step, rework step mới, routing động |
| scenario-170 | Trả lời mẫu khi phỏng vấn ~130 từ (dưới 150) | Mở rộng thành ~170 từ, Western Electric rules đầy đủ, spec vs control limit, Cp/Cpk, pipeline, pitfall |
Reviewed-by: kilo (T4243R)
