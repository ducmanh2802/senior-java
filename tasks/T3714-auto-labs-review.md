# T3714 — 2 lab code review (PR) vào labs-review.js

Status: DONE
Agent: kilo
Owns: `js/data/labs-review.js`
After: T3419

Đọc AGENTS.md mục 10 (Debug lab), **đọc kỹ bài mẫu `lab-review-001`** và HẾT các lab trong `js/data/labs-review.js` để không trùng tình huống. id `lab-review-NNN` nối tiếp số lớn nhất. Thêm **2 lab** (category `review`): người học đóng vai Senior review một pull request.

(1) **PR "Thêm cache Redis cho trang sản phẩm"**: @Cacheable trên method private / self-invocation, key thiếu tham số locale nên trả nhầm ngôn ngữ, cache entity JPA lazy (LazyInitializationException khi đọc từ cache), không TTL, không evict khi cập nhật giá, Jackson serialize vòng lặp. (2) **PR "Job đối soát cuối ngày bằng @Scheduled"**: chạy trên cả 3 pod (không ShedLock), findAll() 2 triệu dòng vào heap, transaction bao cả job 40 phút, so sánh BigDecimal bằng equals, LocalDateTime.now() không theo múi giờ Asia/Ho_Chi_Minh, nuốt exception chỉ log.info.

> Vòng 8 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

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

- Đã thêm 2 lab vào `js/data/labs-review.js` (số lab review: 9 → 11, chỉ thêm mới, không sửa lab cũ): `lab-review-010` (PR cache Redis phí vận chuyển theo hạng khách, PR-7312) và `lab-review-011` (PR job nhắc nợ hoá đơn @Scheduled + @Async, PR-7325). Mỗi lab: 3 blocker + 3 major + 2–3 minor, rubric 7 ý, hints 3, answer có bảng mức độ, bản sửa java ≤ 30 dòng (29 và 22 dòng), test cần thêm, mẫu comment review, Senior tip.
- Góc chọn ở vòng 8 (tránh trùng `lab-review-008`/`009` đã có): lab-010 không lặp self-invocation/locale/entity LAZY/Jackson vòng lặp của 008 mà đào sâu rò rỉ cá nhân hoá theo hạng khách + voucher, serializer Object.class chỉ nổ ở cache hit, xoá cache trước commit (race nạp lại giá cũ), clear toàn cache và key theo cân nặng thô bùng nổ; lab-011 không lặp chạy trùng 3 pod/findAll/transaction 40 phút/BigDecimal/múi giờ của 009 mà đào sâu @Async làm ShedLock nhả sớm + lockAtMostFor ngắn, watermark in-memory đẩy trước khi gửi làm mất cửa sổ, gửi email trong transaction không rollback được, catch ngoài vòng lặp, thiếu timeout SMTP, scheduler pool=1 bị job dọn file giữ chỗ, thiếu lọc status hoá đơn.
- Đã chạy: `node --check js/data/labs-review.js` OK; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` (còn 3 cảnh báo có sẵn về related/search index cũ và lesson ngoài PATH, không thuộc file sở hữu); `node scripts/check-owned.js tasks/T3714-auto-labs-review.md` → `check-owned: OK`. Không commit.
Reviewed-by: kilo (T3714R)
