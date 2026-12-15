# T3743 — Rà soát chất lượng 10 câu hỏi trong q-concurrency-jvm.js (chủ đề concurrency)

Status: DONE
Agent: (free)
Owns: `js/data/q-concurrency-jvm.js`
Audit-ids: concurrency-072 concurrency-073 concurrency-074 concurrency-075 concurrency-076 concurrency-077 concurrency-078 concurrency-079 concurrency-080 concurrency-081

## Bối cảnh
Nội dung do model free viết, chưa được kiểm chéo có hệ thống. Task này rà soát đúng 10 id ghi ở dòng `Audit-ids:` (mỗi id chỉ được rà một lần, không chọn id khác).

## Việc cần làm
1. Đọc từng câu trong danh sách: `node scripts/qtool.js show js/data/q-concurrency-jvm.js <id>...`. KHÔNG đọc cả file.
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
`node --check js/data/q-concurrency-jvm.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T3743-audit-q-concurrency-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| concurrency-072 | Số liệu CPU không nhất quán: phần đếm 35% → dưới 4% nhưng kết quả ghi "giảm 9 điểm phần trăm" | Bỏ con số 9 điểm phần trăm, ghi giảm theo đúng phần đếm đã đo |
| concurrency-073 | Câu "Đây là fail-fast ở tầng gộp" dễ hiểu nhầm, mâu thuẫn với cơ chế allOf chờ tất cả mới hoàn tất ở ngay trên | Viết lại: lỗi chỉ lộ ra khi join() ở tầng gộp, allOf không fail-fast ngay khi một nhánh lỗi |
| concurrency-074 | Interview 118 từ, dưới ngưỡng 150 từ | Thêm nội dung: timeout tổng cho pipeline, timeout từng bước ≈ 1,5 lần p99 tránh retry storm, orTimeout không dừng thread kẹt socket (190 từ) |
| concurrency-075 | Interview 122 từ, dưới ngưỡng 150 từ | Thêm nội dung: luôn truyền executor riêng thay commonPool, timeout tổng phải lớn hơn đường phụ thuộc dài nhất (194 từ) |
| concurrency-076 | Sai kỹ thuật: nói InheritableThreadLocal không kế thừa mặc định với virtual thread; resetter của MDC trong code mẫu xóa key thay vì khôi phục giá trị cũ; interview 107 từ (lặp lại câu sai trên) | Sửa: VT mặc định kế thừa InheritableThreadLocal lúc tạo (tắt bằng inheritInheritableThreadLocals(false)); resetter khôi phục giá trị cũ, null thì remove; interview viết lại đúng và mở rộng (174 từ) |
| concurrency-077 | Bảng so sánh dùng API cũ throwIfFailed() của preview trước JDK 25 | Đổi thành join() ném FailedException bọc lỗi gốc, ghi rõ API preview JDK 25 dùng open/Joiner |
| concurrency-078 | Typo "TẤT Cả"; follow tiền đề sai "anyOf trả về exception làm giá trị" (mâu thuẫn chính thân bài) | Sửa thành "TẤT CẢ"; follow hỏi lại đúng cơ chế exceptional completion và join() ném CompletionException |
| concurrency-079 | Thiếu field follow; interview chỉ 51 từ | Viết lại interview 192 từ (single-thread theo phân vùng/symbol, ring buffer sequence/CAS, số liệu p99 50µs vs 2ms, ghim core); thêm 3 câu follow |
| concurrency-080 | Thiếu field follow; interview chỉ 35 từ; cụm từ vô nghĩa "bàn phím cao cấp" | Viết lại interview 185 từ (đo JFR/HdrHistogram trước, allocation-free, ZGC kèm headroom/allocation stall, warm-up JIT); thêm 3 câu follow; sửa thành "đũa thần" |
| concurrency-081 | Số liệu tự mâu thuẫn: 50.000 → 2.000 msg/s nhưng ghi "network giảm 75%"; interview 125 từ | Ghi đúng chỉ còn khoảng 4% số message gốc; interview bổ sung send buffer giới hạn từng client, metric slow_client_count, không dùng unbounded queue (186 từ) |

Kiểm chứng: `node --check js/data/q-concurrency-jvm.js` OK; `node scripts/qtool.js check` OK cho cả 10 id; `node scripts/check-owned.js tasks/T3743-audit-q-concurrency-1.md` in `check-owned: OK`. Số object trước/sau không đổi (225). Riêng `node scripts/build-light-index.js` và `node scripts/validate.js` toàn cục hiện chưa qua được vì `js/data/q-devops.js` trong worktree chung đang vỡ lúc nạp (ReferenceError, file của agent khác, ngoài phạm vi Owns của task này) khiến index-light chưa sinh lại được; validate không có lỗi nào thuộc 10 id trên — integrator chạy lại build-light-index sau khi file kia sửa xong là đủ.

Reviewed-by: kilo (T3743R)
