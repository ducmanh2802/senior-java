# T3468R — Fact-check nội dung mới của T3468

Status: DONE
Agent: opencode
Owns: `js/data/q-spring-data.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3468 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Đã fact-check 8 câu MỚI db-076..db-083 của T3468 (so với HEAD, các câu này chưa có ở HEAD). Chỉ sửa lỗi kỹ thuật/markup, không thêm/xóa câu, không chỉnh văn phong:

- **db-076**: ví dụ đời thực dùng composite index `(customer_id, status, created_at)` nhưng câu truy vấn thiếu điều kiện `status`, nên index không cho thứ tự `created_at` để đọc ngược 20 dòng như mô tả; bổ sung `AND status = 'COMPLETED'` vào truy vấn và làm rõ số 50.000 đơn / 12.000 đơn hoàn thành.
- **db-077**: sửa cơ chế PostgreSQL nói ngược — PostgreSQL không có undo log riêng (bản cũ giữ bằng xmin/xmax MVCC, rollback bỏ phiên bản chưa commit; undo log là của InnoDB); commit chờ WAL flush xuống ổ đĩa chứ không phải "ghi redo log lúc commit"; sửa ví dụ "B không tồn tại gây lỗi" thành đúng sự thật: UPDATE vào id không tồn tại ảnh hưởng 0 dòng không tự lỗi, ứng dụng phải kiểm tra số dòng cập nhật khác 1 thì rollback (áp dụng cho cả 3 chỗ: bước cơ chế, comment SQL, trả lời mẫu); bỏ dấu nháy mở thừa ở Hiểu nhanh.
- **db-078**: sửa số liệu mâu thuẫn nội bộ (20.000 query × 0,3ms = hơn 6 giây nhưng API chỉ mất 2,8 giây) thành mỗi query ~0,12ms cộng dồn ~2,4 giây; sửa nhãn JOIN "100 dòng" (JOIN trả về số dòng bằng tổng số sản phẩm, không phải số đơn); sửa khoảng thời gian round-trip "vài trăm mili giây" thành mức thực tế cùng trung tâm dữ liệu / khác vùng.
- **db-079**: sửa sơ đồ ~~~flow node `app` khai báo lại khác nhãn ("Ứng dụng" vs "Thông báo người dùng") — validator báo lỗi; đổi thành node `notify`/`done` riêng. Sửa định nghĩa FOREIGN KEY (tham chiếu khóa chính hoặc cột UNIQUE), và diễn đạt NOT NULL là "từ chối dòng thiếu giá trị" thay vì "cắt bỏ dòng".
- **db-080**: sửa từ vô nghĩa "bị mỉa mai (leak)" thành "bị rò rỉ (leak)"; sửa ví dụ đời thực tự mâu thuẫn (DB chịu ~200 kết nối nhưng sửa xong tổng 300 kết nối) thành mỗi pod 5 kết nối, tổng ~150; bổ sung sắc thái đúng của idleTimeout (không đóng xuống dưới minimumIdle).
- **db-081**: sửa actor sai chính tả trong sơ đồ seq (`Cơ sở du lieu` không khớp actor `Cơ sở dữ liệu`); sửa ví dụ Java khai báo trùng biến `sql`/`rs` trong cùng phạm vi (không biên dịch được) thành `sql2`/`rs2`; sửa logic SQL injection sai ở ví dụ đời thực (payload `' OR '1'='1` không qua được điều kiện `AND password = ...` do AND ưu tiên hơn OR — đổi payload thành `' OR '1'='1' -- ` kèm dấu cách để chú thích bỏ phần mật khẩu, và giải thích lại cho đúng); khôi phục dấu tiếng Việt + sửa từ garbled ở nửa cuối câu (trước đó viết không dấu, vài từ sai nghĩa như "ro loi", "gap chuoi").
- **db-082**: sửa tham chiếu db-039 từ "(mức senior)" thành "(mức lead)" (db-039 thực tế level lead) ở cả trả lời mẫu và follow; khôi phục dấu tiếng Việt + sửa các đoạn garbled ("moi tinh" → "mỗi phút", "primary van nhin nhat phục vụ ghi" → diễn đạt lại đúng nghĩa, "du lieu nhat thoi gian" → "dữ liệu cần nhất quán tức thời").
- **db-083**: sửa định nghĩa 3NF garbled ("khong phu thuc thuan tuyl" → "không phụ thuộc bắc cầu qua cột không phải khóa"); sửa schema SQL thiếu FOREIGN KEY từ `chi_tiet_don.ma_san_pham` tới `san_pham` và sai thứ tự tạo bảng (bảng con tham chiếu phải tạo sau bảng cha); sửa tham chiếu mơ hồ "câu về phân vùng/sharding (mức senior)" thành db-006 (mức lead) đúng id/level; khôi phục dấu tiếng Việt + sửa từ garbled ("tam mu dong", "ngap lut ung dung", "thanh phan" → "thanh_pho" trong ví dụ 3NF).

Kiểm tra:
- `node --check js/data/q-spring-data.js` → OK.
- Script kiểm tra riêng 8 câu db-076..db-083 (schema field, {{ }} khớp, không backtick/${, parse ~~~seq/~~~flow bằng js/core/diagram.js, độ dài) → tất cả OK.
- `node scripts/validate.js q-spring-data.js` → không có lỗi nào thuộc q-spring-data.js; lỗi duy nhất còn lại là `index-light.js: đã cũ`, không sinh lại được vì `node scripts/build-light-index.js` nạp `js/data/q-java.js` và văng SyntaxError có sẵn ở dòng 18022 (file của task khác, sửa đổi từ trước phiên này, bản HEAD của file đó vẫn đúng cú pháp — đã kiểm chứng bằng `node --check` trên bản HEAD xuất ra thư mục tạm). Theo luật sở hữu file, không sửa q-java.js/index-light.js; integrator cần sửa q-java.js trước rồi chạy lại `node scripts/build-light-index.js` và `node scripts/validate.js` để chốt.
- File này không chứa bài học (LESSONS) nên `node scripts/test-lessons.js` không áp dụng.
