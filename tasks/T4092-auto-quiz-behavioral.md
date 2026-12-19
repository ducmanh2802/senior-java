# T4092 — 10 câu trắc nghiệm (behavioral) vào quiz-gaps.js

Status: DONE
Agent: kilo
Owns: `js/data/quiz-gaps.js`
After: T4065

Thêm **10 câu trắc nghiệm** vào `js/data/quiz-gaps.js` (topic `behavioral`; id `qz-behavioral-NNN` nối tiếp số lớn nhất của topic trong mọi file quiz: `grep -ho "qz-behavioral-[0-9]*" js/data/quiz*.js | sort -V | tail -1`).

Chủ đề: tình huống hành vi: ưu tiên khi bị giao 3 việc gấp, nhận lỗi production do mình gây ra, phản hồi code review khó chịu, đàm phán deadline, onboard người mới — chọn cách xử lý thể hiện tư duy senior. Chỉ hỏi kiến thức chắc chắn đúng; khác với các câu qz-behavioral đã có.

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
`node --check js/data/quiz-gaps.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes
Đã thêm 10 câu trắc nghiệm behavioral: qz-behavioral-110 đến qz-behavioral-119.
- 110: ưu tiên 3 việc gấp (sự cố production, khách hàng lớn, báo cáo hội đồng)
- 111: nhận lỗi production do cấu hình sai (connection pool), postmortem, systemic fix
- 112 (multi): phản hồi code review khó chịu — tách cảm xúc, xử lý kỹ thuật, đề xuất convention
- 113: đàm phán deadline với manager — báo sớm, trade-off 3 lựa chọn (lùi, MVP, mock)
- 114: onboard junior — chuẩn bị môi trường, daily sync, task nhỏ có ý nghĩa, kỳ vọng rõ
- 115 (multi): tech lead xử lý technical debt — reserve 25% capacity + spike có số liệu
- 116: quyết định kiến trúc cũ (shared DB) gây deadlock — nêu số liệu, không đổ lỗi, strangler fig
- 117: review PR code chất lượng thấp — comment cụ thể blocking/non-blocking, gợi ý tên method
- 118 (multi): incident commander P1 — mitigation first + communication cadence 15 phút
- 119: báo trễ deadline cho team phụ thuộc — báo sớm, ngày mới, nguyên nhân, API mock unblock
Tất cả explain giải thích đúng/sai từng phương án, không dùng backtick/${, tiếng Việt có dấu đầy đủ.
node --check, validate.js pass (lỗi lessons-banking.js/path.js là pre-existing).
Reviewed-by: kilo (T4092R)
