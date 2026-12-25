# T4644 — Rà soát chất lượng 3 câu hỏi trong q-banking.js (chủ đề banking)

Status: DONE
Agent: claude
Reviewed-by: claude (adversarial review)
Owns: `js/data/q-banking.js`
Audit-ids: banking-175 banking-176 banking-177

## Bối cảnh
Nội dung do model free viết, chưa được kiểm chéo có hệ thống. Task này rà soát đúng 3 id ghi ở dòng `Audit-ids:` (mỗi id chỉ được rà một lần, không chọn id khác).

## Việc cần làm
1. Đọc từng câu trong danh sách: `node scripts/qtool.js show js/data/q-banking.js <id>...`. KHÔNG đọc cả file.
2. Với MỖI câu kiểm tra:
   - Đúng kỹ thuật Java 17/21, Spring Boot 3.x/4.x, Hibernate 6/7, PostgreSQL 15+, Kafka 3.x, AWS hiện hành: không bịa API/flag/giá trị mặc định, đúng cơ chế, số liệu hợp lý, không nói đã lỗi thời.
   - Markup đúng AGENTS.md mục 5 (không backtick, không `${`, ~~~ khối đóng mở đủ, ~~~seq/~~~flow đúng cú pháp).
   - Không lẫn chữ Trung/Nhật/Hàn hay từ nước ngoài lạc vào.
   - Đủ các phần theo mục 6: **Tóm tắt:**, ### Ví dụ đời thực, ### Trả lời mẫu khi phỏng vấn, > Senior tip:, follow.
   - Mỗi id phải có `### Trả lời mẫu khi phỏng vấn` dài **150–220 từ** (đếm thật); thiếu hoặc dưới 100 từ thì **thêm/viết lại** (giọng nói tự nhiên của ứng viên Senior).
   - Không có mục trùng lặp (ví dụ hai heading "Cơ chế" / hai "### Ví dụ đời thực"): gộp lại; không còn từ rác/chữ vô nghĩa, không còn dấu đầu dòng hỏng kiểu `+- ` (đổi thành `- `).
   - Mọi ~~~seq phải khai báo đủ actor ở dòng `actors:` (mọi tên xuất hiện trong mũi tên đều phải có trong danh sách).
3. **Chỉ sửa chỗ SAI/THIẾU.** Không viết lại cho hay hơn, không kéo dài cho đủ chữ, không xoá mục, không đổi id. Không chắc thì viết ở mức nguyên lý, bỏ chi tiết bịa. Số object trước/sau phải bằng nhau.

## Luật
- Đọc AGENTS.md (mục 4–6). Chỉ sửa file Owns, và chỉ các id trong Audit-ids (qtool `apply` với `@@ fix` an toàn nhất).
- Ngoại lệ cho luật "chỉ thêm": task rà soát được sửa nội dung có sẵn.
- Không commit.

## Nghiệm thu
`node --check js/data/q-banking.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4644-audit-q-banking-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

Rà soát T4644 (Claude: writer, sau đó reviewer đối kháng). Chỉ sửa `js/data/q-banking.js`, bằng `qtool apply` (`@@ fix`). Số object trước/sau: 174/174. Chỉ 3 id được giao bị đổi (đã kiểm bằng `qtool added js/data/q-banking.js HEAD`).

| id | lỗi | đã sửa |
|---|---|---|
| banking-175 | (1) Câu hỏi hỏi "vì sao actual/365" nhưng đáp án thiếu lý do pháp lý. (2) Câu "ngày đầu thường không tính" sai: Thông tư 14/2017/TT-NHNN cho hai cách, do ngân hàng và khách thỏa thuận. (3) Hai câu "không làm tròn lên vì ngân hàng không được thu thêm" và "làm tròn lên vi phạm quy định" là bịa, vì TT14 không có điều khoản làm tròn. Lý do này còn sai với tiền gửi, vì FLOOR có lợi cho ngân hàng. (4) Câu "không accrual vào ngày nghỉ" sai với actual/365. Modified Following bị nói như thể là mặc định. (5) Chữ "lệch vài đồng" mâu thuẫn với ví dụ lệch 4.794 đ. Cụm "convention cũ 30/360" sai: chế độ cũ ở Việt Nam là năm 360 ngày theo QĐ 652/2001. (6) Trả lời mẫu chỉ có 136 từ. | Thêm TT14 vào Tóm tắt và mục 1: năm 365 ngày, lãi kỳ bằng tổng lãi từng ngày, hiệu lực 01/01/2018; trước đó QĐ 652/2001 dùng năm 360 ngày. Mục 2 nêu hai cách theo TT14: bỏ ngày đầu và chốt số dư đầu ngày, hoặc tính ngày đầu và chốt số dư cuối ngày; hai cách cho cùng số ngày. Mục làm tròn: hướng và thời điểm làm tròn do điều khoản sản phẩm quy định; FLOOR có lợi cho bên trả lãi. Mục ngày nghỉ: Following hoặc Modified Following tùy sản phẩm; trong kỳ hạn vẫn tính lãi cả ngày nghỉ. Sửa pitfall làm tròn, đổi thành "vài nghìn đồng", sửa nguyên nhân trong ví dụ và Senior tip. Viết lại Trả lời mẫu: 213 từ. Reviewer đã đối chiếu văn bản TT14: Điều 4 khoản 2 quy định hai cách do thỏa thuận; Điều 9 bãi bỏ QĐ 652/2001 (Điều 9 của QĐ 652 dùng năm 360 ngày); TT14 không có quy định về làm tròn hay ngày nghỉ. Reviewer chạy lại Java 17: 123.287 / 254.794 / 250.000, VND có 0 chữ số thập phân. Tất cả khớp, reviewer không sửa thêm. |
| banking-176 | (1) Ví dụ đời thực sai: nếu thứ Hai là 30/04 thì thứ Ba là 01/05, cũng nghỉ lễ, nên "lùi sang thứ Ba" sai. (2) Danh sách HOLIDAYS 2026 trong code có 30/04 nhưng thiếu 01/05. (3) Mục 3 mâu thuẫn số liệu: ngân hàng nhận có cut-off 16:00 mà lúc 15:30 lại "đã đóng cửa". (4) Cụm "chuyển khoản liên ngân hàng (NAPAS…)" ngụ ý NAPAS 247 có cut-off, trong khi kênh này chạy 24/7. (5) Từ lạc "lễ regional". (6) Trả lời mẫu chỉ có 115 từ. (7, reviewer phát hiện) Sau khi đã tách riêng NAPAS 247, Ví dụ đời thực vẫn để lệnh liên ngân hàng lúc 15:30 thứ Sáu chịu cut-off mà không nói đi kênh nào, mâu thuẫn với mục "Khi nào dùng". | Sửa ví dụ: thứ Ba 01/05 cũng nghỉ nên value date là thứ Tư 02/05. Code thêm ngày 01/05/2026 và comment "minh họa; thực tế nạp từ bảng lịch nghỉ". Mục 3 dùng số nhất quán: phía nhận (hoặc ngân hàng đại lý) có cut-off 14:30; ngân hàng gửi xử lý lúc 14:45, vẫn trước cut-off 15:00 của mình. Tách rõ hai kênh: NAPAS 247 chạy 24/7; lệnh vượt hạn mức phải đi kênh thường và chịu cut-off. Pitfall đổi thành "lịch nghỉ khác nhau giữa các nước": value date phải là ngày làm việc ở cả hai phía, với USD còn phải là ngày làm việc ở Mỹ. Trả lời mẫu: 205 từ. Reviewer thêm vào Ví dụ câu "lệnh vượt hạn mức chuyển nhanh nên đi kênh thanh toán thường, không qua NAPAS 247". Java 17: lệnh lúc 15:30 ngày 29/04/2026 có value date 2026-05-04 (thứ Hai). Ngày 30/04 rơi vào thứ Hai trong các năm 2018 và 2029. |
| banking-177 | (1) Ví dụ đời thực vô lý về số liệu: tải 300 TPS vào core 40 TPS mà backpressure chỉ từ chối 2%. Hàng đợi 1.000 lệnh ở 40 TPS nghĩa là chờ khoảng 25 giây, vượt timeout 3–5 giây. (2) Khi timeout lại "trả lỗi cho khách" dù trạng thái chưa rõ, vì core có thể đã ghi sổ. Lệnh pending bị retry ngay mà không tra trạng thái. Idempotency key chỉ chặn trùng khi phía nhận có dedup. (3) Câu "đạt ngưỡng thì xếp FIFO và từ chối" tự mâu thuẫn. Semaphore mặc định là non-fair, trái với mô tả FIFO. (4) Câu "T24, Flexcube throughput 20-50 TPS" khái quát sai. Có từ lạc "hundreds", "investigate". Senior tip nói idempotency dành cho "khách bị từ chối", nhưng lệnh bị từ chối chưa hề tới core. (5) Trả lời mẫu chỉ có 122 từ. (6, reviewer phát hiện) Code minh họa vẫn dùng tryAcquire(100 ms): chỉ chờ 100 ms (khoảng 4 lệnh ở 40 TPS) và không giới hạn hàng đợi. Điều này không khớp với thiết kế ở mục 1 và Ví dụ đời thực: hàng đợi FIFO tối đa 120 lệnh, chờ khoảng 3 giây, đầy thì từ chối ngay. | Sửa ví dụ: tải gốc khoảng 41 TPS, chỉ nhỉnh hơn năng lực; khách bấm gửi lại đẩy tải lên khoảng 300 TPS rồi core sập. Hàng đợi FIFO tối đa 120 lệnh (Little's Law: 40 TPS × 3 giây), nên tỷ lệ từ chối khoảng 2% là nhất quán. Mục 1: hàng đợi có giới hạn, đầy mới từ chối, kích thước tính theo thời gian chờ chấp nhận được. Khi timeout thì báo khách "đang xử lý" và tra soát. Trước khi retry phải tra trạng thái theo mã tham chiếu; phía nhận phải chặn trùng theo key. Code đổi thành new Semaphore(35, true): semaphore fair, và tryAcquire có timeout tôn trọng thứ tự FIFO. "Khi nào dùng" sửa thành: core cũ mà năng lực đo được chỉ vài chục TPS, tùy phiên bản, phần cứng và cấu hình. Thay từ lạc bằng "hàng trăm", "điều tra". Senior tip: idempotency key dành cho giao dịch gặp timeout. Trả lời mẫu: 193 từ. Reviewer thêm Semaphore slots(35 + 120) vào code: hàng đợi đầy thì từ chối ngay, còn chỗ thì chờ permit tối đa 3 giây; code dài 25 dòng. Đã biên dịch và chạy test bằng JDK 17: lệnh thứ 156 nhận SYSTEM_BUSY sau 0 ms; lệnh chờ quá 3 giây bị từ chối (35 ok, 1 busy). |

Gate: `node --check` OK; `node scripts/build-light-index.js` đã ghi index-light.js; `node scripts/qtool.js check js/data/q-banking.js banking-175 banking-176 banking-177` in `check: OK for q-banking.js`; `node scripts/validate.js` in `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4644-audit-q-banking-1.md` in `check-owned: OK (js/data/q-banking.js)`.

Đề xuất cho integrator (ngoài phạm vi audit, vì audit không được xoá hay gộp id): banking-175 trùng chủ đề với banking-087, 011, 131. banking-176 trùng với banking-088, 139. banking-177 gần như trùng nguyên văn câu hỏi với banking-089, 133, 140. Nên tạo task gộp các câu trùng.

