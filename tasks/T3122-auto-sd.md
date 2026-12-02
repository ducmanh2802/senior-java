# T3122 — System design: 2 đề mới vào sd-problems.js

Status: DONE
Agent: kilo
Owns: `js/data/sd-problems.js`
After: T3090

Thêm **2 đề system design mới** vào `js/data/sd-problems.js` (id `sd-NNN` nối tiếp đề cuối). **Đọc kỹ 2–3 đề có sẵn** và giữ đúng schema (id, title, kind, level, prompt, phases, rubric, reference, followups, related) cùng độ sâu: yêu cầu chức năng/phi chức năng, ước lượng tải có phép tính, API, data model, kiến trúc (~~~seq cho luồng chính), deep dive điểm khó, trade-off, sự cố hay gặp. Đọc danh sách tiêu đề đề cũ để **không trùng**.

Đề: (1) **Hệ thống trả góp / BNPL**: duyệt hạn mức trong 3 giây, lịch trả nợ, nhắc nợ, phạt trễ hạn, đối soát với đối tác bán hàng. (2) **Hệ thống eKYC mở tài khoản online**: chụp CCCD + selfie, đọc chip NFC, hàng đợi duyệt thủ công, lưu ảnh an toàn, 50.000 hồ sơ/ngày.

> Vòng 7 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/sd-problems.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes
- Đã thêm 2 đề mới (id nối tiếp, tổng sd 95 -> 97):
  - `sd-094` — Hệ thống trả góp / BNPL (duyệt hạn mức 3 giây, lịch trả nợ, nhắc nợ, phạt trễ, đối soát merchant). Góc chưa có trong file: tách decision tín dụng khỏi ghi ledger, CIC timeout 800ms + fallback điểm nội bộ, job phạt idempotent theo (plan, kỳ, ngày), recon merchant net = gross - fee.
  - `sd-095` — Hệ thống eKYC mở tài khoản online (CCCD + selfie, chip NFC, hàng đợi duyệt thủ công, lưu ảnh an toàn). Góc chưa có: presigned URL upload thẳng S3, queue + worker OCR/NFC(PKI)/liveness/face match 1:1 + dedup 1:N (ANN), mã hoá KMS + bucket private + audit WORM, manual queue priority (điểm nghẽn là người).
- Mỗi đề đủ 5 phases, 10 rubric, 5 followups, reference ~8.8k ký tự, có ~~~seq/~~~text/~~~sql, bảng trade-off, failure modes, ví dụ đời thực, trả lời mẫu, Senior tip. Không backtick, không `${` trong template literal.
- `node --check js/data/sd-problems.js` OK; `node scripts/build-light-index.js` OK; `node scripts/validate.js` KHÔNG còn lỗi liên quan sd-problems.
- LƯU Ý: validate còn 2 lỗi CÓ SẴN ở `js/data/quiz-spring.js` (qz-api-079, qz-api-080 — inline code lồng { }), thuộc task T12/T3128, KHÔNG phải file tôi sở hữu nên tôi không sửa (luật 3). Cần integrator/T12 xử lý để validate OK hoàn toàn.
- Không commit.
Reviewed-by: kilo (T3122R)
