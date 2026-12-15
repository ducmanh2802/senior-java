# T3767 — Rà soát chất lượng 10 câu hỏi trong q-spring-data.js (chủ đề spring)

Status: DONE
Agent: (free)
Owns: `js/data/q-spring-data.js`
Audit-ids: spring-112 spring-113 spring-114 spring-115 spring-116 spring-117 spring-118 spring-119 spring-120 spring-121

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
`node --check js/data/q-spring-data.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T3767-audit-q-spring-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| spring-112 | Trả lời mẫu chỉ 128 từ (thiếu chuẩn 150–220) | Bổ sung phân biệt outbox với listener chạy sau commit và khóa dòng/giới hạn retry của worker (191 từ) |
| spring-113 | @DefaultValue(30) sai kiểu vì value là chuỗi; khẳng định thiếu property không có default luôn fail-fast là sai (nhận null/0/false); cụm "p99 lỗi 503"; trả lời mẫu 146 từ | Sửa thành @DefaultValue("30"), mô tả đúng null/0/false và cần @NotNull/@Min để chặn, bỏ "p99", bổ sung test nạp đúng file profile đích (208 từ) |
| spring-114 | Trả lời mẫu 141 từ; comment trong code bị mất dấu thành chữ không dấu khó đọc | Bổ sung gauge giữ tham chiếu yếu tới object được đo và test đếm meter trước/sau tải mẫu (193 từ); viết lại comment có dấu |
| spring-115 | Trả lời mẫu 134 từ; nói mỗi phần là @Configuration lồng nhau trong khi code là các auto-configuration riêng | Sửa thành auto-configuration riêng liệt kê trong file imports, bổ sung dùng đúng runner theo từng loại context servlet/reactive/non-web (174 từ) |
| spring-116 | Bịa task Gradle generateAutoConfigurationImports của plugin Spring Boot; test dùng ApplicationContextRunner kèm property web-application-type thay vì WebApplicationContextRunner; trả lời mẫu 129 từ | Bỏ task bịa, ghi tay file imports kèm test đối chiếu danh sách class, sửa runner, bổ sung depend starter-core và optional có chọn lọc (200 từ) |
| spring-117 | Nói binder tự chọn subtype sealed và đọc @JsonTypeInfo (Boot không hỗ trợ polymorphic binding); Map key low-priority thành lowPriority là sai; List-Map dùng Long lệch với Duration; mô tả @Size với null/list rỗng sai | Sửa hướng bind record tổng hợp rồi chuyển sang subtype sealed, key Map giữ nguyên và ký tự đặc biệt dùng dạng [key], đổi Long thành Duration, sửa pitfall @NotNull + @Size (199 từ) |
| spring-118 | Chữ ký maximumAllowableTags(key, limit...) bịa; commonTags dùng literal ${...} không được resolve; assert trong test CI vô nghĩa; trả lời mẫu 145 từ | Dùng đúng maximumAllowableTags(prefix, tagKey, max, deny()) riêng từng tag, inject service/env bằng @Value, sửa assert bằng find/tag, bổ sung phân biệt labeldrop và điều kiện exemplar theo sampling (190 từ) |
| spring-119 | Cơ chế sai: bean @Configuration của user được xử lý trước auto-configuration nên không bị "quét sau"; thứ tự mặc định không phải theo alphabet; trả lời mẫu 141 từ | Nêu đúng rủi ro ở auto-configuration khác xử lý sau hoặc bean góp muộn, thứ tự theo order rồi thứ tự file imports, sửa ví dụ đời thực tương ứng, bổ sung test khi classpath thiếu thư viện (189 từ) |
| spring-120 | @Min(1) trên Duration không hợp lệ (chỉ áp cho kiểu số, sẽ UnexpectedTypeException); trả lời mẫu 131 từ | Thay bằng @NotNull + @AssertTrue timeout dương trong code, ví dụ đời thực và trả lời mẫu; bổ sung thứ tự ưu tiên nguồn cấu hình và chủ ý không đặt default (202 từ) |
| spring-121 | Typo "nhảy vọta" (2 chỗ); chữ ký maximumAllowableTags bịa; code @Configuration không khớp yêu cầu @AutoConfiguration kèm @AutoConfigureBefore | Sửa thành "nhảy vọt", dùng đúng chữ ký maximumAllowableTags từng tag, đổi code sang @AutoConfiguration + @AutoConfigureBefore(MetricsAutoConfiguration.class), bổ sung đối chiếu số series (183 từ) |

Đã chạy: node --check, qtool check đủ 10 id trong Audit-ids, node scripts/build-light-index.js, node scripts/validate.js, node scripts/check-owned.js tasks/T3767-audit-q-spring-1.md.
Reviewed-by: kilo (T3767R)
