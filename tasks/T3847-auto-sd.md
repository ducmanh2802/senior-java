# T3847 — System design: 2 đề mới vào sd-problems.js

Status: DONE
Agent: kilo
Owns: `js/data/sd-problems.js`
After: T3797

Thêm **2 đề system design mới** vào `js/data/sd-problems.js` (id `sd-NNN` nối tiếp đề cuối). **Đọc kỹ 2–3 đề có sẵn** và giữ đúng schema (id, title, kind, level, prompt, phases, rubric, reference, followups, related) cùng độ sâu: yêu cầu chức năng/phi chức năng, ước lượng tải có phép tính, API, data model, kiến trúc (~~~seq cho luồng chính), deep dive điểm khó, trade-off, sự cố hay gặp. Đọc danh sách tiêu đề đề cũ để **không trùng**.

Đề: (1) **Hệ thống trả góp / BNPL**: duyệt hạn mức trong 3 giây, lịch trả nợ, nhắc nợ, phạt trễ hạn, đối soát với đối tác bán hàng. (2) **Hệ thống eKYC mở tài khoản online**: chụp CCCD + selfie, đọc chip NFC, hàng đợi duyệt thủ công, lưu ảnh an toàn, 50.000 hồ sơ/ngày.

> Vòng 10 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

> **Đã bão hoà, KHÔNG viết thêm câu về:** circuit breaker, idempotency key (cơ bản), Semaphore, structured concurrency, Redis distributed lock, token bucket rate limit (ở mức giải thích; riêng bài live-coding cài đặt thì được), cache stampede, phân trang keyset/OFFSET, bật virtual threads (spring.threads.virtual.enabled, pinning cơ bản), 4 golden signals. Nếu ý được giao trùng các chủ đề này, chọn góc khác hẳn và ghi vào Notes.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x và 4.x (ghi rõ phiên bản khi khác nhau), Hibernate 6/7, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/sd-problems.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes

- Đã thêm 2 đề vào cuối `js/data/sd-problems.js` (đếm bằng node: 117 đề trước, 119 đề sau; diff chỉ thêm dòng, không sửa/xóa mục cũ): **sd-116** "BNPL khi kỳ đầu vỡ: retry auto-debit theo ngày lương, cam kết trả nợ và cơ cấu lại lịch có kiểm soát" và **sd-117** "eKYC mở tài khoản: một người nhiều hồ sơ — khôi phục phiên bỏ dở và chống mở trùng khi nộp song song". Mỗi đề đủ schema cũ (id, title, kind, level, prompt, 5 phases tổng 45 phút, rubric 10 ý, reference có giải thích thuật ngữ, phép tính ước lượng, mô hình dữ liệu SQL, kiến trúc ~~~text + ~~~seq, race, đối soát, failure modes, giám sát, ví dụ đời thực, trả lời mẫu phỏng vấn, Senior tip, followups, related).
- Lý do chọn góc này: BNPL/eKYC ở mức tổng quan và đúng nguyên văn đề đã có rất nhiều vòng (sd-043, sd-044, sd-055, sd-056, sd-068, sd-069, sd-080, sd-081, sd-094, sd-095, sd-112, sd-113), còn các góc sâu đã có sd-104 (tất toán trước hạn), sd-106 (đổi trả hoàn tiền), sd-105 (vòng đời/xóa dữ liệu sinh trắc), sd-107 (chống tiêm giả mạo). Hai góc trên chưa có: thu hồi khi vỡ kỳ đầu (phân loại mã lỗi ngân hàng, retry theo ngày lương, promise-to-pay, cơ cấu lại lịch một lần có điều kiện, race trả tay trùng retry) và vòng đời phiên eKYC trước quyết định (tách session/application/identity, khôi phục khi đổi thiết bị, khóa giữ chỗ một người một hồ sơ bằng partial unique index trên HMAC số CCCD từ chip NFC, đối chiếu 1:N chỉ làm tín hiệu nghi vấn).
- Nghiệm thu: `node --check js/data/sd-problems.js` OK; đã chạy `node scripts/build-light-index.js` (sinh lại `js/data/index-light.js` theo quy trình, diff chỉ thêm dòng); `node scripts/validate.js` in `OK — không có lỗi.` (còn 3 cảnh báo cũ không thuộc task này: path.js thiếu 41 bài học, related-index.js và search-index.js đã cũ); `node scripts/check-owned.js tasks/T3847-auto-sd.md` in `check-owned: OK`. Không commit, không sửa file nào ngoài file sở hữu và file index sinh tự động.
Reviewed-by: kilo (T3847R)
