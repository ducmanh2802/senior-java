# T3671 — Rà soát chất lượng 10 câu hỏi trong q-spring-data.js (chủ đề spring)

Status: DONE
Agent: (free)
Owns: `js/data/q-spring-data.js`
Audit-ids: spring-041 spring-042 spring-043 spring-044 spring-045 spring-046 spring-056 spring-057 spring-058 spring-059

## Bối cảnh
Nội dung do model free viết, chưa được kiểm chéo có hệ thống. Task này rà soát đúng 10 id ghi ở dòng `Audit-ids:` (mỗi id chỉ được rà một lần, không chọn id khác).

## Việc cần làm
1. Đọc từng câu trong danh sách: `node scripts/qtool.js show js/data/q-spring-data.js <id>...`. KHÔNG đọc cả file.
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
`node --check js/data/q-spring-data.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T3671-audit-q-spring-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| spring-041 | Mẫu phỏng vấn 135 từ (<150); ví dụ đời thực nói "transaction riêng của lô" gây hiểu nhầm là lỗi từng giao dịch được xử lý riêng | Bổ sung câu kiểm tra đường gọi qua proxy + integration test (mẫu 168 từ); sửa thành mỗi lô commit/rollback riêng, lô sau không bị phá |
| spring-042 | Đoạn TaskDecorator gọi `MDC.setContextMap(ctx)` vô điều kiện trong khi `getCopyOfContextMap()` có thể trả null (không có context) → NPE | Thêm kiểm tra `ctx != null` trước `setContextMap` |
| spring-043 | Sai số JEP AOT cache: ghi JEP 483 "dự kiến" (đúng là JEP 514, JDK 24 đã phát hành); số liệu ví dụ lệch nhau (4→2,5 giây là giảm 37,5% chứ không phải 30%, tổng 12→7 giây không khớp mức tiết kiệm nạp lớp) | Sửa thành JEP 514 kèm cờ `-XX:AOTCache=app.aot`; sửa thành giảm khoảng 35% (4→2,6 giây), tổng khởi động 12→10,6 giây |
| spring-044 | Mẫu phỏng vấn 138 từ (<150); ghi JEP 491 "dự kiến" (JDK 24 đã có); khẳng định pool "phải nhỏ lại" khi dùng virtual thread là sai nguyên lý sizing | Mẫu bổ sung việc đo độ trễ/pool/request chờ ở DB (182 từ); cập nhật JEP 491 đã có từ JDK 24, pinning còn lại quanh native method; sửa thành pool tính theo giới hạn DB, không tăng chỉ vì thread rẻ |
| spring-045 | Mô tả `finishRefresh` ghi publish ContextRefreshedEvent trước start SmartLifecycle, ngược thứ tự thật (lifecycleProcessor.onRefresh khởi động SmartLifecycle trước khi publish event) | Đảo đúng thứ tự: start SmartLifecycle (phase thấp trước) → publish ContextRefreshedEvent |
| spring-046 | Mẫu phỏng vấn 132 từ (<150) | Bổ sung câu bật log khởi tạo context để phát hiện sớm khi số lần tạo context tăng bất thường (mẫu 168 từ) |
| spring-056 | không lỗi | không sửa |
| spring-057 | không lỗi (mẫu 155 từ, đạt 150–220) | không sửa |
| spring-058 | Mẫu phỏng vấn 146 từ (<150) | Bổ sung câu integration test qua Spring context chứng minh rollback/thread thật thay vì chỉ kiểm tra annotation (mẫu 177 từ) |
| spring-059 | không lỗi (mẫu đúng 150 từ) | không sửa |

Đã chạy: `node --check js/data/q-spring-data.js`, `node scripts/build-light-index.js`, `node scripts/validate.js` → OK. Mẫu phỏng vấn sau sửa: 041=168, 042=157, 043=170, 044=182, 045=161, 046=168, 056=169, 057=155, 058=177, 059=150 từ. Số object câu hỏi trước/sau không đổi; chỉ sửa 7 id có lỗi bằng qtool `@@ fix`.
Reviewed-by: kilo (T3671R)
