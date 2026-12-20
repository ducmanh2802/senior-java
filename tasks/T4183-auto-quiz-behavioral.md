# T4183 — 10 câu trắc nghiệm (behavioral) vào quiz-gaps.js

Status: DONE
Agent: kilo
Owns: `js/data/quiz-gaps.js`
After: T4155

Thêm **10 câu trắc nghiệm** vào `js/data/quiz-gaps.js` (topic `behavioral`; id `qz-behavioral-NNN` nối tiếp số lớn nhất của topic trong mọi file quiz: `grep -ho "qz-behavioral-[0-9]*" js/data/quiz*.js | sort -V | tail -1`).

Chủ đề: tình huống hành vi: ưu tiên khi bị giao 3 việc gấp, nhận lỗi production do mình gây ra, phản hồi code review khó chịu, đàm phán deadline, onboard người mới — chọn cách xử lý thể hiện tư duy senior. Chỉ hỏi kiến thức chắc chắn đúng; khác với các câu qz-behavioral đã có.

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

Đã thêm 10 câu trắc nghiệm behavioral vào js/data/quiz-gaps.js, id qz-behavioral-120 đến qz-behavioral-129:
- 120 (mid): Đồng nghiệp lấy công lao ý tưởng của bạn
- 121 (mid): Ước lượng tính năng tích hợp API đối tác chưa từng dùng
- 122 (senior): Hotfix khẩn cấp, quản lý yêu cầu bypass review/test
- 123 (lead, multi): Hai senior tranh luận kiến trúc, kẹt tiến độ (chọn 2)
- 124 (senior): Đồng nghiệp bị stress nồng (burnout)
- 125 (senior): Lỗi production do API đối tác bên thứ ba
- 126 (lead, multi): Sai số báo cáo quý trước đã gửi quản lý cao cấp (chọn 2)
- 127 (mid): Tiếp quản module legacy không tài liệu, không test
- 128 (mid): Khách hàng phẫn nộ báo lỗi do dùng sai cách
- 129 (senior, multi): Làm thêm giờ cuối tuần nhiều tuần liên tiếp (chọn 2)

3 câu multi: true (1/4 của 10 câu). Đáp án đơn phân tán các vị trí 0,1,2,3. Tất cả góc tình huống mới, không trùng với qz-behavioral đã có (015-029, 115-119). validate.js → OK, check-owned → OK.
Reviewed-by: kilo (T4183R)
