# T3762 — 10 câu trắc nghiệm (remote) vào quiz-gaps.js

Status: DONE
Agent: kilo
Owns: `js/data/quiz-gaps.js`
After: T3741

Thêm **10 câu trắc nghiệm** vào `js/data/quiz-gaps.js` (topic `remote`; id `qz-remote-NNN` nối tiếp số lớn nhất của topic trong mọi file quiz: `grep -ho "qz-remote-[0-9]*" js/data/quiz*.js | sort -V | tail -1`).

Chủ đề: làm remote cho công ty nước ngoài: giao tiếp bất đồng bộ, viết design doc/RFC, báo cáo tiến độ bằng văn bản, làm việc lệch múi giờ, on-call, ước lượng và báo trễ, hợp đồng contractor theo giờ vs trọn gói. Chỉ hỏi kiến thức chắc chắn đúng; khác với các câu qz-remote đã có.

> Vòng 9 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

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
`node --check js/data/quiz-gaps.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes

- Đã thêm 10 câu `qz-remote-011` đến `qz-remote-020` vào `js/data/quiz-gaps.js` (topic `remote`, nối tiếp 001–010 đã có; đếm id trước/sau: 10 → 20, không mất mục nào).
- Góc mới so với vòng trước (đã đọc 001–010): 011 leo thang từ async sang sync khi luồng bình luận tắc; 012 rollout/rollback/backfill/feature flag trong RFC; 013 ước lượng bằng spike + khoảng + giả định (multi); 014 on-call ack/runbook/leo thang 15–30 phút đầu; 015 bàn giao cuối ca cho hàng việc qua múi giờ; 016 minh bạch giờ contractor theo tuần + trần giờ (multi); 017 scope creep/change order cho khoán trọn gói; 018 tính capacity theo lịch nghỉ lễ đa quốc gia (Tết); 019 tiếp thu phản hồi RFC bằng bảng đối chiếu phiên bản (multi); 020 chọn khoán trọn gói vs theo giờ theo mức rõ ràng của phạm vi.
- Phân bố: 3 multi (013, 016, 019), đáp án đơn rải đều 0/1/2/3; level 2 mid, 6 senior, 2 lead.
- Đã chạy `node --check js/data/quiz-gaps.js`, `node scripts/build-light-index.js`, `node scripts/validate.js` → `OK — không có lỗi.` (còn cảnh báo cũ của file khác: frontend-047/048/049 ngắn, path.js, related/search index — không thuộc task này). Không commit.
Reviewed-by: kilo (T3762R)
