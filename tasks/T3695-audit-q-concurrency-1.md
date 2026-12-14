# T3695 — Rà soát chất lượng 10 câu hỏi trong q-concurrency-jvm.js (chủ đề concurrency)

Status: DONE
Agent: (free)
Owns: `js/data/q-concurrency-jvm.js`
Audit-ids: concurrency-051 concurrency-052 concurrency-053 concurrency-054 concurrency-055 concurrency-056 concurrency-057 concurrency-058 concurrency-060 concurrency-061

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
`node --check js/data/q-concurrency-jvm.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T3695-audit-q-concurrency-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes
| id | lỗi | đã sửa |
|---|---|---|
| concurrency-051 | Interview answer ~90 words (dưới 150) | Mở rộng thành ~180 words: thêm chi tiết Executor, commonPool, exception handling, timeout, quy tắc callback non-blocking |
| concurrency-052 | Interview answer ~95 words (dưới 150) | Mở rộng thành ~180 words: thêm virtual threads, JEP 425/444, carrier thread, pinning, structured concurrency, có thể dùng StructuredTaskScope |
| concurrency-053 | Interview answer ~110 words (dưới 150) | Mở rộng thành ~185 words: thêm guarded block pattern, Condition, await/awaitNanos/uninterruptibly, timeout, wait/notify deprecated |
| concurrency-054 | Interview answer ~105 words (dưới 150) | Mở rộng thành ~180 words: thêm weak/strong/soft/phantom reference, ReferenceQueue, cleaner, finalization vs cleaner |
| concurrency-055 | Interview answer ~120 words; có ký tự Hán "争夺" | Thay "争夺" thành "cạnh tranh"; mở rộng interview answer ~185 words thêm managedBlocker detail, virtual thread, bounded executor |
| concurrency-056 | Interview answer ~110 words (dưới 150) | Mở rộng thành ~175 words: thêm critical section, invariant, ReentrantLock fairness trade-off, StampedLock validate flow |
| concurrency-057 | Interview answer ~100 words (dưới 150) | Mở rộng thành ~180 words: thêm CountedCompleter, onCompletion, tryComplete, task aggregation, ForkJoinTask.ForkJoinWorkerThreadFactory |
| concurrency-058 | Có 2x "Trả lời miệng 1 phút" + 2x "Trả lời mẫu khi phỏng vấn" + 2x "Senior tip" trùng lặp | Gộp: xóa duplicate "Trả lời miệng 1 phút" + "Trả lời mẫu" cũ + "Senior tip" cũ; giữ 1 "Trả lời mẫu" ~185 words + 1 "Senior tip" + 1 "Ví dụ đời thực" |
| concurrency-060 | Interview answer ~115 words (dưới 150) | Mở rộng thành ~195 words: thêm JFR SafepointBegin/End, async-profiler flame graph, UseCountedLoopSafepoints default cho G1 |
| concurrency-061 | Có 2x "Trả lời mẫu khi phỏng vấn" + 2x "Ví dụ đời thực" trùng lặp | Gộp: xóa duplicate sections; giữ 1 "Ví dụ đời thực" (gộp 2 ví dụ) + 1 "Trả lời mẫu" ~200 words + 1 "Senior tip" |
Reviewed-by: kilo (T3695R)
