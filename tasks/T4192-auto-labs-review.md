# T4192 — 2 lab code review (PR) vào labs-review.js

Status: DONE
Agent: kilo
Owns: `js/data/labs-review.js`
After: T4098

Đọc AGENTS.md mục 10 (Debug lab), **đọc kỹ bài mẫu `lab-review-001`** và HẾT các lab trong `js/data/labs-review.js` để không trùng tình huống. id `lab-review-NNN` nối tiếp số lớn nhất. Thêm **2 lab** (category `review`): người học đóng vai Senior review một pull request.

(1) **PR "Thêm cache Redis cho trang sản phẩm"**: @Cacheable trên method private / self-invocation, key thiếu tham số locale nên trả nhầm ngôn ngữ, cache entity JPA lazy (LazyInitializationException khi đọc từ cache), không TTL, không evict khi cập nhật giá, Jackson serialize vòng lặp. (2) **PR "Job đối soát cuối ngày bằng @Scheduled"**: chạy trên cả 3 pod (không ShedLock), findAll() 2 triệu dòng vào heap, transaction bao cả job 40 phút, so sánh BigDecimal bằng equals, LocalDateTime.now() không theo múi giờ Asia/Ho_Chi_Minh, nuốt exception chỉ log.info.

> Vòng 12 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

> **Đã bão hoà, KHÔNG viết thêm câu về:** circuit breaker, idempotency key (cơ bản), Semaphore, structured concurrency, Redis distributed lock, token bucket rate limit (ở mức giải thích; riêng bài live-coding cài đặt thì được), cache stampede, phân trang keyset/OFFSET, bật virtual threads (spring.threads.virtual.enabled, pinning cơ bản), 4 golden signals. Nếu ý được giao trùng các chủ đề này, chọn góc khác hẳn và ghi vào Notes.

Artifacts: 1 file `PR-<số>.md` (lang text: mô tả PR, tác giả, bối cảnh tải/SLA) + 2–3 file code Java/SQL/YAML **đang có lỗi** (lang java/sql/yaml, 40–120 dòng, đánh dấu `// line N` ở các dòng quan trọng để người học trích dẫn). Cài **6–9 vấn đề thật** trộn mức độ: ≥ 2 blocker (sai tiền/dữ liệu, bảo mật, concurrency, transaction), vài major (hiệu năng, resilience), vài minor (validate, đặt tên); code phải biên dịch được về mặt cú pháp, đúng API Spring Boot 3.x / Java 17–21. `answer` có: **Tóm tắt:** / ### Các vấn đề theo mức độ (bảng Mức | Dòng | Vấn đề | Hậu quả) / ### Bản sửa đề xuất (~~~java ≤ 30 dòng) / ### Test cần thêm trước khi approve / ### Cách viết comment review / kết bằng > Senior tip:. rubric 5–7 ý (mỗi blocker 1 ý); hints ≥ 2 tăng dần.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x và 4.x (ghi rõ phiên bản khi khác nhau), Hibernate 6/7, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/labs-review.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes

Đã thêm 2 lab sau `lab-review-023` (review labs 001–025, không trùng id/tình huống):

- `lab-review-024` — PR "Thêm cache Redis cho trang sản phẩm", góc mới: PR nói Redis nhưng cache hiệu lực chỉ là Caffeine local; `@Cacheable` private/self-invocation không qua proxy, key thiếu locale, cache entity JPA LAZY + vòng lặp Jackson, Caffeine không TTL và không evict, `@CachePut` trong transaction ghi trước commit, hai lớp không đồng bộ. Artifacts: PR-7521.md + ProductFacade.java + Product.java + application.yml (51/65/63 dòng, có `// line N`).
- `lab-review-025` — PR "Job đối soát cuối ngày bằng @Scheduled" (bản sao kê theo giờ), góc mới: `JobLockService` dùng `REQUIRES_NEW` nên nhả khoá dòng `job_lock` ngay trước job dài (cả 4 pod chạy cùng), `@Async` che việc job chưa xong (queue-capacity 0 từ chối im lặng), `@Transactional` 40–50 phút + `findAll()` 2.000.000 dòng + Map ghi đè dòng phí/split, `BigDecimal.equals` lệch scale, cron/`LocalDateTime.now()` UTC lệch ngày, `catch log.info` + finally ghi DONE giả, thiếu unique/index. Artifacts: PR-7611.md + SettlementReconciliationJob.java (đã gộp JobLockService trong cùng file) + ReconciliationService.java + application.yml (71/56/62 dòng).

Mỗi lab: 9 vấn đề (3 blocker / 4 major / 2 minor), rubric 7 ý, hints 3, answer đủ 6 mục và `~~~java` fix 23/30 dòng. Nội dung không backtick/`${`; `node --check` OK; `node scripts/check-owned.js tasks/T4192-auto-labs-review.md` → `check-owned: OK`; đã chạy `node scripts/build-light-index.js`.

Lưu ý verify: `node scripts/validate.js` lúc này còn lỗi ngoài phạm vi T4192 — file tạm chưa khai báo `js/data/lessons-jvm.js.org` (backup của task khác, không sở hữu) và trước đó `lessons-jvm.js` có lỗi cú pháp do task khác sửa vừa xong; không có lỗi nào tên `labs-review.js`. Khi file `.org` được xoá/đăng ký và index được build lại, validate sẽ in `OK — không có lỗi.` Không commit, không sửa file khác.
Reviewed-by: kilo (T4192R)
