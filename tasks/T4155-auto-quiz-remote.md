# T4155 — 10 câu trắc nghiệm (remote) vào quiz-gaps.js

Status: DONE
Agent: kilo
Owns: `js/data/quiz-gaps.js`
After: T4126

Thêm **10 câu trắc nghiệm** vào `js/data/quiz-gaps.js` (topic `remote`; id `qz-remote-NNN` nối tiếp số lớn nhất của topic trong mọi file quiz: `grep -ho "qz-remote-[0-9]*" js/data/quiz*.js | sort -V | tail -1`).

Chủ đề: làm remote cho công ty nước ngoài: giao tiếp bất đồng bộ, viết design doc/RFC, báo cáo tiến độ bằng văn bản, làm việc lệch múi giờ, on-call, ước lượng và báo trễ, hợp đồng contractor theo giờ vs trọn gói. Chỉ hỏi kiến thức chắc chắn đúng; khác với các câu qz-remote đã có.

> Vòng 12 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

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

Đã thêm 10 câu trắc nghiệm topic `remote`: qz-remote-051 đến qz-remote-060 (id nối tiếp qz-remote-050, lớn nhất trước đó). 2 câu `multi: true` (qz-remote-055, qz-remote-060), đáp án đúng rải đều vị trí, `explain` giải thích đúng và sai từng phương án. Các góc chưa có trong file: hỏi trong kênh công khai thay vì DM (051), ghi chốt quyết định sau cuộc gọi sync vào ticket/ADR (052), kỳ vọng phản hồi async + quyền ngắt kết nối (053), báo trễ cho khách kèm bằng chứng và phương án (054), nội dung SOW/hợp đồng contractor (055), fire drill runbook bằng người không viết (056), báo cáo bị chặn cụ thể (057), lưu runbook bên ngoài hệ thống bị lỗi (058), tránh triển khai vào ngày nghỉ lễ (059), niềm tin freelancer: báo cáo kèm bằng chứng, hóa đơn, change order (060). `node --check`, `build-light-index`, `validate.js` → OK; `check-owned` → OK.
Reviewed-by: kilo (T4155R)
