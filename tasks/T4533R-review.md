# T4533R — Fact-check nội dung mới của T4533

Status: DONE
Agent: opencode
Owns: `js/data/q-sql.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4533 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Đã review nội dung mới `sql-180` … `sql-189` (Oracle 19c) trong `js/data/q-sql.js`. Kỹ thuật phần lớn đúng; sửa các lỗi sau (không thêm/bớt mục, không đổi độ dài/bố cục):

- `sql-180` (kỹ thuật, thứ tự thực thi hash join): bản cũ nói "bước 4 (index scan) → bước 3 → bước 2 → bước 1" — sai, vì hash join phải thực hiện đầy đủ bên build (bảng nhỏ) trước để tạo bảng băm rồi mới quét bên probe. Đã sửa: thêm "Ngoại lệ là hash join…" ở phần quy tắc chung và đổi thứ tự ví dụ thành "bước 2 làm bên build trước → bước 4/3 bên probe → bước 1 kết hợp".
- `sql-186` (chữ nước ngoài lẫn vào / gõ lỗi): "più nhiều khả năng" → "nhiều khả năng" (tiếng Ý); "đồng nhất với equipe vận hành" → "đội vận hành" (tiếng Pháp); "hệ thống treated như treo" → "hệ thống như bị treo" (bỏ tiếng Anh); "khoá c bộ liệu (primary key)" → "khóa chính (primary key)" (từ bịa); "thời gianBackup" → "thời gian backup".
- `sql-188` (ghép từ): "quy trìnhrollback" → "quy trình rollback".
- `sql-189` (tiếng Anh lẫn câu tiếng Việt): "chỉ chấp nhận nếu clearly tốt hơn" → "chỉ chấp nhận nếu rõ rệt tốt hơn".

Kiểm tra:
- `node --check js/data/q-sql.js` → OK.
- `node scripts/check-owned.js tasks/T4533R-review.md` → "check-owned: OK".
- `node scripts/validate.js js/data/q-sql.js` → không có lỗi nào thuộc q-sql.js.

Ghi chú còn lại (không phải phạm vi task, KHÔNG sửa vì là file của agent khác đang sửa dở): `node scripts/build-light-index.js` đang lỗi cú pháp ở `js/data/lessons-spring.js` (~dòng 14911, "missing ) after argument list") và `js/data/labs-thread.js` (~dòng 16785) — hai file này đang được agent khác (T4541/T4542) sửa dở, nên `js/data/index-light.js` chưa thể rebuild và `node scripts/validate.js` toàn repo vẫn báo "index-light.js: đã cũ". Cần rebuild index-light.js sau khi các agent đó sửa xong; nội dung q-sql.js của tôi đã đúng và sạch.
