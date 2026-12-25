# T4641 — Rà soát chất lượng 3 câu hỏi trong q-spring-data.js (chủ đề spring)

Status: DONE
Agent: claude
Reviewed-by: claude (adversarial review)
Owns: `js/data/q-spring-data.js`
Audit-ids: spring-185 spring-186 spring-187

## Bối cảnh
Nội dung do model free viết, chưa được kiểm chéo có hệ thống. Task này rà soát đúng 3 id ghi ở dòng `Audit-ids:` (mỗi id chỉ được rà một lần, không chọn id khác).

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
`node --check js/data/q-spring-data.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4641-audit-q-spring-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

Rà soát 3 id trong js/data/q-spring-data.js, gồm writer và một vòng review đối kháng. Số object trước và sau đều là 381. Chỉ sửa trong 3 id này.

| id | lỗi | đã sửa |
|---|---|---|
| spring-185 | không lỗi | giữ nguyên |
| spring-186 | Pitfall bảo chạy spring-boot-properties-migrator để thấy key cũ nhưng thiếu điều kiện: migrator chỉ nhận ra key có khai deprecation trong metadata. | Thêm vế "migrator chỉ nhận ra key có khai {{deprecation}} trong metadata" (writer) |
| spring-187 | (1) "histogram mặc định" ở bước 4 và ở Trả lời mẫu dễ đọc thành Boot/Micrometer bật histogram sẵn, trong khi histogram của Timer tắt theo mặc định. (2) Dòng "Histogram chọn lọc" trong bảng Guardrail chỉ bảo client đặt slo. Mốc SLO được cộng vào bucket của histogram chứ không thay thế, nên nếu percentiles-histogram đang bật (ví dụ theo prefix http, đúng tình huống đang có _bucket) thì client vẫn còn 73 bucket chứ không phải 5. | (1) Bước 4: "histogram của Timer tắt theo mặc định; bật bằng {{percentiles-histogram}} thì có 68 bucket". Trả lời mẫu: "histogram, khi đã bật percentiles-histogram, thêm khoảng 70 series" (writer). (2) Thêm "đặt {{management.metrics.distribution.percentiles-histogram.http.client.requests=false}}, vì mốc SLO chỉ cộng thêm bucket chứ không thay histogram" (reviewer) |

Kiểm chứng: chạy thật bằng JDK 17 với jar trong ~/.m2: Spring Boot 4.1.2, Spring Framework 7.0.10, Micrometer 1.17.2. Mã đặt trong scratchpad/claude-tasks/T4641.

spring-185:
- Có {{@ComponentScan("com.acme")}} khai báo tay thì bean auto-config mang tên ngắn acmeAuditAutoConfiguration. JdbcAudit bị bỏ với thông báo "did not find any beans of type javax.sql.DataSource".
- Có thêm exclude thì class nằm trong mục Exclusions nhưng auditMarker vẫn còn.
- Chỉ cần đặt @SpringBootApplication ở com.acme là bean trong class lồng nhau mất.
- afterName trỏ tên Boot 3 bị bỏ qua: xếp thứ tự giống hệt trường hợp không có after, và không có log. afterName trỏ tên mới org.springframework.boot.jdbc.autoconfigure thì chạy đúng.
- Không jar nào của Boot 4.1.2 có file AutoConfiguration.replacements.

spring-186:
- Key gõ sai ở command line báo "The elements [acme.audit.flush-intreval] were left unbound.". Key gõ sai qua biến môi trường hoặc system property bị bỏ qua.
- Exception từ compact constructor chỉ in "Failed to bind properties under 'acme.audit' to ..." kèm Reason.
- Không có validation API thì app chạy với table=null. Có API mà thiếu implementation thì báo "The Bean Validation API is on the classpath but no implementation could be found".
- ACME_AUDIT_PORT=tcp://10.0.0.11:9000 làm app dừng với Origin: System Environment Property "ACME_AUDIT_PORT".

spring-187:
- Tag gồm client.name, error, exception, method, outcome, status, uri. Dùng template ra 1 giá trị uri, nối chuỗi ra 5 giá trị, URI.create ra none.
- Guard ở 3 giá trị chặn meter của /orders/{id}.
- Convention gom client.name về partner.vn và đưa partner.host vào high-cardinality.
- Histogram có 68 bucket từ 1 ms đến 30 s, tắt theo mặc định. 5 SLO cho 5 bucket.
- max-uri-tags mặc định 100. Log WARN theo mẫu "Reached the maximum number of '%s' tags for '%s'." rồi nối "Are you using 'uriVariables'?".
- starter-webmvc 4.1.2 không kéo spring-boot-restclient.
- RestClientObservationAutoConfiguration và RestTemplateObservationAutoConfiguration đều nhận ObjectProvider<ClientRequestObservationConvention>.

Trả lời mẫu dài 157, 164 và 170 từ. Cả 3 id đều có Tóm tắt, Ví dụ đời thực, Senior tip và 3 follow. Không có heading trùng, chữ CJK, backtick hay ${. Bảng đã sửa render đúng qua App.md.

