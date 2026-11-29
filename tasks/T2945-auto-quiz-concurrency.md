# T2945 — 10 câu trắc nghiệm (concurrency) vào quiz-java.js

Status: DONE
Agent: kilo
Owns: `js/data/quiz-java.js`
After: T2936

Thêm **10 câu trắc nghiệm** vào `js/data/quiz-java.js` (topic `concurrency`; id `qz-concurrency-NNN` nối tiếp số lớn nhất của topic trong mọi file quiz: `grep -ho "qz-concurrency-[0-9]*" js/data/quiz*.js | sort -V | tail -1`).

Chủ đề: volatile vs synchronized vs Atomic*, happens-before, ExecutorService sizing, CompletableFuture (thenApply vs thenCompose, exceptionally, thread chạy callback), ConcurrentHashMap.compute, điều kiện deadlock, virtual threads pinning. Chỉ hỏi kiến thức chắc chắn đúng; khác với các câu qz-concurrency đã có.

> Vòng 5 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

Theo AGENTS.md mục "Câu trắc nghiệm": dạng tình huống/đoạn code thật, không hỏi định nghĩa suông; khoảng 1/4 là `multi: true` (Chọn 2); đáp án đúng rải đều vị trí; `explain` giải thích vì sao đúng **và vì sao từng phương án sai** là sai.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/quiz-java.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes

Đã thêm **10 câu** vào `js/data/quiz-java.js` (chèn ngay sau `qz-concurrency-075`, giữ nguyên nhóm topic concurrency), id nối tiếp 076→085. Chủ đề (vòng 5, chọn góc CHƯA có so với 007–075):

- 076: `CompletableFuture.allOf` trả `Void` + join từng future (thenApply/thenCompose sai).
- 077 (multi): `LongAdder` vs `AtomicLong` vs `synchronized` dưới tranh chấp cao; `sum()` xấp xỉ.
- 078: `wait/notify` phải dùng `while` (spurious wakeup + consumer khác lấy mất), không dùng `if`.
- 079: `future.cancel(true)` gửi interrupt nhưng socket `read()` cổ điển không phản hồi → phải đóng socket/timeout.
- 080: `volatile int[]` chỉ volatile tham chiếu, phần tử không thread-safe → `AtomicInteger[]`/`LongAdder[]`.
- 081 (multi): `LinkedBlockingQueue` vô hạn (OOM) vs `ArrayBlockingQueue` cố định; `put()` chờ vs `offer()` trả false.
- 082: `StampedLock` optimistic read + `validate` + lùi về `readLock`.
- 083 (multi): final field freeze (happens-before) + this-escape phá vỡ đảm bảo.
- 084: anti-pattern pool hóa virtual thread (mô hình per-task).
- 085: thread starvation deadlock (pool cố định, task cha chặn chờ task con trong hàng đợi).

Tỉ lệ multi 3/10 (~1/4). Đáp án rải đều (2, [0,2], 1, 3, 0, [0,1], 2, [0,1], 1, 3). Mỗi `explain` giải thích vì sao đúng + vì sao từng phương án sai, kết `> Senior tip:`.

Kiểm tra đã chạy:
- `node --check js/data/quiz-java.js` → OK.
- Self-check schema (allowed fields, multi/answer, dup options, backtick/`${`) → OK.
- Mô phỏng đúng `checkMarkup` của validate.js cho `q`/`explain` (brace lồng, `${`, backtick, fence, ký tự lạ) → MARKUP OK (đã sửa 1 lỗi nested brace ở 082).
- `node scripts/validate.js`: **không có lỗi nào tham chiếu `quiz-java.js` hay các `qz-concurrency-076..085`** (grep xác nhận). Concurrency: 85 trắc nghiệm.

Vướng mắc NGOÀI task (không sửa vì không sở hữu): `node scripts/build-light-index.js` và phần cuối `validate.js` báo lỗi do file `js/data/lessons-concurrency.js` (task T2939, agent khác đang viết dở) có **backtick trong template literal** (dòng ~9502) → lessons không nạp được, `index-light.js` không regenerate được (báo "đã cũ"). Khi T2939 sửa xong file đó, integrator chạy lại `node scripts/build-light-index.js` sẽ sinh lại index-light (gồm cả 10 câu của task này) và `validate.js` sẽ OK. Đề xuất: T2939 thay `` `bulkhead.maxConcurrentCalls` `` trong template literal bằng {{bulkhead.maxConcurrentCalls}} hoặc bỏ backtick.
Reviewed-by: kilo (T2945R)
