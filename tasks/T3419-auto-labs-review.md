# T3419 — 2 lab code review (PR) vào labs-review.js

Status: DONE
Agent: kilo
Owns: `js/data/labs-review.js`
After: T3399

Đọc AGENTS.md mục 10 (Debug lab), **đọc kỹ bài mẫu `lab-review-001`** và HẾT các lab trong `js/data/labs-review.js` để không trùng tình huống. id `lab-review-NNN` nối tiếp số lớn nhất. Thêm **2 lab** (category `review`): người học đóng vai Senior review một pull request.

(1) **PR "Thêm cache Redis cho trang sản phẩm"**: @Cacheable trên method private / self-invocation, key thiếu tham số locale nên trả nhầm ngôn ngữ, cache entity JPA lazy (LazyInitializationException khi đọc từ cache), không TTL, không evict khi cập nhật giá, Jackson serialize vòng lặp. (2) **PR "Job đối soát cuối ngày bằng @Scheduled"**: chạy trên cả 3 pod (không ShedLock), findAll() 2 triệu dòng vào heap, transaction bao cả job 40 phút, so sánh BigDecimal bằng equals, LocalDateTime.now() không theo múi giờ Asia/Ho_Chi_Minh, nuốt exception chỉ log.info.

> Vòng 7 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

> **Không viết thêm** về các chủ đề đã có quá nhiều bài/câu: circuit breaker, idempotency key, Semaphore, structured concurrency, Redis distributed lock, token bucket rate limit, cache stampede. Nếu ý được giao trùng các chủ đề này, chọn góc khác hẳn và ghi vào Notes.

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
- Đã thêm 2 lab vào `js/data/labs-review.js` (id nối tiếp sau lab-review-007, file chỉ thêm dòng, không sửa mục cũ): `lab-review-008` — PR "Thêm cache Redis cho trang chi tiết sản phẩm" (5 blocker: @Cacheable private/self-invocation không hiệu lực, khoá thiếu locale, cache entity LAZY gây LazyInitializationException, Jackson serialize vòng lặp, không evict khi đổi giá; major: không TTL, không fallback khi Redis down) và `lab-review-009` — PR "Job đối soát cuối ngày bằng @Scheduled" (3 blocker: chạy trùng 3 pod không ShedLock, transaction bao cả job 40 phút, findAll() 2 triệu dòng vào heap; major: BigDecimal.equals lệch scale, mốc thời gian không theo Asia/Ho_Chi_Minh, nuốt exception chỉ log.info). Mỗi lab: artifact PR + 3 file code có lỗi đánh dấu `// line N`, bảng vấn đề theo mức độ, bản sửa ≤30 dòng trong fence ```java, test cần thêm, cách viết comment review, rubric 7 ý, giải thích thuật ngữ từ đầu cho người mới.
- Đã đọc hết 7 lab review cũ (001–007): không trùng tình huống (chuyển tiền, VNPAY, migration, JWT, xuất CSV, Dockerfile/K8s, flash sale); không viết thêm về circuit breaker, idempotency key, Semaphore, structured concurrency, Redis distributed lock, token bucket, cache stampede.
- Kiểm tra: `node --check js/data/labs-review.js` OK; `node scripts/build-light-index.js` đã chạy; `node scripts/validate.js` → `OK — không có lỗi.` (Debug lab: review 9 bài). Cảnh báo còn lại (related-index/search-index cũ) nằm ngoài file sở hữu nên không sửa. Không commit.
Reviewed-by: kilo (T3419R)
