# T4040 — 10 câu trắc nghiệm (jpa) vào quiz-spring.js

Status: DONE
Agent: kilo
Owns: `js/data/quiz-spring.js`
After: T4023

Thêm **10 câu trắc nghiệm** vào `js/data/quiz-spring.js` (topic `jpa`; id `qz-jpa-NNN` nối tiếp số lớn nhất của topic trong mọi file quiz: `grep -ho "qz-jpa-[0-9]*" js/data/quiz*.js | sort -V | tail -1`).

Chủ đề: dirty checking và flush mode, LazyInitializationException ngoài transaction, N+1 với fetch join vs @EntityGraph vs batch size, orphanRemoval vs CascadeType.REMOVE, optimistic lock @Version, equals/hashCode của entity. Chỉ hỏi kiến thức chắc chắn đúng; khác với các câu qz-jpa đã có.

> Vòng 11 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

> **Đã bão hoà, KHÔNG viết thêm câu về:** circuit breaker, idempotency key (cơ bản), Semaphore, structured concurrency, Redis distributed lock, token bucket rate limit (ở mức giải thích; riêng bài live-coding cài đặt thì được), cache stampede, phân trang keyset/OFFSET, bật virtual threads (spring.threads.virtual.enabled, pinning cơ bản), 4 golden signals. Nếu ý được giao trùng các chủ đề này, chọn góc khác hẳn và ghi vào Notes.

Theo AGENTS.md mục "Câu trắc nghiệm": dạng tình huống/đoạn code thật, không hỏi định nghĩa suông; khoảng 1/4 là `multi: true` (Chọn 2); đáp án đúng rải đều vị trí; `explain` giải thích vì sao đúng **và vì sao từng phương án sai** là sai.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x và 4.x (ghi rõ phiên bản khi khác nhau), Hibernate 6/7, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/quiz-spring.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes

Đã thêm 10 câu `qz-jpa-931` → `qz-jpa-940` vào cuối `js/data/quiz-spring.js` (chỉ thêm, không sửa mục cũ; 75 → 85 câu jpa trong file). Hai câu `multi: true` (Chọn 2): 934 (OSIV) và 937 (fetch join to-one vs to-many); đáp án rải 0/1/2/3.

Góc đã chọn (tránh trùng 901–930):
- 931: flush gặp ràng buộc + catch trong transaction → rollback-only/`UnexpectedRollbackException`.
- 932: `save()` trên entity detached → merge, trả managed instance mới.
- 933: `em.clear()` detach toàn bộ → sửa entity detached không flush, mất dữ liệu im lặng.
- 934: OSIV mặc định true: không phải transaction, giữ connection suốt request; nên tắt + DTO/fetch.
- 935: collection lazy đã khởi tạo trước khi session đóng → không ném lỗi, nhưng là snapshot; sửa detached không ghi DB.
- 936: batch fetch size 25 với 100 Order/@ManyToOne Customer → 1 + 4 = 5 SELECT (N+1 giảm không mất).
- 937: fetch join to-one không nhân dòng, to-many nhân dòng và có thể hỏng paging.
- 938: bulk delete bypass cascade/orphanRemoval → phụ thuộc FK/ON DELETE CASCADE; có thể lỗi FK hoặc item còn sót.
- 939: bulk update JPQL bypass @Version → có thể ghi đè; cần thêm `AND version` + `SET version = version + 1` hoặc update entity.
- 940: equals/hashCode có field mutable (`updatedAt`) → HashMap key mutate, `get` trả null; dùng khóa bất biến.

Kỹ thuật: `node --check js/data/quiz-spring.js` OK; `node scripts/build-light-index.js` đã chạy (tái sinh `js/data/index-light.js` theo yêu cầu task); `node scripts/check-owned.js tasks/T4040-auto-quiz-jpa.md` → `check-owned: OK`. `node scripts/validate.js` trong worktree chung còn 1 lỗi **không thuộc file này**: `labs-thread-test.js` (file debug untracked, không khai báo trong `js/core/data-manifest.js`) do agent khác để lại. Trong bản copy tạm không có file đó, validate in `OK — không có lỗi.` Không commit/không branch/không sửa file khác ngoài file sở hữu và artifact `index-light.js` do script sinh.
Reviewed-by: kilo (T4040R)
