# T4579 — Rà soát chất lượng 10 câu hỏi trong q-soft.js (chủ đề testing)

Status: DONE
Agent: claude
Reviewed-by: claude (adversarial review)
Owns: `js/data/q-soft.js`
Audit-ids: testing-027 testing-028 testing-029 testing-030 testing-031 testing-032 testing-033 testing-034 testing-035 testing-036

## Bối cảnh
Nội dung do model free viết, chưa được kiểm chéo có hệ thống. Task này rà soát đúng 10 id ghi ở dòng `Audit-ids:` (mỗi id chỉ được rà một lần, không chọn id khác).

## Việc cần làm
1. Đọc từng câu trong danh sách: `node scripts/qtool.js show js/data/q-soft.js <id>...`. KHÔNG đọc cả file.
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
`node --check js/data/q-soft.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4579-audit-q-testing-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

## Notes (Claude, 2026-12-25)

Rà soát 10 id testing-027..036 trong js/data/q-soft.js. Writer sửa bằng qtool apply (33 lệnh @@ fix). Reviewer đối kháng sửa thêm 4 chỗ (qtool apply). Số object là 251 cả trước và sau. Chỉ field `a` của 9 id thay đổi; testing-035 giữ nguyên.

Kiểm chứng của reviewer:
- Chạy lại PIT 1.31.1 độc lập (jar khớp SHA1 trên Maven Central) cho testing-029: 8 mutant, 5 killed (63%), line coverage 5/5. Bộ test mạnh giết đủ 8/8. Cho testing-035: test không assert thì 4/4 mutant sống, test tốt thì 4/4 bị giết.
- Chạy context @SpringBootTest thật trên Spring Boot 4.1.2 cho testing-027:
  - Có alias taskExecutor thì @Async chạy trên thread main. Thiếu alias thì chạy trên SimpleAsyncTaskExecutor-1 và Spring log INFO "More than one TaskExecutor bean found".
  - Class @TestConfiguration lồng bên trong được tự nạp kể cả khi không có @Import.
  - Class config @EnableScheduling tách riêng vẫn bị component scan nạp vào test.
  - @ConditionalOnProperty và @Profile("!test") đều tắt được scheduler.
- Đối chiếu docs Gatling: assertions bị deprecate từ 3.17, thay bằng SLO qua `.slos(...)`; setUp không có maxUsers.
- Jar spring-boot-test 4.1.2 không còn MockBean.
- Đã chạy Clock.fixed: giờ VN là 2026-02-01, isExpired = true.
- Đã chạy với -Duser.language=tr: "TITLE".toLowerCase() cho ra chữ ı không chấm.

Độ dài Trả lời mẫu (số từ): 027=165, 028=193, 029=217, 030=213, 031=209, 032=213, 033=153, 034=151, 035=170, 036=161.

| id | lỗi | đã sửa |
|---|---|---|
| testing-027 | Kỹ thuật 2: bean SyncTaskExecutor chỉ có tên applicationTaskExecutor. Khi có thêm taskScheduler của @EnableScheduling, @Async không tìm được TaskExecutor duy nhất nên lặng lẽ chạy trên SimpleAsyncTaskExecutor. Cron "-" ghi Spring 5.3.5+, đúng ra là 5.1. Thông báo lỗi "no lock provider" là bịa. "Injected clock" không rút ngắn được backoff của @Retryable. Có từ dịch sai ("bị nắm bởi", "Lần đầu", "test repository"). Reviewer tìm thêm 2 lỗi: (1) bảng @Scheduled, cách 2 "tách class config, test không @Import" sai với @SpringBootTest, vì component scan vẫn nạp class đó; (2) Kỹ thuật 4 ghi "bỏ @Import" là đủ, sai vì @TestConfiguration lồng bên trong được tự nạp | Thêm alias taskExecutor kèm comment (đã chạy trên Boot 3.5.16 và 4.1.2). Đổi thành 5.1+. Đổi thành "không tìm thấy bean LockProvider". Đổi thành "đọc delay/max delay từ property". Sửa từ ngữ. Cách 2 đổi sang @ConditionalOnProperty hoặc @Profile("!test"), kèm cảnh báo chỉ tách class là chưa đủ. Kỹ thuật 4 ghi rõ phải viết ở class test riêng, không có AsyncTestConfig |
| testing-028 | "đội lộn test" vô nghĩa. Ví dụ đời thực tự mâu thuẫn: nếu cả CI dùng locale tr thì test đỏ mọi lần, không phải 2/50 lần. Mô tả sai chữ: là I hoa thành ı, không phải "chữ i". Lỗi gõ "pipeline trong lại". Reviewer tìm thêm: code bash ghi "in ra số lần đỏ" nhưng không đếm, và lặp 10 lần trong khi bước 1 yêu cầu 20–50 lần | Đổi thành "đội lốt test". Sửa lại thành chỉ một runner dùng locale tr, ghi rõ I hoa thành ı (đã chạy -Duser.language=tr). Đổi thành "đáng tin cậy trở lại". Vòng lặp đổi thành 30 lần, bỏ output mvn, đếm bằng grep -c red |
| testing-029 | Công thức score sai: PIT tính cả mutant no coverage vào mẫu số, chỉ test strength mới loại chúng ra. Ví dụ sai: một test GOLD không thể cho line coverage 100%. Mutant bịa ra (0.10→0.11, đảo nhánh enum). Ví dụ equivalent "tách if lồng nhau" không phải là mutant. Câu "điểm không đổi" sai. Cobertura đã lỗi thời. Trả lời mẫu dài 223 từ và lặp lại các lỗi trên | Viết lại ví dụ: hàm long với 3 test. Bảng mutant lấy từ kết quả chạy thật PIT 1.31.1: 8 mutant, 5 killed (63%), line coverage 100%. Thêm 2 test biên và siết assert thì giết đủ 8/8. Sửa đoạn score, thêm test strength. Ví dụ equivalent mới: a >= b ? a : b. Đổi sang JaCoCo. Cập nhật Ví dụ đời thực và Trả lời mẫu (217 từ). Reviewer chạy lại PIT độc lập, kết quả khớp từng dòng |
| testing-030 | Trả lời mẫu chỉ có 136 từ, viết kiểu liệt kê "Bước 1/2/3". Reviewer tìm thêm: bản viết lại có cụm tối nghĩa "module tính phí năm tuổi gần nhất" | Viết lại thành lời nói tự nhiên, giữ nguyên nội dung và số liệu. Cụm tối nghĩa đổi thành "Ở dự án gần nhất, với module tính phí đã chạy năm năm" (213 từ) |
| testing-031 | Gatling .maxUsers(200) không có trong API setUp. Câu "trung bình percentile luôn thấp hơn thực tế" sai: có thể lệch cả hai chiều. Assertion của Gatling đã bị deprecate từ 3.17. k6 ramping-arrival-rate lại tính bằng VU, và benchmark "500 VU constant" mâu thuẫn với khuyến nghị dùng mô hình mở. "Soak dài ngày" mâu thuẫn với bảng 2–8 giờ. Trả lời mẫu chỉ có 126 từ | Bỏ .maxUsers. Sửa câu percentile. Thêm ghi chú thay assertion bằng SLO qua .slos(...). Đổi sang request/giây và constant-arrival-rate. Đổi thành "kéo dài nhiều giờ". Viết lại Trả lời mẫu (209 từ). Reviewer đã đối chiếu docs Gatling |
| testing-032 | Trả lời mẫu chỉ có 133 từ, viết kiểu mũi tên và gạch đầu dòng | Viết lại thành lời nói tự nhiên, 213 từ, giữ số liệu (change failure rate 22% còn 9%, MTTR 6 giờ còn 1,5 giờ, pipeline 25 phút còn 9 phút) |
| testing-033 | Comment @ServiceConnection sai cơ chế: Boot không đặt spring.datasource.*, mà tạo JdbcConnectionDetails được ưu tiên hơn property. Câu "khai báo static trong lớp cơ sở" thiếu cảnh báo: @Container stop container sau mỗi lớp test, trong khi context đã cache vẫn trỏ vào container đó | Sửa comment. Thêm cách đúng: start container một lần trong khối static, không gắn @Container; hoặc dùng @ImportTestcontainers |
| testing-034 | Dùng sai từ: "hợp nhất khi cả hai bên dùng Spring" | Đổi thành "phù hợp nhất" |
| testing-035 | Không lỗi. Đã chạy PIT thật: test không assert thì 4/4 mutant sống; test tốt thì 4/4 bị giết; line coverage và branch coverage đều 100%. Reviewer chạy lại độc lập, kết quả trùng | Không sửa |
| testing-036 | Bảng "Context Spring rò trạng thái" chỉ nhắc @MockBean, trong khi Boot 3.4 đã deprecate nó (thay bằng @MockitoBean của Spring Framework 6.2) và Boot 4 đã bỏ hẳn. Assertion coupon hết hạn với Clock.fixed 2026-01-31T23:59:59Z thiếu giải thích, nên trông như sai | Thêm ghi chú về @MockitoBean và việc Boot 4 đã bỏ @MockBean (đã kiểm jar spring-boot-test 4.1.2). Thêm comment: giờ VN lúc đó đã là 2026-02-01 (đã chạy: isExpired = true) |

