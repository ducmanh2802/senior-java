# T4620 — Rà soát chất lượng 3 câu hỏi trong q-java.js (chủ đề core)

Status: DONE
Agent: claude
Reviewed-by: claude (adversarial review)
Owns: `js/data/q-java.js`
Audit-ids: core-147 core-148 core-149

## Bối cảnh
Nội dung do model free viết, chưa được kiểm chéo có hệ thống. Task này rà soát đúng 3 id ghi ở dòng `Audit-ids:` (mỗi id chỉ được rà một lần, không chọn id khác).

## Việc cần làm
1. Đọc từng câu trong danh sách: `node scripts/qtool.js show js/data/q-java.js <id>...`. KHÔNG đọc cả file.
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
`node --check js/data/q-java.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4620-audit-q-core-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

Rà soát 3 id trong js/data/q-java.js: core-147, core-148, core-149. Writer sửa trước, sau đó reviewer đối kháng kiểm lại toàn bộ và sửa thêm 3 lỗi. Số object trước/sau: 318/318. Chạy `qtool added HEAD` thì chỉ 3 id này thay đổi. Mọi chi tiết JDK đều đã đối chiếu với src.zip của JDK 17.0.12. Riêng CompletableFuture của JDK 21 đã đối chiếu với jdk21u: có USE_COMMON_POOL, ASYNC_POOL, ThreadPerTaskExecutor và screenExecutor giống hệt JDK 17. Mọi kết quả chạy đều đã kiểm bằng JDK 17 trong thư mục tạm. Độ dài Trả lời mẫu (chỉ đếm token có chữ hoặc số): core-147 201 từ, core-148 179 từ, core-149 178 từ.

| id | lỗi | đã sửa |
|---|---|---|
| core-147 | (1) Đoạn mã "JDK 17 định nghĩa" dùng hằng CAPACITY, nhưng đó là tên của JDK 8; JDK 17 là COUNT_MASK (dòng 387). (2) Kịch bản race khi tách hai biến sai logic: "workerCount tăng bởi thread B" không dẫn tới SHUTDOWN. (3) Ví dụ đời thực: "xử lý 2000 request/s" mâu thuẫn với throughput tối đa 160 req/s. Câu "throughput giảm" sau khi đổi sang ArrayBlockingQueue(200) + CallerRunsPolicy cũng sai, vì pool sẽ nở tới 64 thread, khoảng 1280 task/s. (4) Trả lời mẫu chỉ có 126 từ. | (1) Đổi sang COUNT_MASK và thêm chú thích "JDK 8 đặt tên là CAPACITY". (2) Viết lại kịch bản: B gọi shutdown() xen giữa lúc A đọc state và lúc A tạo worker. Thêm cơ chế: compareAndIncrementWorkerCount(c) thất bại khi ctl đã đổi, rồi addWorker đọc lại ctl. (3) Đổi thành "nhận 2000 request/s". Câu cách sửa giờ nêu: pool nở tới 64 thread, phần vượt chạy trên thread HTTP, latency tăng nhưng không còn OOM. (4) Bổ sung lên khoảng 201 từ. Reviewer kiểm lại: execute() và addWorker khớp JDK 17. Chạy thử core 8, max 64, ArrayBlockingQueue(200), CallerRunsPolicy với 300 task: poolSize=64, queue=200, 36 task chạy trên thread gọi. Với LinkedBlockingQueue vô hạn thì poolSize=8. Reviewer không phát hiện thêm lỗi. |
| core-148 | (1) Đoạn mã "asyncPool = ForkJoinPool.commonPool()" là kiểu JDK 8 và thiếu nhánh fallback. JDK 17/21 dùng defaultExecutor() trả về ASYNC_POOL. Khi parallelism của commonPool nhỏ hơn 2 thì JDK dùng ThreadPerTaskExecutor (mỗi task một Thread mới), kể cả khi truyền tường minh commonPool, do screenExecutor thay thế. (2) Câu "Khi stage trước hoàn thành, nó gọi uniApplyStage" sai cơ chế. (3) Số liệu ví dụ đời thực vô lý: mỗi request 3 call mà vẫn tính 80 req/s; sau khi sửa đạt 600 req/s, vượt cả tải 500 req/s. Có cụm tiếng Anh lạc "aggregating data". (4) Trả lời mẫu chỉ 100 từ; cụm "ExecutorService riêng capacity lớn" dễ hiểu nhầm. (5) Reviewer: mục Giải pháp dùng Executors.newFixedThreadPool(50), tức LinkedBlockingQueue vô hạn. Điều này mâu thuẫn với câu "queue có giới hạn" trong Trả lời mẫu và với bẫy ở core-147. (6) Reviewer: tải 150 req/s trong khi năng lực khoảng 27 req/s và queue không giới hạn, nên latency tăng mãi; "p99 lên 5s" chỉ đúng khi timeout chặn lại. | (1) Thay bằng mã thật của JDK 17 (USE_COMMON_POOL, ASYNC_POOL). Thêm ý parallelism nhỏ hơn 2 vào Tóm tắt và phần Bẫy. Đã chạy với -XX:ActiveProcessorCount=2: supplyAsync chạy trên Thread-0/Thread-1, kể cả khi truyền commonPool. Với ActiveProcessorCount=8 thì parallelism là 7. (2) Viết lại đúng luồng: uniApplyStage, unipush, postComplete, tryFire, hoặc uniApplyNow khi stage đã xong. Đã chạy thử: stage đã xong thì fn chạy trên main; stage chưa xong thì fn chạy trên thread gọi complete(). (3) Sửa số liệu: 80 call/s ≈ 27 req/s, tải 150 req/s, ioPool 64 thread = 640 call/s ≈ 210 req/s, p99 120ms. Đổi cụm lạc thành "tổng hợp dữ liệu". (4) Bổ sung lên khoảng 179 từ và đổi thành "nhiều thread hơn và queue có giới hạn". (5) Thêm comment trong code: newFixedThreadPool dùng LinkedBlockingQueue vô hạn, production nên tự tạo ThreadPoolExecutor với queue có giới hạn. (6) Sửa thành "queue commonPool phình không ngừng, latency p99 từ 100ms lên 5s (chạm ngưỡng timeout của client)". |
| core-149 | (1) Đường dẫn C:\Program Files\Java\jdk-17\lib\src.zip chỉ có một dấu gạch chéo ngược trong template literal, nên hiển thị thành "C:Program FilesJavajdk-17libsrc.zip". (2) "Ví dụ kết quả grep" bịa: ghi dòng 235–237, thật ra là 260/267/275. Lệnh grep "TREEIFY_THRESHOLD" cũng không khớp dòng MIN_TREEIFY_CAPACITY. (3) Bảng ghi CompletableFuture là "asyncPool"; JDK 17 là ASYNC_POOL và defaultExecutor(). (4) Ví dụ đời thực sai ba chỗ: CHM.get() ghi "dòng ~990", thật là 934; "qua volatile", nhưng tabAt trong JDK 17 dùng getReferenceAcquire; bỏ qua trường hợp put vào bucket rỗng chỉ dùng CAS. (5) Trả lời mẫu chỉ 116 từ. (6) Reviewer: ngưỡng treeify lệch một ở 3 chỗ ("chuyển sang tree khi size ≥ 8"). Đã chạy thử trên JDK 17.0.12 với capacity 64 và key cùng hash: bucket 8 node vẫn là Node, chỉ thành TreeNode khi thêm node thứ 9. Javadoc ghi: "when adding an element to a bin with at least this many nodes". | (1) Escape thành hai dấu gạch chéo ngược trong source; App.md hiển thị đúng đường dẫn. (2) Đổi lệnh thành grep -n "static final int .*TREEIFY" và ghi kết quả thật, kèm "(JDK 17.0.12)". (3) Đổi thành "uniApplyStage, ASYNC_POOL, defaultExecutor()". (4) Sửa thành "dòng ~934" và getReferenceAcquire. Ghi rõ: put/remove synchronized trên node đầu bucket, bucket rỗng thì chỉ CAS (casTabAt, dòng 1019/1031). (5) Bổ sung lên khoảng 178 từ: thêm ví dụ CHM và lưu ý số dòng lệch giữa các phiên bản. (6) Sửa cả 3 chỗ thành "khi thêm phần tử vào bucket đã có ≥ 8 node" (Trả lời mẫu viết "từ 8 node trở lên"), giữ nguyên ý capacity ≥ 64. |

