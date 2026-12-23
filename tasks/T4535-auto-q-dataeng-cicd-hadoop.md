# T4535 — 8 câu CI/CD cơ bản, Hadoop/Spark trên cloud, orchestration, migrate: dataeng-011..018

Status: DONE
Agent: claude
Owns: `js/data/q-dataeng.js`

## Bối cảnh
q-dataeng.js đã có dataeng-001..010 (migrate Oracle sang Python, Hadoop, data engineering). Đọc danh sách id và tiêu đề trước, KHÔNG viết trùng ý.

## Việc cần làm
Thêm dataeng-011 → dataeng-018 (topic `dataeng`):
1. (mid) CI/CD cơ bản cho repo Python data: pipeline GitHub Actions hoặc GitLab CI gồm lint (ruff), type check (mypy), pytest, build, deploy; quản lý secret; vẽ ~~~flow.
2. (senior) Test và deploy pipeline dữ liệu qua môi trường dev/staging/prod: dữ liệu mẫu, migration schema có version (Flyway/Liquibase với Oracle), rollback.
3. (mid) Hadoop cơ bản: HDFS (block, replication, NameNode/DataNode), YARN; vì sao nhiều file nhỏ là vấn đề và cách gộp.
4. (senior) Hive / Spark SQL trên Parquet: partition, bucketing, metastore; Spark vs Polars: khi nào thật sự cần cluster.
5. (senior) Hadoop trên cloud: dịch vụ managed (EMR, Dataproc, HDInsight: chỉ nêu mức khái quát, không bịa tính năng), tách compute và storage (object storage), autoscaling, tối ưu chi phí.
6. (senior) Orchestration: Airflow DAG (task, dependency, retry, backfill, idempotency, catchup) so với cron; bẫy chạy trùng.
7. (senior) Kiểm tra chất lượng dữ liệu và đối chiếu khi migrate Oracle sang pipeline mới: đếm dòng, checksum, tổng theo nhóm, golden dataset, chạy song song (shadow run).
8. (lead) Kế hoạch migrate 300 job PL/SQL sang Python: phân loại, ưu tiên, chạy song song, cutover, rollback, dùng AI hỗ trợ có kiểm soát; mốc thời gian và số liệu.

## Luật chung
- Đọc AGENTS.md mục 4–6. Chỉ sửa file Owns và chỉ THÊM. Không commit. Dùng công ty HƯ CẤU (không nêu tên công ty thật), không gắn `seen`.
- Người học: dev Java backend chuẩn bị phỏng vấn vị trí **Senior Python Data** (migrate SQL Oracle sang Python 3.10 + Polars, Hadoop trên cloud, CI/CD cơ bản, dùng AI; nghiệp vụ chuỗi cung ứng). Lấy ví dụ từ nghiệp vụ kho/đơn hàng/mua hàng.
- Code Python trong ~~~text, YAML trong ~~~yaml, lệnh trong ~~~bash; ≤ 30 dòng, có comment.
- Đúng kỹ thuật, không bịa tính năng của dịch vụ cloud. Không chắc thì viết ở mức nguyên lý.
- Mỗi đáp án gồm: **Tóm tắt:** (1–2 câu); các mục ### đi sâu (cơ chế, VÌ SAO); ví dụ; bảng so sánh khi hợp; ### Ví dụ đời thực có số liệu; ### Trả lời mẫu khi phỏng vấn (150–220 từ); kết bằng > Senior tip:. Dài 3000–5000 ký tự; follow 2–3 câu.
- Viết tiếng Việt CÓ DẤU đầy đủ. Không có ký tự backtick, không có `${` trong template literal.

## Nghiệm thu
`node --check js/data/q-dataeng.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4535-auto-q-dataeng-cicd-hadoop.md` → `check-owned: OK`. Xong: `Status: DONE`, Notes ghi các id đã thêm kèm level.

## Notes
- Đã thêm 8 câu (chỉ thêm, không sửa câu cũ):
  - dataeng-011 (mid): CI/CD GitLab CI cho repo Python data (ruff, mypy, pytest, build image một lần theo commit SHA, deploy dev rồi prod có duyệt), secret masked/protected và OIDC, "deploy" job batch nghĩa là gì; có ~~~flow.
  - dataeng-012 (senior): dữ liệu test theo môi trường, Flyway/Liquibase trên Oracle (DDL tự commit, repair, tương thích ngược), rollback ba lớp code/schema/dữ liệu theo run_id.
  - dataeng-013 (mid): HDFS ghi/đọc (~~~seq pipeline), heartbeat, Secondary NameNode và HA, YARN, vì sao small files làm đầy heap NameNode và chậm job, compaction.
  - dataeng-014 (senior): partition, bucketing, metastore, bẫy partitionOverwriteMode static, khi nào cần Spark trên cluster thay Polars.
  - dataeng-015 (senior): EMR/Dataproc/HDInsight ở mức kiến trúc, tách compute khỏi storage, autoscaling, Spot, tối ưu chi phí (đã kiểm: Dataproc đổi tên thành Managed Service for Apache Spark, HDInsight on AKS ngừng 31/01/2025).
  - dataeng-016 (senior): Airflow 2/3 (logical date, catchup, backfill), idempotent, các bẫy chạy trùng, so với cron.
  - dataeng-017 (senior): framework đối soát theo YAML cho mọi job, checksum MD5 (STANDARD_HASH) khớp với Python, golden dataset, shadow run và điều kiện chuyển.
  - dataeng-018 (lead): kế hoạch 300 job PL/SQL trong 9 tháng: năng lực đo từ pilot, phương án có giá, 5 đợt theo miền, kiểm soát AI, KPI hằng tuần.
- Góc nhìn chọn để không trùng dataeng-001..010 (kiểm kê/phân loại, đối soát một báo cáo, shadow/canary, AI dịch SQL) và python-013/014/015. Công ty hư cấu, không gắn seen.
- refs: 13 link tài liệu chính thức, đã kiểm bằng node scripts/check-links.mjs q-dataeng.js (0 hỏng).
- Đã chạy: node --check, build-light-index, validate (OK — không có lỗi.), check-owned (OK), find-nodiac (0 dòng).
- Cho integrator: validate cảnh báo related-index.js và search-index.js đã cũ (cảnh báo có sẵn ở HEAD); task này không chạy build-related-index/build-search-index.
Reviewed-by: kilo (T4535R)
- Review Claude (integrator, 23/12/2026), đã sửa trong q-dataeng.js:
  - dataeng-012: flyway validate chạy trước migrate báo lỗi khi có version pending (V14 mới) nên thêm -ignoreMigrationPatterns="*:pending"; flyway info không in "ai chạy" mà in trạng thái; Flashback Table không quay lui qua DDL đổi cấu trúc (ADD cột ở V14).
  - dataeng-014: bucketBy + .parquet(path) làm Spark báo AnalysisException chứ không âm thầm mất bucket; bẫy đổi kiểu cột viết ngược (metastore còn kiểu cũ thì lỗi ở file mới); partition theo store_id riêng chỉ 340 thư mục, hàng trăm nghìn là khi ghép thêm vào ngày.
  - dataeng-015: rename copy rồi xoá là của S3/GCS (ADLS Gen2 có hierarchical namespace rename nguyên tử); EMR on EKS vẫn phải quản lý EKS nên đổi nhãn dòng thành "Không cần cluster Hadoop riêng".
  - dataeng-018: AI ở nhóm C vẫn tiết kiệm khoảng 8 dev-tuần (62,9 trừ 55), không phải "gần như không đáng kể"; ghi rõ A 16, B 15.
  - Đã kiểm lại: Dataproc đổi tên Managed Service for Apache Spark (04/2026), secondary worker mặc định preemptible và không lưu HDFS, HDInsight on AKS ngừng 31/01/2025.
