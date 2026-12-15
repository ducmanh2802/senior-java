# T3745R — Fact-check nội dung mới của T3745

Status: DONE
Agent: opencode
Owns: `js/data/labs-sql-2.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3745 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Đã fact-check 4 lab mới của T3745 (lab-sql-094 → 097) đối chiếu PostgreSQL 15/JDBC (kiểm chứng thêm bằng docs PostgreSQL và mã nguồn `analyze.c` bản REL_15). Các lỗi đã sửa trực tiếp:

- **lab-sql-094**: Artifact 1 ghi dòng `Rows Removed by Filter: 0` và đáp án/hint/rubric dùng nó làm bằng chứng. Sai định dạng: PostgreSQL chỉ in dòng "Rows Removed by Filter" khi có ít nhất một dòng bị Filter loại (docs "Using EXPLAIN"); khi 0 dòng bị loại thì dòng đó vắng mặt. Đã bỏ dòng khỏi artifact và diễn đạt lại mọi dẫn chứng thành "plan không có dòng Rows Removed by Filter".
- **lab-sql-095**: không phát hiện lỗi kiến thức (cơ chế portal JDBC/`setFetchSize`, `idle_in_transaction_session_timeout` đo khoảng idle liên tục chứ không đo tuổi transaction, `oldest xmin` ghim VACUUM đều đúng).
- **lab-sql-096**: hai lỗi.
  1. Cơ chế MCV nói ngược: lab nói với `default_statistics_target = 1` thì MCV của `region_code` trống nên planner tính R2 = 1/12. Thực tế target = 1 vẫn giữ đúng 1 giá trị phổ biến nhất trong MCV (tối đa `target` ô MCV; theo `analyze_mcv_list` trong `analyze.c`, R2 ~46% vượt ngưỡng ý nghĩa thống kê nên được giữ với tần suất ~0,46). Đã sửa: ước lượng đúng là 31.240.118 × 0,46 × 0,0024 ≈ **34.735 dòng**, lệch ~**52 lần** (không phải 6.297 / 286 lần), toàn bộ sai số đến từ histogram 2 mốc của `sale_date`. Đã cập nhật tiêu đề, scenario, cả 3 artifact, câu hỏi, hint, answer, trả lời mẫu và rubric cho nhất quán.
  2. `n_distinct` của `sale_date` ghi 250118 — không thể với cột kiểu DATE phủ 2019–2026 (tối đa ~2.871 ngày). Đã sửa thành 2871 ở cả hai artifact.
- **lab-sql-097**: Artifact `pg_locks` ghi phiên giữ transaction ở mode `RowExclusiveLock`. Sai: khóa `transactionid` do chính transaction nắm giữ là `ExclusiveLock` (các phiên chờ xin `ShareLock`, `granted = f`). Đã sửa mode của pid 77120 thành `ExclusiveLock`.

Kiểm tra: `node --check js/data/labs-sql-2.js` OK; `node scripts/check-owned.js tasks/T3745R-review.md` → `check-owned: OK`. Lưu ý: worktree có nhiều agent làm việc đồng thời — đầu phiên `node scripts/validate.js` in `OK — không có lỗi`, sau đó validate toàn cục xuất hiện lỗi ở file của agent khác (`sd-problems.js` lỗi cú pháp lúc đang sửa dở, sau đó `lessons-jpa-038` nhãn `~~~flow` quá 40 ký tự) và cảnh báo các generated index (`index-light.js`, `related-index.js`, `search-index.js`) cũ do dữ liệu mới từ nhiều task; các file này không thuộc quyền sở hữu của T3745R nên không sửa — người tích hợp chạy `node scripts/build-light-index.js`, `node scripts/build-related-index.js`, `node scripts/build-search-index.js` khi tích hợp.
