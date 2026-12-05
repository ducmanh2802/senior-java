# T3205R — Fact-check nội dung mới của T3205

Status: DONE
Agent: opencode
Owns: `js/data/q-sql.js`

Nội dung MỚI của T3205: 25 block `### Trả lời mẫu khi phỏng vấn` (+ Senior tip) gắn vào các câu trả lời đã có trong `js/data/q-sql.js` (sql-001 … câu số/timestamp cuối). Đã fact-check toàn bộ: không tìm thấy lỗi kỹ thuật (window function, ROW_NUMBER xóa trùng + MySQL 1093, NOT EXISTS/NOT IN NULL, WHERE/HAVING thứ tự logic, top-N theo nhóm, ROWS vs RANGE running balance, Gaps and Islands, crosstab, recursive CTE/CYCLE, upsert ON CONFLICT/MERGE ORA-00001, NULL/IS DISTINCT FROM, DELETE vs TRUNCATE, RANGE khoảng thời gian moving average, half-open TIMESTAMPTZ, EXPLAIN plan, FULL OUTER JOIN đối soát, CREATE STATISTICS, partial index + generic plan, island marker khoảng chồng, GROUPING SETS, CTE MATERIALIZED PG 12, parallel query, fan-out join, unique constraint + FK NOT VALID/VALIDATE, NUMERIC vs FLOAT/timestamptz). Markup sạch (không backtick, không `${`, không trường mới). `node scripts/validate.js`: không báo lỗi nào về q-sql.js (các lỗi còn lại là của file không thuộc task này: lessons-nextjs.js, related-index.js, path.js).

## Nghiệm thu
node scripts/validate.js → OK đối với phạm vi sở hữu (không có lỗi q-sql.js).

## Notes
Không có lỗi kiến thức hay markup trong nội dung T3205 thêm vào q-sql.js — không cần sửa gì. Các lỗi validate còn lại nằm ngoài quyền sở hữu task (lessons-nextjs.js, related-index.js, path.js), không động vào.
