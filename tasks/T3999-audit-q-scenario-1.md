# T3999 — Rà soát chất lượng 10 câu hỏi trong q-scenario.js (chủ đề scenario)

Status: DONE
Agent: (free)
Owns: `js/data/q-scenario.js`
Audit-ids: scenario-051 scenario-052 scenario-053 scenario-054 scenario-055 scenario-056 scenario-057 scenario-058 scenario-059 scenario-060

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
`node --check js/data/q-scenario.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T3999-audit-q-scenario-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| scenario-051 | Trả lời mẫu khi phỏng vấn ~115 từ (thiếu 150–220) | Mở rộng thêm 50 từ: nhấn mạnh benchmark p99 hot key, Redis là lớp nhanh, DB là source of truth |
| scenario-052 | Trả lời mẫu khi phỏng vấn ~105 từ (thiếu 150–220) | Mở rộng thêm 60 từ: nhấn mạnh đừng tin giá/tồn kho từ giỏ hàng, checkout đọc lại từ service nghiệp vụ |
| scenario-053 | Trả lời mẫu khi phỏng vấn ~110 từ (thiếu 150–220) | Mở rộng thêm 65 từ: nhấn mạnh nguyên tắc DB là source of truth, invalidation qua outbox |
| scenario-054 | Trả lời mẫu khi phỏng vấn ~125 từ (thiếu 150–220) | Mở rộng thêm 40 từ: thêm tham chiếu Confluent Parallel Consumer làm sẵn serialize theo key |
| scenario-055 | Trả lời mẫu khi phỏng vấn ~115 từ (thiếu 150–220) | Mở rộng thêm 55 từ: nhấn mạnh S3 multipart part độc lập, retry từng part, finalize khi đủ checksum |
| scenario-056 | Trả lời mẫu khi phỏng vấn ~115 từ (thiếu 150–220) | Mở rộng thêm 45 từ: thêm fencing epoch ngăn region cũ tái hoạt động dùng quota cũ sau failover |
| scenario-057 | Trả lời mẫu khi phỏng vấn ~95 từ (thiếu 150–220) | Mở rộng thêm 60 từ: thêm bật log TRACE TransactionInterceptor, ArchUnit cấm @Transactional trên private |
| scenario-058 | Trả lời mẫu khi phỏng vấn ~105 từ (thiếu 150–220) | Mở rộng thêm 50 từ: thêm Spring Framework 6.1 ContextPropagatingTaskDecorator cho Micrometer tracing |
| scenario-059 | Trả lời mẫu khi phỏng vấn ~95 từ (thiếu 150–220) | Mở rộng thêm 60 từ: thêm chiến lược tắt OSIV dự án mới vs dự án cũ có test regression |
| scenario-060 | Trả lời mẫu khi phỏng vấn ~95 từ (thiếu 150–220) | Mở rộng thêm 65 từ: thêm quy ước team: service bean chỉ có field final trỏ dependency hoặc object bất biến |
Reviewed-by: kilo (T3999R)
