# T3787R — Fact-check nội dung mới của T3787

Status: DONE
Agent: opencode
Owns: `js/data/quiz-spring.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3787 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Fact-check nội dung mới qz-spring-094..103 trong `js/data/quiz-spring.js`; `node scripts/validate.js` → OK, `node scripts/check-owned.js tasks/T3787R-review.md` → OK. Các lỗi kỹ thuật đã sửa:
- qz-spring-094: đáp án/explain cũ khẳng định REQUIRES_NEW suspend + transaction mới ngay cả khi gọi qua `this.()` (mâu thuẫn chính bullet self-invocation trong explain). Sửa options/answer [0,2]→[0,1] và explain: qua `this.()` proxy bị bỏ qua, REQUIRES_NEW không áp dụng, inner chạy cùng transaction ngoài; RuntimeException không bắt được sẽ rollback transaction ngoài, không có transaction vật lý thứ hai rollback riêng.
- qz-spring-095: đáp án cũ nói @Async cùng class chạy thread mới, transaction bị suspend, caller không bắt được exception. Sửa answer 1→0 và explain: qua `this.()` @Async bị bỏ qua, chạy đồng bộ cùng thread/cùng transaction, RuntimeException không bắt sẽ rollback; phân biệt trường hợp gọi qua bean khác (thread mới không có transaction của caller, không phải suspend như REQUIRES_NEW, AsyncUncaughtExceptionHandler chỉ cho @Async void).
- qz-spring-096: không có lỗi kiến thức (giữ nguyên đáp án [0,2]); chỉ sửa typo "hoạt hành"→"hoạt động".
- qz-spring-097: sửa bullet mặc định tạo DataSource (cần thỏa điều kiện URL/embedded driver, không mặc nhiên tạo H2) và sửa Lưu ý/Senior tip sai về thứ tự: @AutoConfigureBefore/@AutoConfigureAfter chỉ xếp thứ tự auto-configuration, không xếp user bean; @ConditionalOnMissingBean đánh giá trên bean definition đã đăng ký tại thời điểm phân tích auto-configuration.
- qz-spring-098: không có lỗi kiến thức (AND của @Profile + @ConditionalOnProperty đúng), không sửa.
- qz-spring-099: sửa khẳng định sai "mặc định nhiều endpoint nhạy cảm đã public" — Boot 3 mặc định chỉ expose health qua HTTP, env/beans/heapdump chỉ mở khi tự đặt exposure.include; sửa health/info (info không mặc định expose) và bỏ cách dịch sai "y tế endpoint" gây hiểu sai bản chất.
- qz-spring-100: giữ đáp án; sửa bullet "không ngăn chặn write" cho chính xác với FlushMode.MANUAL (entity được quản lý không flush tự động khi commit nên thay đổi có thể mất âm thầm) và bullet "chỉ không track changes".
- qz-spring-101: sửa Vì sao đúng/Lưu ý/Senior tip gọi AsyncUncaughtExceptionHandler cho method trả Future (handler chỉ dành cho @Async void; exception của Future nằm trong Future, get() ném ExecutionException) và bỏ gợi ý RxJava không liên quan, thay bằng CompletableFuture.orTimeout; mềm hoá khẳng định "không bao giờ block vô hạn".
- qz-spring-102: sửa sai lệch lớn về @TransactionalEventListener: explain cũ nói transaction ngoài bị suspend rồi resume/commit sau listener và "ngoài rollback listener vẫn commit" — sai với phase mặc định AFTER_COMMIT. Sửa option đúng, answer giữ 1, explain: ngoài rollback thì listener mặc định không được gọi; ngoài commit xong listener mới chạy trong transaction REQUIRES_NEW độc lập, rollback listener không đổi kết quả gốc.
- qz-spring-103: sửa cơ chế scoped-proxy: không phải "mỗi lookup/getBean của singleton tạo instance mới" — singleton giữ một CGLIB proxy, mỗi lần gọi method qua proxy interceptor mới resolve target prototype mới (state không chia sẻ giữa các lần gọi); bỏ khẳng định "thread-safe mỗi thread/getBean" sai cơ chế.
