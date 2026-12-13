# T3580 — Sửa kiến thức sai: PostgreSQL CÓ hỗ trợ foreign key tới bảng partitioned (từ PG 12)

Status: DONE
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
- Đã sửa các id: **sql-082, sql-124, sql-127** (theo task) + **sql-130** (đồng bộ cho khớp: FK hai cột là chính, trigger chỉ là thay thế) + **sql-133** (tìm thêm qua grep — cùng lỗi sai "FK tới partitioned KHÔNG hỗ trợ").
- Nội dung sửa: PG 12+ hỗ trợ FK tới bảng partitioned ở cả hai chiều; FK phải tham chiếu unique/PK chứa partition key nên là FK hai cột `FOREIGN KEY (transaction_id, transaction_created_at) REFERENCES transaction (id, created_at)`; bảng con phải lưu thêm bản sao partition key; DETACH PARTITION cha khi còn dòng con tham chiếu bị chặn (phải xử lý dữ liệu con trước); trigger/application-check chỉ còn là phương án thay thế khi không muốn mang partition key sang bảng con (đánh đổi: mất enforce tự động). sql-127 mục 2 viết lại: giải pháp chính là FK hai cột (kèm ~~~sql), trigger/app/batch hạ xuống thành "phương án thay thế 1/2/3"; đồng bộ cả trả lời mẫu, ví dụ đời thực và Senior tip.
- Kiểm tra: `node --check js/data/q-sql.js` OK; `node scripts/build-light-index.js` đã chạy; `node scripts/validate.js` không còn lỗi nào thuộc q-sql.js (còn 5 lỗi ở clean.js clean-006..009 — thay đổi đang dở của agent khác trong worktree chung, không thuộc task này); `node scripts/check-owned.js tasks/T3580-fix-pg-fk-partitioned.md` → `check-owned: OK (js/data/q-sql.js)`.
- Chỉ sửa `js/data/q-sql.js` (+ sinh lại `js/data/index-light.js` theo lệnh của task) và file task này.
Reviewed-by: kilo (T3580R)
