# T3779 — Rà soát chất lượng 10 câu hỏi trong q-spring-data.js (chủ đề spring)

Status: DONE
Agent: (free)
Owns: `js/data/q-spring-data.js`
Audit-ids: spring-122 spring-123 spring-124 spring-125 spring-126 spring-127 spring-128 spring-129 spring-130 spring-131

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
`node --check js/data/q-spring-data.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T3779-audit-q-spring-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes
| id | lỗi | đã sửa |
|---|---|---|
| spring-122 | Trả lời mẫu ngắn (103 từ); câu điều kiện cấp lớp xếp `{{@ConditionalOnMissingBean}}` sai chỗ; typo "tù chọn"; pitfall bean dùng chung sai nguyên nhân | Thêm đoạn chạy lại test khi nâng cấp starter — 184 từ; tách `{{@ConditionalOnMissingBean}}` về từng `{{@Bean}}` (điều kiện cấp lớp chỉ còn `{{@ConditionalOnClass}}`/`{{@ConditionalOnProperty}}`); sửa "tùy chọn"; viết lại pitfall theo nguyên nhân đúng. |
| spring-123 | Trả lời mẫu ngắn (120 từ); ví dụ Duration đảo ngược (`PT30S` bị nói là sai); snippet `@Validated` trên `@Configuration` không kích hoạt validation; bảng Duration/DataSize nằm sau Senior tip | Thêm đoạn review property/validation — 197 từ; sửa ví dụ thiếu đơn vị (`30` thay vì `30s`/`PT30S`); bỏ snippet sai, nêu nguyên tắc `@Validated(Group)` đặt ngay trên `{{@ConfigurationProperties}}`; chuyển bảng mapping lên trước "Ví dụ đời thực" để Senior tip kết thúc bài. |
| spring-124 | Trả lời mẫu ngắn (115 từ); bịa API: `createNotStarted(name, convention-lambda, registry)`, method `addLowCardinality`, tên metric `.latency/.duration/.error`, `spring-boot-starter-observation`, `TraceContext.current()`, property `management.prometheus...`; ghi Observation API là Boot 3.2+ | Thêm đoạn dashboard theo service + kỷ luật tag — 196 từ; dùng API thật `createNotStarted("order.place", registry).lowCardinalityKeyValue(...).highCardinalityKeyValue(...)`; timer mang tên observation; exemplar do tracing bridge tự gắn; Observation API mốc đúng Boot 3.0/Micrometer 1.10; bỏ property tự chế ở "Ví dụ đời thực". |
| spring-125 | Trả lời mẫu ngắn (135 từ) | Thêm đoạn debug pipeline không chạy bằng cách tìm điểm subscribe — 189 từ. Phần còn lại đã đúng nên giữ nguyên. |
| spring-126 | Trả lời mẫu ngắn (125 từ) | Thêm đoạn cảnh báo thread `boundedElastic` và tách service blocking để scale độc lập — 189 từ. Phần còn lại đã đúng nên giữ nguyên. |
| spring-127 | Trả lời mẫu ngắn (123 từ); khẳng định sai "`onBackpressureBuffer()` không tham số là buffer vô hạn" ở Senior tip, Ví dụ đời thực và trả lời mẫu; câu "Reactor không bị tràn bộ nhớ" quá tuyệt đối | Thêm đoạn đo heap và số phần tử bị drop — 176 từ; sửa cả ba chỗ thành "mức đệm mặc định nhỏ, tràn sẽ lỗi — trần quá lớn chỉ hoãn sự cố"; sửa câu backpressure theo nguyên tắc tín hiệu `request(n)`. |
| spring-128 | Trả lời mẫu ngắn (129 từ); dấu `+` lạc đầu dòng trước `{{Context}}`; thiếu điều kiện accessor khi đồng bộ MDC | Thêm đoạn bridge sang service blocking (truyền traceId qua header, timeout hai chiều) — 196 từ; xoá dấu `+`; bổ sung yêu cầu đăng ký ThreadLocal accessor bên cạnh `Hooks.enableAutomaticContextPropagation()`. |
| spring-129 | Hai mục trả lời mẫu trùng nhau (bản chính 68 từ + bản ngắn 60 giây) và hai Senior tip; mục Follow-up chép lại trong `a`; sai số học profile ("10 context thay vì 2"); khẳng định cache key khác theo loại annotation; định dạng log tự chế; `ConcurrentReferenceHashMap` tự chế; heading Ví dụ/Trả lời mẫu còn đánh số | Gộp thành một mục trả lời mẫu — 172 từ — gồm cả ý smoke test từ Senior tip thứ hai (gộp hai tip thành một); xoá mục Follow-up chép lại (đã có ở field `follow`) và bản trả lời ngắn; bỏ số ở hai heading; sửa câu profile theo đúng tổ hợp khoá; bỏ khẳng định cache key theo annotation; nói log DEBUG ở mức nguyên lý; thay tên cấu trúc cache tự chế bằng bộ nhớ đệm LRU. |
| spring-130 | Trả lời mẫu ngắn (100 từ); mâu thuẫn nội bộ về cơ chế (chỗ nói tự đăng ký property, chỗ nói tạo bean); bịa file-lock `.testcontainers/`; nói sai Ryuk dọn reusable container; tên factory tự chế + `spring.factories`; Follow-up chép lại trong `a`; chuỗi `"{{postgres:16}}"` trong code block; heading Ví dụ còn đánh số 9 (nhảy số với mục 11) | Thêm đoạn kiểm tra cấu hình fork và dọn container cũ khi đổi image — 211 từ; thống nhất toàn bài: `{{@ServiceConnection}}` tạo bean `{{ConnectionDetails}}` mà auto-config ưu tiên hơn property; bỏ file-lock tự chế, nêu cơ chế nhãn reuse; sửa mục Ryuk (reusable container không được Ryuk dọn); viết lại mục cơ chế ở mức nguyên lý với ví dụ chắc chắn `JdbcConnectionDetails`; bỏ Follow-up chép lại; sửa literal trong các code block thành `"postgres:16"`/`"spring.datasource.url"`; bỏ số ở heading Ví dụ đời thực. |
| spring-131 | Trả lời mẫu ngắn (114 từ); nhiều dòng code kết thúc bằng `.` thay vì `;`; chuỗi `"{{postgres:16}}"` trong code; mục cơ chế `jwt()` nêu chi tiết tự chế (`MutableJwt`, set `SecurityContextHolder` theo thread); thiếu điều kiện `@EnableMethodSecurity`; Follow-up chép lại trong `a`; heading Ví dụ còn đánh số 9 | Thêm đoạn chuyển tầng MockMvc→TestRestTemplate (giữ assertion, không dùng chung helper token giả) và test anonymous cho endpoint công khai — 205 từ; sửa mọi dấu `.` cuối lệnh thành `;` ở các code block; sửa literal container; viết lại cơ chế `jwt()` ở mức nguyên lý (token giả vào security context của request, không qua `JwtDecoder`, không kiểm chữ ký/thời hạn); bổ sung lưu ý bật `@EnableMethodSecurity`; bỏ Follow-up chép lại và số ở heading Ví dụ. |

- Số từ mục "Trả lời mẫu khi phỏng vấn" đếm thật sau khi sửa: 122: 184, 123: 197, 124: 196, 125: 189, 126: 189, 127: 176, 128: 196, 129: 172, 130: 211, 131: 205 — tất cả trong 150–220 từ, mỗi câu đúng một mục, không còn mục trùng lặp.
- `node --check` OK; `node scripts/build-light-index.js` đã chạy; `node scripts/validate.js` → `OK — không có lỗi.` (cảnh báo còn lại thuộc câu/file khác, có từ trước). Không thêm/xoá object; các hunk trong diff đều nằm trong 10 object được giao.
Reviewed-by: kilo (T3779R)
