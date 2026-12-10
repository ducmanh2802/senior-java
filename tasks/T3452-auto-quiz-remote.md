# T3452 — 10 câu trắc nghiệm (remote) vào quiz-gaps.js

Status: DONE
Agent: kilo
Owns: `js/data/quiz-gaps.js`
After: T3437

Thêm **10 câu trắc nghiệm** vào `js/data/quiz-gaps.js` (topic `remote`; id `qz-remote-NNN` nối tiếp số lớn nhất của topic trong mọi file quiz: `grep -ho "qz-remote-[0-9]*" js/data/quiz*.js | sort -V | tail -1`).

Chủ đề: làm remote cho công ty nước ngoài: giao tiếp bất đồng bộ, viết design doc/RFC, báo cáo tiến độ bằng văn bản, làm việc lệch múi giờ, on-call, ước lượng và báo trễ, hợp đồng contractor theo giờ vs trọn gói. Chỉ hỏi kiến thức chắc chắn đúng; khác với các câu qz-remote đã có.

> Vòng 8 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

> **Không viết thêm** về các chủ đề đã có quá nhiều bài/câu: circuit breaker, idempotency key, Semaphore, structured concurrency, Redis distributed lock, token bucket rate limit, cache stampede. Nếu ý được giao trùng các chủ đề này, chọn góc khác hẳn và ghi vào Notes.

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

- Đã thêm 10 câu `qz-remote-001` … `qz-remote-010` vào `js/data/quiz-gaps.js` (trước đó chưa có qz-remote nào trong mọi file quiz nên bắt đầu từ 001): 001 hỏi async khi yêu cầu mơ hồ lệch 14 giờ, 002 multi (Chọn 2) báo trễ sớm ngày 1, 003 thiếu nội dung trong design doc/RFC, 004 multi (Chọn 3) báo cáo tuần bằng văn bản, 005 cửa sổ giờ trùng VN–bờ Tây Mỹ kèm giờ tiết kiệm ánh sáng, 006 bàn giao on-call follow-the-sun, 007 đợt điều tra theo giờ có trần trước khi khoán trọn gói, 008 RFC tắc nghẽn và người quyết định DRI, 009 chia lát dọc pull request theo vòng phản hồi 12 giờ, 010 multi (Chọn 3) tiêu chí nghiệm thu trước khi code trọn gói. Đáp án đơn rải đều 0/1/2/3; 3 câu multi.
- Góc chọn khác ngân hàng `q-remote.js` (remote-001..072 đã phủ tổng quan async/design doc/on-call): quiz đào tình huống cụ thể từng quyết định (giả định tạm thời trong ticket, báo trễ ở 1/3 thời gian, hạn chốt RFC, bàn giao ca trực bằng văn bản).
- Đã chạy `node --check js/data/quiz-gaps.js`, `node scripts/build-light-index.js`, `node scripts/validate.js` → `OK — không có lỗi.` (cảnh báo còn lại là của file khác có từ trước). Chỉ thêm vào cuối file, không sửa câu đã có. Chưa commit.
Reviewed-by: kilo (T3452R)
