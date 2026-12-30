# T4741 — Rà soát chất lượng 10 câu hỏi trong q-spring-data.js (chủ đề spring)

Status: DONE
Agent: (free)
Reviewed-by: claude (integrator review)
Owns: `js/data/q-spring-data.js`
Audit-ids: spring-188 spring-189 spring-190 spring-191 spring-192 spring-193 spring-194 spring-195 spring-196 spring-197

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
`node --check js/data/q-spring-data.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4741-audit-q-spring-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| spring-188 | "Trả lời mẫu khi phỏng vấn" chỉ ~141 từ, dưới 150 | Bổ sung guarded @ConditionalOnClass/@ConditionalOnProperty và @ConditionalOnMissingBean cho service override; đủ 178 từ |
| spring-189 | "Trả lời mẫu khi phỏng vấn" chỉ ~118 từ, dưới 150 | Bổ sung documentation YAML, schema config thay đổi đi kèm test ApplicationContextRunner, so sánh @Value; đủ 165 từ |
| spring-190 | không lỗi | không sửa |
| spring-191 | "Trả lời mẫu khi phỏng vấn" ngắn (~45 từ) | Bổ sung guarded auto-config theo tính năng và mục đích đoạn trích; đủ 170 từ |
| spring-192 | "Trả lời mẫu khi phỏng vấn" ngắn (~35 từ) | Viết lại đáp án phỏng vấn đủ 154 từ, giữ nguyên ý |
| spring-193 | "Trả lời mẫu khi phỏng vấn" ngắn (~30 từ) | Viết lại đủ 154 từ: naming convention, cardinality, MeterFilter, exemplar, test CI |
| spring-194 | "Trả lời mẫu khi phỏng vấn" ngắn (~30 từ) | Viết lại đủ 163 từ: bean hứa hẹn, guarded auto-config, test slice @ImportAutoConfiguration, regression CI |
| spring-195 | "Trả lời mẫu khi phỏng vấn" ngắn (~25 từ) | Viết lại đủ 180 từ: documentation YAML, so sánh @Value, fail startup thay vì fallback âm thầm |
| spring-196 | "Trả lời mẫu khi phỏng vấn" ngắn (~30 từ) | Viết lại đủ 154 từ: tag cardinality, MeterFilter.ignoreTags, test CI, ví dụ thực tế |
| spring-197 | không lỗi | không sửa |

### Review (Claude, 30/12/2026)
Writer bổ sung đúng độ dài phần Trả lời mẫu, nhưng phần viết thêm có lỗi kỹ thuật; đã sửa trước khi commit:

| id | lỗi reviewer phát hiện | đã sửa |
|---|---|---|
| spring-188 | "bean hứa hẹn" là dịch sai | đổi thành "bean mặc định của starter" |
| spring-193 | khuyên gắn _total/_seconds vào tên meter Micrometer (registry Prometheus tự thêm); registry.find(..).getId() không tồn tại | tên metric không hậu tố + giải thích registry tự đổi; find(tên).meters() rồi getId().getTags() |
| spring-194 | @ConfigurationProperties(prefix='acme') sai cú pháp; câu test bị đảo nghĩa; "Catch regression" lẫn tiếng Anh | "với prefix acme"; auto-config tạo bean khi service chưa có, lùi lại khi service tự định nghĩa; viết lại câu |
| spring-195 | ví dụ relaxed binding sai (acme.http.timeout là thuộc tính lồng, env của http-timeout là ACME_HTTPTIMEOUT) | acme.http-timeout, acme.httpTimeout, acme.http_timeout, ACME_HTTPTIMEOUT → field httpTimeout |
| spring-196 | trùng lỗi spring-193 (cùng đoạn văn) | sửa giống spring-193 |
| spring-189, 191, 192 | không lỗi | giữ nguyên bản writer |
