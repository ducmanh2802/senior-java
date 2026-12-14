# T3636 — Rà soát chất lượng 10 câu hỏi trong q-concurrency-jvm.js (chủ đề concurrency)

Status: DONE
Agent: (free)
Owns: `js/data/q-concurrency-jvm.js`
Audit-ids: concurrency-011 concurrency-012 concurrency-013 concurrency-014 concurrency-015 concurrency-016 concurrency-017 concurrency-018 concurrency-019 concurrency-020

## Bối cảnh
Nội dung do model free viết, chưa được kiểm chéo có hệ thống. Task này rà soát đúng 10 id ghi ở dòng `Audit-ids:` (mỗi id chỉ được rà một lần, không chọn id khác).

## Việc cần làm
1. Đọc từng câu trong danh sách: `node scripts/qtool.js show js/data/q-concurrency-jvm.js <id>...`. KHÔNG đọc cả file.
2. Với MỖI câu kiểm tra:
   - Đúng kỹ thuật Java 17/21, Spring Boot 3.x/4.x, Hibernate 6/7, PostgreSQL 15+, Kafka 3.x, AWS hiện hành: không bịa API/flag/giá trị mặc định, đúng cơ chế, số liệu hợp lý, không nói đã lỗi thời.
   - Markup đúng AGENTS.md mục 5 (không backtick, không `${`, ~~~ khối đóng mở đủ, ~~~seq/~~~flow đúng cú pháp).
   - Không lẫn chữ Trung/Nhật/Hàn hay từ nước ngoài lạc vào.
   - Đủ các phần theo mục 6: **Tóm tắt:**, ### Ví dụ đời thực, ### Trả lời mẫu khi phỏng vấn, > Senior tip:, follow.
3. **Chỉ sửa chỗ SAI/THIẾU.** Không viết lại cho hay hơn, không kéo dài cho đủ chữ, không xoá mục, không đổi id. Không chắc thì viết ở mức nguyên lý, bỏ chi tiết bịa. Số object trước/sau phải bằng nhau.

## Luật
- Đọc AGENTS.md (mục 4–6). Chỉ sửa file Owns, và chỉ các id trong Audit-ids (qtool `apply` với `@@ fix` an toàn nhất).
- Ngoại lệ cho luật "chỉ thêm": task rà soát được sửa nội dung có sẵn.
- Không commit.

## Nghiệm thu
`node --check js/data/q-concurrency-jvm.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T3636-audit-q-concurrency-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| concurrency-011 | Ví dụ đời thực nói worker ném lỗi trước điểm hẹn khiến CyclicBarrier broken và 49 worker nhận BrokenBarrierException (sai cơ chế: barrier chưa đủ party nên các worker treo ở await); ví dụ Semaphore dùng từ "barrier" gây nhầm với CyclicBarrier | Đã sửa: ghi rõ 49 worker treo ở await() tới timeout/interrupt, BrokenBarrierException chỉ xảy ra khi thread đang chờ bị interrupt/timeout hoặc barrier action ném lỗi; đổi "chờ ở barrier" thành "chờ ở cổng" |
| concurrency-012 | Thiếu mục "### Trả lời mẫu khi phỏng vấn" (chỉ có "### Trả lời miệng 1 phút") | Đổi tiêu đề thành "### Trả lời mẫu khi phỏng vấn", giữ nguyên nội dung |
| concurrency-013 | không lỗi | không sửa |
| concurrency-014 | Sai cơ chế commonPool khi parallelism = 1 (nói CompletableFuture async không truyền executor sẽ tạo thread mới cho mỗi task, lặp lại ở mục lỗi hay gặp); sơ đồ deque ghi trộm T1 trong khi đầu FIFO là T8; ví dụ thực tế nói 3 worker kẹt + 5 worker còn lại trên máy 8 core trong khi commonPool chỉ có 7 worker | Đã sửa cả ba: async vẫn xếp hàng trên commonPool một worker đó; trộm T8; 3 worker kẹt + 4 worker còn lại (commonPool có 7 worker trên 8 core) |
| concurrency-015 | không lỗi | không sửa |
| concurrency-016 | không lỗi | không sửa |
| concurrency-017 | Ví dụ đời thực vô lý: producer vừa push 1 entry rồi signal notEmpty nhưng consumer lại remove() trên buffer rỗng | Đã sửa kịch bản: consumer thức dậy sớm do spurious wakeup trước khi producer kịp push entry mới, nên remove() trên buffer rỗng đúng như lỗi dùng if |
| concurrency-018 | Sơ đồ seq phần an toàn thiếu bước volatile write của Thread A trong cùng timeline, dễ đọc thành một lần publish vừa ra 0 vừa ra 150 | Đã thêm bước "current = @1 (volatile write)" của Thread A và ghi rõ đây là kịch bản mô phỏng lại |
| concurrency-019 | không lỗi | không sửa |
| concurrency-020 | Gộp cấu hình shutdown của ThreadPoolTaskScheduler vào namespace spring.task.execution (sai namespace) | Đã tách riêng: ThreadPoolTaskExecutor dùng spring.task.execution.shutdown..., ThreadPoolTaskScheduler dùng spring.task.scheduling.shutdown... |
Reviewed-by: kilo (T3636R)
