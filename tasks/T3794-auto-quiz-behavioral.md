# T3794 — 10 câu trắc nghiệm (behavioral) vào quiz-gaps.js

Status: DONE
Agent: kilo
Owns: `js/data/quiz-gaps.js`
After: T3762

Thêm **10 câu trắc nghiệm** vào `js/data/quiz-gaps.js` (topic `behavioral`; id `qz-behavioral-NNN` nối tiếp số lớn nhất của topic trong mọi file quiz: `grep -ho "qz-behavioral-[0-9]*" js/data/quiz*.js | sort -V | tail -1`).

Chủ đề: tình huống hành vi: ưu tiên khi bị giao 3 việc gấp, nhận lỗi production do mình gây ra, phản hồi code review khó chịu, đàm phán deadline, onboard người mới — chọn cách xử lý thể hiện tư duy senior. Chỉ hỏi kiến thức chắc chắn đúng; khác với các câu qz-behavioral đã có.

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
- Đã thêm 10 câu `qz-behavioral-080` … `qz-behavioral-089` vào `js/data/quiz-gaps.js` (nối tiếp 079, tổng behavioral trong file gaps: 65 → 75), gồm 3 câu `multi: true` (082, 086, 089 — Chọn 2), đáp án đơn rải đều 0/1/2/3.
- Góc mới chưa trùng các câu behavioral sẵn có (đã đọc 001–079): 080 việc gấp bị chặn bởi người duyệt thì chạy song song; 081 bug tính tiền trùng gây sai dữ liệu cần đối soát/hoàn tiền chứ không chỉ sửa code; 082 reviewer ghost trước release (nhắc kèm mốc giờ + reviewer thay); 083 junior im lặng không dám hỏi; 084 tắt feature flag thu hồi nhanh thay vì deploy sửa lên 100%; 085 đàm phán deadline bằng bảng phương án/MVP; 086 chỉ huy sự cố P1 và tách vai trò truyền thông; 087 đồng nghiệp khuyên giấu bug cuối tuần; 088 việc gấp thiếu thông tin/quyền truy cập (giả định tạm + mốc báo chặn); 089 onboard từ xa khác múi giờ chưa có máy/quyền truy cập.
- Các chủ đề bão hoà được giao trong task (circuit breaker, idempotency key cơ bản, Semaphore, structured concurrency, Redis distributed lock, token bucket, cache stampede, keyset/OFFSET, virtual threads bật/pinning, 4 golden signals) không liên quan trực tiếp tới behavioral nên không viết thêm; thay vào đó chọn các góc tình huống sâu hơn kể trên.
- Kiểm tra: `node --check js/data/quiz-gaps.js` OK; `node scripts/build-light-index.js` đã chạy; `node scripts/validate.js` → `OK — không có lỗi.` (cảnh báo cũ về frontend-047..049, path.js, related/search-index cũ vẫn còn, không thuộc phạm vi task); `node scripts/check-owned.js tasks/T3794-auto-quiz-behavioral.md` → `check-owned: OK`. Không commit.
Reviewed-by: kilo (T3794R)
