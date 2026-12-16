# T3843R — Fact-check nội dung mới của T3843

Status: DONE
Agent: opencode
Owns: `js/data/labs-sql-2.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3843 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Đã fact-check 4 lab mới (lab-sql-104..107) trong `js/data/labs-sql-2.js` theo PostgreSQL 15 và sửa các lỗi kỹ thuật sau (giữ nguyên cấu trúc/số mục, chỉ sửa trị số, chiều cơ chế và câu chữ sai):

- **lab-sql-104**: Số học và chiều ước lượng sai không thể cứu bằng diễn giải: MCV VN=0,38/Hanoi=0,12 với Hanoi luôn thuộc VN thì tương quan cùng chiều chỉ làm planner ước thấp ~2,6 lần (không phải 10.404 lần), và ước 12 dòng thì không thể chọn Seq Scan khi có index đúng cột. Đã sửa thành trường hợp ước quá cao do tương quan âm: query lọc chéo `country='VN' AND city='Tokyo'` (Tokyo chỉ thuộc JP), planner ước 123.500 dòng (0,38×0,026) so với thực tế 12 dòng → Seq Scan; bỏ điều kiện checkin khỏi query để phép nhân khớp, sửa buffers/FK và danh sách MCV country (thiếu 1 tần suất) cho khớp.
- **lab-sql-105**: Nói ngược vai trò `hot_standby_feedback` (bản gốc: on gây `confl_snapshot`/cancel, off làm lag tăng) và gộp horizon của transaction trên primary với feedback của replica. Đã viết lại cơ chế hai nửa đúng chiều: (a) transaction idle trên primary giữ horizon của chính primary → không vacuum được dead tuple sau 08:15 → bloat cả hai phía, không liên quan feedback; (b) feedback=off → primary vacuum không chờ replica → WAL vacuum replay xóa version snapshot replica cần → `confl_snapshot`. Đảo lại trade-off khi bật on/tăng `max_standby_streaming_delay`, sửa diễn giải restart replica, bỏ khẳng định feedback=on là mặc định RDS và cách `ALTER SYSTEM` trên RDS (thay bằng parameter group), bỏ tag `'r'` thừa.
- **lab-sql-106**: Autoanalyze chỉ cập nhật `last_autoanalyze` chứ không phải `last_analyze` (artifact cũ để hai mốc trùng nhau) — đã sửa mọi dẫn chứng liên quan; sửa tổng tần suất MCV (6 giá trị đầu cộng vượt tổng top-100 đã nêu) bằng cách chỉnh các tần suất cuối danh sách.
- **lab-sql-107**: Transaction bị deadlock có state `idle in transaction (aborted)` chứ không phải `idle in transaction`, và truy vấn đếm phải dùng `LIKE 'idle in transaction%'` — đã sửa artifact và mọi dẫn chứng; sửa số dead tuple cho nhất quán nội bộ: 1.900.000/ngày × 9 ngày ≈ 17,1 triệu (khớp heap phình 1,6 GB → 5,9 GB với ~250 B/dòng), thay cho 900.000/ngày nhưng chỉ 3,9 triệu tích lũy.

Kiểm tra: `node --check js/data/labs-sql-2.js` OK; `node scripts/check-owned.js tasks/T3843R-review.md` → `check-owned: OK`. `node scripts/validate.js` hiện vẫn báo lỗi ở các file NGOÀI phạm vi sở hữu của task này (worktree dùng chung đang được nhiều agent sửa: `index-light.js` cũ, `quiz-java.js`, `lessons-spring.js`) — không có lỗi nào thuộc `labs-sql-2.js`; integrator cần chạy `node scripts/build-light-index.js` (và các build index liên quan) sau khi các task kia ổn định, theo đúng quy trình của dự án.
