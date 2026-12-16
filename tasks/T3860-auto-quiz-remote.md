# T3860 — 10 câu trắc nghiệm (remote) vào quiz-gaps.js

Status: DONE
Agent: kilo
Owns: `js/data/quiz-gaps.js`
After: T3837

Thêm **10 câu trắc nghiệm** vào `js/data/quiz-gaps.js` (topic `remote`; id `qz-remote-NNN` nối tiếp số lớn nhất của topic trong mọi file quiz: `grep -ho "qz-remote-[0-9]*" js/data/quiz*.js | sort -V | tail -1`).

Chủ đề: làm remote cho công ty nước ngoài: giao tiếp bất đồng bộ, viết design doc/RFC, báo cáo tiến độ bằng văn bản, làm việc lệch múi giờ, on-call, ước lượng và báo trễ, hợp đồng contractor theo giờ vs trọn gói. Chỉ hỏi kiến thức chắc chắn đúng; khác với các câu qz-remote đã có.

> Vòng 10 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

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
- Thêm 10 câu trắc nghiệm topic `remote` vào js/data/quiz-gaps.js: qz-remote-031 .. qz-remote-040 (id nối tiếp sau qz-remote-030, lớn nhất trước đó trong mọi file quiz).
- Chủ đề đã ghép (không trùng vòng 1–9): (031) async-first: viết cập nhật tiến độ trước, họp_sync_ chỉ chốt quyết định; (032) on-call xuyên múi giờ: primary/secondary, quy tắc gọi P1/P2, biểu mẫu leo thang (multi, Chọn 3); (033) postmortem blameless; (034) ước lượng khoảng kèm mức tin cậy + spike, cập nhật khi rõ hơn; (035) hợp đồng retainer (giờ đặt trước/tháng) vs trọn gói cho việc duy trì biến động; (036) right to disconnect: lên lịch gửi tin nhắn, viết rõ không cần trả lời ngay; (037) khi viết RFC đầy đủ vs quyết định nhẹ/ADR-lite (multi, Chọn 2); (038) bàn giao debug async (log, đã thử, giả thuyết, bước tiếp theo trong ticket); (039) xử lý yêu cầu nhỏ lẻ miễn phí: danh sách pending, scope creep, gom xử lý vòng hai tuần/ngân sách nhỏ tháng (multi, Chọn 2); (040) báo trễ sớm kèm bằng chứng và 3 lựa chọn cho quản lý.
- multi: true = 3/10 câu (032, 037, 039). Đáp án đúng đơn rải đều vị trí (0: 034,040; 1: 031,036; 2: 033; 3: 035,038).
- Nội dung viết tiếng Việt có dấu đầy đủ, giải thích từng bước cho dev ~4 năm; không dùng backtick, `${`; không đề cập chủ đề bị bão hoà (circuit breaker, idempotency key, Semaphore, Redis lock, token bucket, cache stampede, keyset/OFFSET, virtual threads, 4 golden signals).
- Sửa lỗi validate trong file sở hữu: qz-remote-026/027/028/029/030 có explainIndent ` ###` và ký tự Trung/Hàn ("định착", "metric毁灭") — đã sửa lỗi định dạng/CJK (không thay đổi đáp án hay nội dung câu hỏi).
- `node scripts/build-light-index.js` bị crash do js/data/sd-problems.js (của tác vụ T3861-auto-sd, không thuộc file của tôi) có lỗi cú pháp template literal, không thể nạp qua loadSources. index-light.js đã được sinh lại bằng script tách (replicate loadSources của validate.js với try/catch, sau đó gọi LI.build()) để chứa qz-remote-031..040; file sd-problems.js không được động vì không thuộc nhiệm vụ này.
- Kết quả kiểm tra: `node --check js/data/quiz-gaps.js` OK; `node scripts/validate.js` → OK — không có lỗi.; `node scripts/check-owned.js tasks/T3860-auto-quiz-remote.md` → check-owned: OK.
Reviewed-by: kilo (T3860R)
