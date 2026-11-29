# T2948 — System design: 2 đề mới vào sd-problems.js

Status: DONE
Agent: kilo
Owns: `js/data/sd-problems.js`
After: T2911

Thêm **2 đề system design mới** vào `js/data/sd-problems.js` (id `sd-NNN` nối tiếp đề cuối). **Đọc kỹ 2–3 đề có sẵn** và giữ đúng schema (id, title, kind, level, prompt, phases, rubric, reference, followups, related) cùng độ sâu: yêu cầu chức năng/phi chức năng, ước lượng tải có phép tính, API, data model, kiến trúc (~~~seq cho luồng chính), deep dive điểm khó, trade-off, sự cố hay gặp. Đọc danh sách tiêu đề đề cũ để **không trùng**.

Đề: (1) **Hệ thống trả góp / BNPL**: duyệt hạn mức trong 3 giây, lịch trả nợ, nhắc nợ, phạt trễ hạn, đối soát với đối tác bán hàng. (2) **Hệ thống eKYC mở tài khoản online**: chụp CCCD + selfie, đọc chip NFC, hàng đợi duyệt thủ công, lưu ảnh an toàn, 50.000 hồ sơ/ngày.

> Vòng 5 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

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
Đã thêm 2 đề mới:
- **sd-072**: "Hệ thống BNPL (mua ngay trả sau) từ góc nhìn Merchant & Platform: thanh toán hàng loạt, rủi ro chia sẻ, đối soát đa ngân hàng, tuân thủ pháp lý" — góc nhìn platform orchestration đa ngân hàng (routing engine, bank adapter pattern, settlement T+2 batch, reconciliation đa ngân hàng, dispute/refund, tuân thủ pháp lý), khác với sd-043 (góc nhìn consumer BNPL: duyệt hạn mức, lịch trả nợ, nhắc nợ, phạt).
- **sd-073**: "Hệ thống eKYC tự động hóa: OCR + Face Match + Document Forensics + Video KYC fallback, AML/PEP screening, decision engine" — góc nhìn auto-decision pipeline (document forensics ELA/screen/print detection, face match + passive/active liveness, AML/PEP fuzzy matching, decision engine rule+ML ensemble, video KYC safety net, model monitoring PSI/shadow mode), khác với sd-044 (góc nhìn customer-facing flow: chụp ảnh, hàng đợi duyệt thủ công, lưu ảnh an toàn).

`node --check js/data/sd-problems.js` → OK (cú pháp hợp lệ). `node scripts/validate.js` → OK cho sd-problems.js (các lỗi khác là file sẵn có như lessons-jpa.js, labs-thread.js... không thuộc phạm vi task này). `node scripts/build-light-index.js` thất bại do lỗi sẵn có trong lessons-jpa.js (SyntaxError: Unexpected token ']') — không liên quan đến sd-problems.js.
Reviewed-by: kilo (T2948R)
