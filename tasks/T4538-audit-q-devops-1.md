# T4538 — Rà soát chất lượng 10 câu hỏi trong q-devops.js (chủ đề devops)

Status: DONE
Agent: (free)
Owns: `js/data/q-devops.js`
Audit-ids: devops-242 devops-243 devops-244 devops-245 devops-246 devops-247 devops-248 devops-249 devops-250 devops-251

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
`node --check js/data/q-devops.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4538-audit-q-devops-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| devops-242 | không lỗi | - |
| devops-243 | không lỗi | - |
| devops-244 | không lỗi | - |
| devops-245 | không lỗi | - |
| devops-246 | cờ EXIT_ON_ZERO_DURATION bịa trong phần hướng dẫn Istio | xoá cờ fabricate, giữ nguyên lý native sidecar tự thoát sau container chính |
| devops-247 | không lỗi | - |
| devops-248 | không lỗi (dấu `---` là phân cách tài liệu YAML trong `~~~yaml`, không phải bullet hỏng) | - |
| devops-249 | thiếu mục `### Ví dụ đời thực`; `### Trả lời mẫu khi phỏng vấn` 135 từ (<150) | thêm mục ví dụ đời thực; bổ sung kiểm tra Version Skew Policy + thử drain, lên 171 từ |
| devops-250 | `### Trả lời mẫu khi phỏng vấn` 136 từ (<150) | bổ sung sao lưu etcd trước nâng cấp, chạy `kubeadm upgrade plan`, thử drain trước flota, lên 168 từ |
| devops-251 | thiếu mục `### Ví dụ đời thực`; `### Trả lời mẫu khi phỏng vấn` 137 từ (<150) | thêm mục ví dụ khôi phục etcd mất quorum; bổ sung lịch backup hàng 6 giờ + thử restore hàng tháng, lên 171 từ |
Reviewed-by: kilo (T4538R)
