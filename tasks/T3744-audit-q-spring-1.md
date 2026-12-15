# T3744 — Rà soát chất lượng 10 câu hỏi trong q-spring-data.js (chủ đề spring)

Status: DONE
Agent: (free)
Owns: `js/data/q-spring-data.js`
Audit-ids: spring-102 spring-103 spring-104 spring-105 spring-106 spring-107 spring-108 spring-109 spring-110 spring-111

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
`node --check js/data/q-spring-data.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T3744-audit-q-spring-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| spring-102 | không lỗi | Không sửa; đã kiểm tra cơ chế AutowiredAnnotationBeanPostProcessor/postProcessProperties/resolveDependency đúng, markup sạch, phần Trả lời mẫu 209 từ |
| spring-103 | không lỗi | Không sửa; đã kiểm tra commonPool, executor của @Async, orTimeout không hủy HTTP đang chạy, cancel(true) của CompletableFuture đúng cơ chế, phần Trả lời mẫu 152 từ |
| spring-104 | Gán cứng NoUniqueBeanDefinitionException cho trường hợp @Transactional không qualifier và trình bày chưa đủ bước chọn transaction manager; bullet spring.jpa.* nói EMF khai báo tay phải set cả open-in-view như thuộc tính của EMF | Viết lại bước 3-4 và đoạn giải thích thời điểm gọi method ở mức nguyên lý (không gán cứng tên exception, khuyên chỉ định tường minh ledgerTx cho DB thứ hai), sửa Ví dụ đời thực và Trả lời mẫu cho khớp (210 từ), sửa bullet spring.jpa.* (dialect có thể để Hibernate tự nhận diện, OSIV không tự áp như mong đợi cho EMF khai báo tay) |
| spring-105 | không lỗi | Không sửa; đã kiểm tra AutoConfiguration.imports, ConditionalOnMissingBean/ConditionalOnProperty, configuration metadata và deprecation đúng, phần Trả lời mẫu 199 từ |
| spring-106 | Khẳng định tuyệt đối lỗi validate trong compact constructor của record "không đi qua failure analyzer" của Boot | Sửa thành lỗi không thành lỗi validate có cấu trúc như @AssertTrue (thiếu property path và không gom chung các lỗi validate khác); giữ nguyên Trả lời mẫu 154 từ |
| spring-107 | không lỗi | Không sửa; đã kiểm tra PrometheusNamingConvention, hậu tố _total/_seconds do convention quản lý, MeterFilter/maximumAllowableTags đúng, phần Trả lời mẫu 155 từ |
| spring-108 | Sai tên đầy đủ của class Jedis (ghi com.redis.clients.jedis.Jedis) trong Ví dụ đời thực; follow có typo "được/tạo" | Sửa thành redis.clients.jedis.Jedis và sửa follow thành "được tạo hay không được tạo" |
| spring-109 | Mẫu record gắn @NotNull/@Min nhưng thiếu @Validated nên validation không tự chạy lúc bind; bullet thứ tự ưu tiên property theo profile chưa nói rõ phạm vi cùng location | Thêm @Validated vào mẫu record và bổ sung chú thích file profile thắng file không profile trong cùng một thư mục/location cấu hình; giữ nguyên Trả lời mẫu 164 từ |
| spring-110 | Nhắc Brave như tracing context hiện hành, đã lỗi thời với Spring Boot 3/4 (nên dùng Micrometer Tracing với OpenTelemetry) | Thay "(Brave/OpenTelemetry)" bằng "(Micrometer Tracing/OpenTelemetry)"; giữ nguyên Trả lời mẫu 181 từ |
| spring-111 | Tham chiếu "Dòng 12, 13" không khớp với code mẫu và có rác "@author Anh" trong comment review mẫu | Thay bằng tham chiếu theo tên lời gọi trong placeOrder và bỏ cụm "@author Anh, dòng 12–13"; giữ nguyên Trả lời mẫu 192 từ |
Reviewed-by: kilo (T3744R)
