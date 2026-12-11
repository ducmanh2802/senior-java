# T3580 — Sửa kiến thức sai: PostgreSQL CÓ hỗ trợ foreign key tới bảng partitioned (từ PG 12)

Status: TODO
Agent: kilo
Owns: `js/data/q-sql.js`

## Vì sao
Agent rà nội dung (2026-12-11) phát hiện các đáp án nói "PostgreSQL không hỗ trợ FK tham chiếu tới partitioned table, dùng trigger hoặc check ở application". Điều này đã lỗi thời: **PostgreSQL 12 trở lên cho phép foreign key tham chiếu tới bảng partitioned**. Điều kiện: bảng được tham chiếu phải có PRIMARY KEY/UNIQUE trên các cột được tham chiếu, và với bảng partitioned thì ràng buộc unique đó **phải chứa partition key**. Vì vậy FK từ {{order_items}} tới {{transaction}} partition theo {{created_at}} phải là FK hai cột, ví dụ {{(transaction_id, transaction_created_at)}} tham chiếu {{(id, created_at)}}.

## Việc cần làm
Sửa đúng các đoạn sai trong đáp án (field `a`) của: **sql-082**, **sql-124**, **sql-127** (tìm thêm: `grep -n "partitioned table" js/data/q-sql.js`; câu sql-130 cũng nhắc FK từ order_items — kiểm tra lại cho khớp).
- Viết lại cho đúng: PG 12+ hỗ trợ FK tới bảng partitioned; FK phải gồm cả cột partition key vì unique/PK của bảng partitioned phải chứa partition key; nêu hệ quả thực tế (bảng con phải lưu thêm cột {{created_at}} của giao dịch cha; DETACH PARTITION cha khi còn dòng con tham chiếu sẽ bị chặn/phải xử lý dữ liệu con trước).
- Trigger hoặc check ở application chỉ còn là phương án khi không muốn mang partition key sang bảng con — nói rõ đánh đổi.
- Không đổi phần khác của đáp án; giữ markup ({{code}}, ~~~sql). Có ví dụ ~~~sql ngắn (≤ 10 dòng) cho FK hai cột nếu đoạn đó cần.

## Luật
- Đọc AGENTS.md. Chỉ sửa file sở hữu, bằng Edit từng đoạn (KHÔNG Write lại cả file). Không backtick, không `${`.
- Chạy `node --check js/data/q-sql.js`, `node scripts/build-light-index.js`, `node scripts/validate.js` → không lỗi thuộc q-sql.js.
- Xong: `Status: DONE`, Notes ghi các id đã sửa.

## Notes
