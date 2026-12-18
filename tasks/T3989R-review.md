# T3989R — Fact-check nội dung mới của T3989

Status: DONE
Agent: opencode
Owns: `js/data/labs-sql-2.js`

## Notes

Sửa lỗi kỹ thuật trong `lab-sql-111`:
- E1: Các bước giao dịch không tạo deadlock — A và B chạm sản phẩm khác nhau (1001 vs 1002) và bảng khác nhau. Sửa để cả hai giao dịch khóa products 1001 và 1002 theo thứ tự ngược nhau (A: 1001→1002, B: 1002→1001), rồi mới inventory_items.
- E2: Artifact log deadlock: Process 23459 ghi câu truy vấn `inventory_items` nhưng DETAIL cho rằng cả hai process đều khóa relation 24591 (products). Sửa câu truy vấn của 23459 thành `UPDATE products ... WHERE id = 1002` để khớp với relation OID. Sửa typo "blocked by process 23459" thành "blocked by process 23454".
- E3: Nguyên nhân gốc: bước 2 ghi B chạm `inventory_items` (sai), bước 3 là câu chưa hoàn thành ("..."), từ "tries" là tiếng Anh lẫn vào. Viết lại 7 bước cho khớp với scenario và log đã sửa.
- E4: Cách sửa: `SET stock - 0` thiếu `= stock` (SQL không hợp lệ), sửa thành `stock - 5`; giao dịch B cập nhật products 1002 trước 1001 (ngược thứ tự), sửa thành 1001 trước 1002 để khóa theo id tăng dần.

lab-sql-110: không có lỗi (chỉ mục composite `(customer_id, status, created_at DESC)` hợp lệ cho `WHERE customer_id=? AND status=? ORDER BY created_at DESC LIMIT 20`).
