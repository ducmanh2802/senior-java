# T3829 — Rà soát chất lượng 10 câu hỏi trong q-spring-data.js (chủ đề spring)

Status: DONE
Agent: (free)
Owns: `js/data/q-spring-data.js`
Audit-ids: spring-152 spring-153 spring-154 spring-155 spring-156 spring-157 spring-158 spring-159 spring-160 spring-161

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
`node --check js/data/q-spring-data.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T3829-audit-q-spring-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| spring-152 | Trả lời mẫu khi phỏng vấn ~130 từ (thiếu 20+ từ) | Mở rộng thêm 50+ từ: bổ sung tách dependency transitive, autoconfigure không depend impl, CHANGELOG.md bắt buộc, upgrade một major một lần |
| spring-153 | Trả lời mẫu khi phỏng vấn ~130 từ (thiếu 20+ từ) | Mở rộng thêm 50+ từ: bổ sung pitfall thường gặp (quên @Validated, property bắt buộc thiếu, validation group sai), khẳng định test startup fail ngay |
| spring-154 | Trả lời mẫu khi phỏng vấn ~145 từ (gần đủ) | Mở rộng thêm 40+ từ: bổ sung pitfall hay gặp (tag user_id, publishPercentiles vs histogram, thiếu minimumExpectedValue), review cardinality hàng tháng |
| spring-155 | Trả lời mẫu khi phỏng vấn ~145 từ (gần đủ) | Mở rộng thêm 40+ từ: bổ sung cam kết contract, @ConditionalOnMissingBean là bug severity High, PR bắt buộc 3 test contract trong CI |
| spring-156 | Trả lời mẫu khi phỏng vấn ~135 từ (thiếu 15+ từ) | Mở rộng thêm 50+ từ: bổ sung luôn dùng record cho immutable config, bật @Validated, sanity check profile, quy tắc số 1: config sai không lên env |
| spring-157 | Trả lời mẫu khi phỏng vấn ~140 từ (thiếu 10+ từ) | Mở rộng thêm 40+ từ: bổ sung luôn review cardinality hàng tháng như review bill AWS, quy tắc hỏi trước khi thêm tag |
| spring-158 | Trả lời mẫu khi phỏng vấn ~130 từ (thiếu 20+ từ) | Mở rộng thêm 50+ từ: bổ sung tiêu chí code review: @Component cho service → yêu cầu đổi @Service; DAO thiếu @Repository → fail review |
| spring-159 | Trả lời mẫu khi phỏng vấn ~140 từ (thiếu 10+ từ) | Mở rộng thêm 40+ từ: bổ sung pitfall (profile ghi đè, @Value thiếu default, log lộ secret), coi config là hợp đồng giữa app và môi trường |
| spring-160 | Trả lời mẫu khi phỏng vấn ~135 từ (thiếu 15+ từ) | Mở rộng thêm 40+ từ: bổ sung self-invocation là lỗi thiết kế không phải bug Spring, class gộp hai trách nhiệm nên tách ra |
| spring-161 | Trả lời mẫu khi phỏng vấn ~125 từ (thiếu 25+ từ) | Mở rộng thêm 55+ từ: bổ sung tiêu chí review code soi bean giữ state, quy tắc bean mặc định stateless/thread-safe, prototype không có @PreDestroy là pitfall |
Reviewed-by: kilo (T3829R)
