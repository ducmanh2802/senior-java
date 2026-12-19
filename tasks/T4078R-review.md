# T4078R — Fact-check nội dung mới của T4078

Status: DONE
Agent: kilo
Owns: `js/data/labs-sql-2.js`

Đọc AGENTS.md mục 4–6 và mục 10 (Debug lab). Nội dung MỚI của T4078 (xem `git diff HEAD -- js/data/labs-sql-2.js`): lab-sql-116 và lab-sql-117, level senior, category sql, id nối tiếp sau lab-sql-115.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: PostgreSQL 15+, Java 17/21, Spring Boot 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá lab.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Validation trước đó đã OK; review kỹ thuật 2 lab mới:

- lab-sql-116 (thiếu chỉ mục FK → Nested Loop inner Seq Scan): số liệu khớp — 30M order_items, 5M orders, 1.200 đơn × 3 hàng = 3.600 row; 1.200 × 30M = 36 tỷ dong; cost inner 8.750 × 1.200 = 10.500.000 khớp total cost; 30M − 3 = 29.999.997 Rows Removed; 6,7 ms × 1.200 ≈ 8,1 s khớp Execution Time 8.123 ms. Không lỗi kỹ thuật. Đã thêm 1 câu production pitfall: dùng CREATE INDEX CONCURRENTLY (không chạy trong transaction block, thất bại để lại index invalid) vì bảng 30 triệu dòng.
- lab-sql-117 (prepared statement → generic plan sau 5 lần, planner chọn Seq Scan): cơ chế đúng (plan_cache_mode = auto, 5 custom plan đầu, rồi so generic vs custom; generic không biết giá trị tham số nên chọn Seq Scan với dữ liệu phân bố đều). Đã sửa: (a) scenario ghi "Mot artifact" nhưng có 2 artifact → "Hai artifact"; (b) pg_stat_statements dùng cột cũ total_time/mean_time của PG < 13, bản PG 15 dùng total_exec_time/mean_exec_time → đổi cột; (c) số liệu không khớp: 150 lần × 2,5 s = 375.000 ms nhưng 5 lần đầu chỉ 40 ms → đổi thành 150 lần, total 362.700 ms, mean 2.418 ms (5×40 + 145×2.500) và cập nhật câu trả lời theo; (d) "REPREPARE" không phải lệnh PostgreSQL → thay bằng DEALLOCATE/PREPARE; (e) "native query ... ép custom plan" không phải cơ chế thật → đặt plan_cache_mode ở connection/session hoặc JDBC connection property.

Không lỗi markup, không ký tự CJK/nước ngoài lẫn vào, không thêm/xoá lab. node --check và validate OK; check-owned OK.