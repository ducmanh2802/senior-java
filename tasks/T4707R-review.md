# T4707R — Fact-check nội dung mới của T4707

Status: DONE
Agent: opencode
Owns: `js/data/q-dataeng.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4707 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Review T4707 (phần mới: dataeng-025 → dataeng-029; nội dung HEAD dataeng-001 → 024 không đụng).
Không có lỗi kỹ thuật, markup hay chữ nước ngoài trong phần mới → Notes: "không có lỗi".
Các afirma rủi ro đã kiểm chứng qua tài liệu chính thức Apache Airflow + AIP-86 và đúng kiến thức Spark/Kafka/Delta-Iceberg:
- dataeng-025: Airflow 3.0 gỡ SLA, Deadline Alerts từ 3.1 (thử nghiệm), SyncCallback thêm 3.2; cron mặc định CronTriggerTimetable, logical_date = thời điểm kích hoạt — đúng.
- dataeng-026: Spark AQE defaults (shuffle.partitions=200, advisoryPartitionSize=64 MB, parallelismFirst=true), skew-join factor 5 / 256 MB, autoBroadcastJoinThreshold=10 MB, AQE không xử lý skew groupBy — đúng.
- dataeng-027: Debezium tombstone (tombstones.on.delete=true), schema history topic chính sách delete, max_slot_wal_keep_size, errors.tolerance=all — đúng.
- dataeng-028: Polars API (struct.is_duplicated, with_columns, filter) và luồng contract/quarantine/reconciliation — đúng.
- dataeng-029: Iceberg expire_snapshots/remove_orphan_files/rewrite_data_files, Delta VACUUM mặc định 7 ngày, field ID, column mapping, REPLACE PARTITION FIELD — đúng.
Markup: ~~~text, {{code}}, bảng, ### hợp lệ; không backtick/`${` trong template literal. Diff mới không có ký tự Trung/Nhật/Hàn.
node --check OK; node scripts/build-light-index.js đã chạy; node scripts/validate.js → OK.
