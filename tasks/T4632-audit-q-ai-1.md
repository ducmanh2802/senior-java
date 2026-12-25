# T4632 — Rà soát chất lượng 10 câu hỏi trong q-ai.js (chủ đề ai)

Status: DONE
Agent: claude
Reviewed-by: claude (adversarial review)
Owns: `js/data/q-ai.js`
Audit-ids: ai-191 ai-192 ai-193 ai-194 ai-195 ai-196 ai-197 ai-198 ai-199 ai-200

## Bối cảnh
Nội dung do model free viết, chưa được kiểm chéo có hệ thống. Task này rà soát đúng 10 id ghi ở dòng `Audit-ids:` (mỗi id chỉ được rà một lần, không chọn id khác).

## Việc cần làm
1. Đọc từng câu trong danh sách: `node scripts/qtool.js show js/data/q-ai.js <id>...`. KHÔNG đọc cả file.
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
`node --check js/data/q-ai.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4632-audit-q-ai-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

Rà soát 10 id ai-191..ai-200 trong js/data/q-ai.js, gồm pass writer (Claude) và pass reviewer đối kháng (Claude). Mọi sửa đổi đều qua `node scripts/qtool.js apply` với `@@ fix`. Số object 203 trước và 203 sau, thứ tự id giữ nguyên. Đối chiếu `git show HEAD`: chỉ ai-191..ai-197 thay đổi.

Mọi id có đủ **Tóm tắt:**, ### Ví dụ đời thực, ### Trả lời mẫu khi phỏng vấn (151–196 từ, đếm thật), > Senior tip: và follow (2–3 câu). Không có heading trùng, không có `+- `, không có chữ CJK, không có ~~~seq/~~~flow, mọi khối ~~~ đều đóng mở đủ.

Code Java đã biên dịch và chạy bằng JDK 17 trong thư mục tạm. Test JUnit chạy bằng JUnit 6.0.3 + AssertJ 3.27.7. Số liệu nhà cung cấp LLM ở ai-192 được đối chiếu tài liệu chính thức của Anthropic, OpenAI và Gemini (12/2026).

| id | lỗi | đã sửa |
|---|---|---|
| ai-191 | Heading gõ sai "giản diện"; "truy biến thể" thiếu chữ. Không có reranker thì code cắt top-K theo thứ tự chèn, nên toàn lấy đoạn của truy vấn đầu (đã chạy xác nhận). Ví dụ quy 1,3 giây latency tăng thêm cho 4 lệnh vector search, trong khi phần lớn đến từ lượt gọi LLM sinh truy vấn và bước re-ranking. Trả lời mẫu nói latency tăng tuyến tính | Sửa thành "giản lược", "truy vấn biến thể". Thêm nhánh else sort theo score giảm dần; chạy JDK 17: không reranker vẫn ra đúng thứ tự điểm, đoạn trùng giữ điểm cao nhất. Bảng trade-off thêm lượt gọi LLM. Ví dụ và trả lời mẫu nêu đúng nguồn latency và tải (166 từ) |
| ai-192 | Sai cơ chế cốt lõi: nói token prefix đọc từ cache "không tính tiền". Nói lượt sau "chỉ gửi phần mới + cache key": điều này chỉ đúng với explicit cache của Gemini, còn OpenAI, Anthropic và implicit cache của Gemini vẫn gửi đủ prompt và so khớp theo nội dung. Nói "chi phí prefix giảm 99%". Nói đặt lịch sử hội thoại vào prefix là mất cache. Giải thích sai ngưỡng 1.024 token. Rủi ro cache cũ và rò rỉ tenant chỉ có ở explicit cache. invalidate() vô dụng vì field là final. Có chữ lạc "vẫn gọi", "identical", "giản diện". Trả lời mẫu chỉ 140 từ. Reviewer phát hiện thêm: cạm bẫy "dưới ngưỡng tối thiểu thì không báo lỗi" sai với explicit cache của Gemini, vì tạo cache dưới ngưỡng trả 400 "Cached content is too small"; câu "sửa, tóm tắt lại lịch sử cũ: lượt nào cũng miss" nói quá | Viết lại các phần sai theo tài liệu chính thức. Anthropic: đọc 0,1× giá input (một số model mới 0,05× hoặc 0,025×); ghi 1,25× với TTL 5 phút, 2× với TTL 1 giờ; TTL mặc định 5 phút, được làm mới khi hit; ngưỡng 512–4.096 token tuỳ model; cache tách theo workspace hoặc organization. OpenAI: tự bật, không chia sẻ giữa organization. Gemini: implicit từ 2.5; explicit chỉ trên 2.5/3, TTL mặc định 1 giờ, phí lưu trữ theo giờ. Đã sửa phần cơ chế, bảng trade-off, cạm bẫy và ví dụ. Code đổi thành reload(...) kèm comment ghi phạm vi. Trả lời mẫu 196 từ. Sửa Senior tip; follow đổi thành "invalidate". Reviewer: tách cạm bẫy ngưỡng thành hai trường hợp (cache so khớp theo nội dung thì im lặng không cache; explicit cache của Gemini lỗi 400 lúc tạo). Đổi thành "Sửa, cắt bớt hoặc tóm tắt lại lịch sử cũ: mọi token từ chỗ sửa trở về sau bị miss" |
| ai-193 | Prompt mẫu ghi @Profile('prod'), là char literal nên không biên dịch được. Test dùng assertEquals với BigDecimal nên so cả scale: logic đúng 100.00 × 0.9 = 90.000 vẫn đỏ (đã chạy JUnit xác nhận), đúng anti-pattern bài đang cảnh báo. Ví dụ đời thực nói "test vẫn đỏ" trong khi lúc đó chưa có test | Sửa thành @Profile("prod"). Đổi sang assertThat(total).isEqualByComparingTo("90.00") kèm comment; JUnit: logic đúng thì xanh, quên giảm giá thì đỏ với "expected: 90.00 but was: 100.00". Đổi thành "số dư vẫn lệch" |
| ai-194 | File hướng dẫn mẫu ghi "không dùng javax.*", sai với javax.sql và javax.crypto (thuộc Java SE, vẫn dùng trong Boot 3). Reviewer phát hiện thêm: mục "## Không được" ghi "Sửa file trong db/migration đã release; tạo migration mới", đọc theo nghĩa đen là cấm cả việc tạo migration mới | Ghi rõ: dùng jakarta.* thay cho javax.* của Java EE cũ, còn javax.sql và javax.crypto vẫn dùng bình thường. Reviewer: đổi thành "Sửa file trong db/migration đã release (cần đổi schema thì tạo migration mới)" |
| ai-195 | Kế hoạch ghi calculate(amount, months, rate) nhưng code bỏ rate mà không giải thích | Thêm comment "Bản rút gọn cho trả góp 0%: chia đều số tiền, chưa tính lãi (rate)". Chạy JDK 17: tổng các kỳ đúng bằng 1.000.000 với 1, 3, 7 và 12 kỳ |
| ai-196 | Nói ba test "chốt rút đúng bằng số dư là hợp lệ" nhưng không test nào kiểm case này: implementation từ chối amount == balance vẫn xanh 3/3. Reviewer phát hiện thêm: test hợp đồng so BigDecimal bằng assertEquals (so cả scale), trái với ai-193 và ai-197; JUnit: implementation đúng nhưng lưu số dư scale 2 bị đỏ 2 test ("expected: <0> but was: <0.00>") | Thêm test withdrawExactBalance_allowed và sửa câu mô tả. Reviewer: đổi 3 assertion số dư sang assertThat(acc.balance()).isEqualByComparingTo(...), khối code vẫn 30 dòng. JUnit chạy lại: bản đúng (scale 0 và scale 2) xanh 5/5; bản từ chối amount == balance chỉ đỏ withdrawExactBalance_allowed; bản trừ trước rồi mới kiểm đỏ withdrawOverBalance; bản không trừ tiền báo "expected: 300000 but was: 500000", khớp trả lời mẫu |
| ai-197 | Gợi ý grep "javax." trong project Boot 3 sẽ báo nhầm javax.sql và javax.crypto (thuộc Java SE, hợp lệ). Reviewer phát hiện thêm: cách phát hiện thread-safety "soi mọi field không final" (và dòng bảng tương ứng) bỏ sót chính ví dụ đã nêu, vì field final kiểu SimpleDateFormat/HashMap vẫn không thread-safe; Senior tip vẫn ghi "grep javax" | Đổi thành grep javax.persistence, javax.servlet, javax.validation, kèm ghi chú javax.sql và javax.crypto vẫn hợp lệ. Reviewer: câu Phát hiện và dòng bảng nêu cả field final trỏ tới object mutable (final chỉ khoá tham chiếu, không khoá object). Senior tip đổi thành "grep javax.persistence" |
| ai-198 | Không lỗi. Số liệu tự nhất quán: 6 quy ước; chi phí giảm 38%, khớp "gần bốn mươi phần trăm"; ngưỡng 3 lần trung vị. Trả lời mẫu 176 từ | Không sửa |
| ai-199 | Không lỗi. unverified() biên dịch và chạy JDK 17: chuẩn hoá khoảng trắng, chỉ gắn cờ trích dẫn bịa, regex khoảng trắng escape đúng trong template literal. Số liệu ví dụ khớp trả lời mẫu (lỗi lệch spec 14 xuống 2). Trả lời mẫu 164 từ | Không sửa |
| ai-200 | Không lỗi. maskPan chạy JDK 17 cho 4111111111111111 ra 411111******1111, đúng phạm vi thẻ 16 số như comment. Placeholder DB_PASSWORD đã escape đúng trong template literal. Số reviewer khớp giữa phần chính sách và trả lời mẫu. Trả lời mẫu 174 từ | Không sửa |

Kiểm tra cuối:
- `node --check js/data/q-ai.js`: OK.
- `node scripts/qtool.js check js/data/q-ai.js ai-191 … ai-200`: check: OK for q-ai.js.
- `node scripts/build-light-index.js`: đã ghi js/data/index-light.js.
- `node scripts/validate.js`: OK — không có lỗi. Các cảnh báo related-index.js, search-index.js cũ và path/assess có từ trước, không thuộc file này.
- `node scripts/check-owned.js tasks/T4632-audit-q-ai-1.md`: check-owned: OK (js/data/q-ai.js).

