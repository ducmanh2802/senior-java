# T4429 — 10 câu: migrate Oracle SQL/PL-SQL sang Python (Polars), Hadoop trên cloud, dùng AI khi migrate

Status: DONE
Agent: claude
Owns: `js/data/q-dataeng.js`

## Việc cần làm
Thêm dataeng-001 → dataeng-010 (topic `dataeng`):
1. (senior) Lập kế hoạch migrate hàng trăm câu SQL/PL-SQL sang Python: kiểm kê, phân loại độ khó, thứ tự, tiêu chí xong.
2. (senior) Chuyển PL/SQL (cursor loop, bulk collect, exception, package) sang Python + Polars theo hướng set-based; ví dụ trước/sau.
3. (senior) Đối soát dữ liệu (reconciliation) sau migrate: so count, sum, checksum theo partition, so từng dòng khác biệt; xử lý khác biệt NULL, làm tròn số, timezone, collation.
4. (mid) Hadoop cơ bản cho dev: HDFS (block, replication), YARN, Hive (bảng external, partition), file Parquet/ORC; vì sao dùng Parquet với Polars.
5. (senior) Spark vs Polars: khi nào dữ liệu vượt 1 máy; PySpark DataFrame vs Polars LazyFrame; chi phí cluster.
6. (senior) Hadoop/Data lake trên cloud (object storage S3/ADLS/GCS, managed Hadoop/Spark): đọc/ghi Parquet từ Polars, partition theo ngày, small files problem.
7. (senior) Thiết kế pipeline batch: extract từ Oracle (incremental theo cột thời gian/SCN), transform Polars, load vào Hive/Parquet; idempotent, chạy lại an toàn, lập lịch (Airflow/cron).
8. (senior) Dùng AI (LLM) để hỗ trợ dịch SQL/PL-SQL sang Python: prompt kèm schema + ví dụ, sinh test đối soát, những lỗi AI hay mắc (NULL, kiểu ngày, join nhân bản), quy trình kiểm chứng.
9. (lead) Rủi ro và rollback khi chuyển báo cáo từ Oracle sang pipeline mới: chạy song song, so sánh, cut-over.
10. (lead) Chất lượng dữ liệu và quan sát pipeline: data contract, kiểm tra schema/null/duplicate, log, metric, cảnh báo.

## Luật chung
- Đọc AGENTS.md mục 4–6. Chỉ sửa file Owns, chỉ THÊM. Không commit. Công ty HƯ CẤU (không nêu tên công ty thật), không gắn `seen`.
- Người học: dev Java backend chuyển sang vị trí **Senior Python Data** (migrate SQL Oracle sang Python 3.10 + Polars, python-oracledb, Hadoop trên cloud, dùng AI; nghiệp vụ chuỗi cung ứng). Code Python đặt trong khối ~~~text (validator chưa có lang python) hoặc ~~~bash cho lệnh; ≤ 30 dòng, có comment.
- Đúng kỹ thuật: Python 3.10, pandas 2.x, NumPy 1.26/2.x, Polars 1.x (API hiện hành: group_by, with_columns, pl.col, LazyFrame.collect, scan_parquet; KHÔNG dùng groupby cũ), python-oracledb (thin mode mặc định), Oracle 19c. Không chắc thì viết mức nguyên lý.
- Mỗi đáp án: **Tóm tắt:**, ### đi sâu (cơ chế + VÌ SAO), ví dụ code, bảng so sánh, ### Ví dụ đời thực có số liệu, ### Trả lời mẫu khi phỏng vấn (150–220 từ), > Senior tip:. 3000–5000 ký tự, follow 2–3. Tỉ lệ level ~25% mid / 55% senior / 20% lead.

## Nghiệm thu
`node --check js/data/q-dataeng.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → OK; `node scripts/check-owned.js tasks/T4429-auto-q-dataeng.md` → OK. Xong: `Status: DONE`.

## Notes
- dataeng-001..010 đã thêm (2 lead, 7 senior, 1 mid), mỗi đáp án 4100–5000 ký tự, có ~~~flow (007) và ~~~seq (009); validate OK.
