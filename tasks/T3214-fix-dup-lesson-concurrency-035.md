# T3214 — Khác hoá bài học trùng lesson-concurrency-035

Status: DONE
Agent: kilo
Owns: `js/data/lessons-concurrency.js`

Hai bài học gần trùng nhau (docs/AUDIT.md mục 11):
- `lesson-concurrency-022` (lessons-concurrency.js): "Semaphore: giới hạn số tác vụ chạy song song (rate limit)" — **giữ nguyên**
- **`lesson-concurrency-035`** (lessons-concurrency.js): "Semaphore: giới hạn số tác vụ chạy song song (rate limit đồng thời gọi đối tác)" — **sửa bài này**

Làm `lesson-concurrency-035` thành một **góc rõ ràng khác**: Semaphore làm bulkhead giới hạn số lời gọi đồng thời tới đối tác (tryAcquire có timeout, fail-fast khi đầy, release trong finally, đếm số request bị từ chối) — bài 022 đã dạy Semaphore cơ bản. Sửa `title`, `goals`, phần mở đầu `body` (nêu rõ bài này khác `lesson-concurrency-022` ở chỗ nào), các mục body trùng ý thì thay bằng nội dung theo góc mới; `check` cho khớp góc mới. **Không đổi id, track, order.** Bài tập: giữ hoặc chỉnh cho khớp góc mới, nhưng `reference` phải pass 100% test, `starter` biên dịch được và KHÔNG pass hết (Java 17, chỉ JDK chuẩn, không class public ngoài `Main`). Xem chuẩn ở AGENTS.md mục 12.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ sửa các id được liệt kê (không đổi id, không xoá mục)**; không sửa mục khác, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nên sửa bằng `node scripts/qtool.js show <file> <id>` rồi `node scripts/qtool.js apply <patch.qt>` (chèn mục / thay chính xác, có khoá file và tự kiểm tra chỉ id được phép thay đổi). File patch đặt trong `.tmp/`.
- Danh sách lấy từ commit HEAD lúc tạo task; id nào kiểm tra thấy đã đạt chuẩn (báo nhầm hoặc đã có người sửa) thì bỏ qua và ghi vào Notes.

## Nghiệm thu
`node --check js/data/lessons-concurrency.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/test-lessons.js lesson-concurrency-035` → reference pass hết, starter không pass hết. KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã sửa (và id bỏ qua vì báo nhầm, nếu có).

## Notes
Đã sửa `lesson-concurrency-035` thành góc **Semaphore làm bulkhead cho đối tác bên ngoài** (fail-fast với tryAcquire timeout, đếm rejected, release trong finally bắt buộc, giám sát availablePermits phát hiện rò) — khác biệt rõ rệt với bài 022 (Semaphore cơ bản: acquire() chờ, CountDownLatch).
- `title`, `goals`, `body`, `exercises`, `check` viết lại theo góc mới; id/track/order giữ nguyên, 42 lesson và thứ tự id không đổi; bài 022 byte-identical với HEAD.
- Body ~11.6k ký tự: bảng so sánh với 022, sơ đồ `flow` + `seq`, ví dụ code, Ví dụ đời thực có số liệu (Little's law: 20/0,4s ≈ 50 req/s), trả lời phỏng vấn senior, `> Senior tip:`.
- Bài tập PartnerClient: `tryAcquire(100ms)` fail-fast, counter `rejected`, `release()` trong `finally` của phần đã lấy permit, `available()` = `availablePermits()`; 4 test xác định (capacity 1/2 bị từ chối, partner lỗi không tính rejected, 5 lần từ chối không over-release). Starter biên dịch được và 0/4; reference 4/4.
- Verification: `node --check` OK; `node scripts/build-light-index.js` OK; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/test-lessons.js lesson-concurrency-035` → 4/4, starter 0/4 (3 lần chạy); `node scripts/check-owned.js tasks/T3214-fix-dup-lesson-concurrency-035.md` → `check-owned: OK`.
- Trong lúc làm, `js/data/lessons-jpa.js` tạm lỗi cú pháp do agent khác đang sửa (không phải file mình), làm build/validate tạm lỗi; sau khi file đó được sửa, build/validate đã OK. Không sửa file ngoài phạm vi sở hữu.
- Không `git commit`/`git push`, không branch, không kill tiến trình, không mở trình duyệt.
Reviewed-by: kilo (T3214R)
