# T4536 — 2 Debug lab Oracle: đọc execution plan để tìm vì sao query chậm (lab-sql-132, lab-sql-133)

Status: DONE
Agent: claude
Owns: `js/data/labs-sql-2.js`

## Bối cảnh
Lab sql mới thêm vào labs-sql-2.js (xem AGENTS.md mục 10 và bài mẫu trong file). Id lớn nhất hiện tại: lab-sql-131. Người học chuẩn bị phỏng vấn vị trí **Senior Python Data**, phải đọc hiểu và tối ưu SQL Oracle phức tạp.

## Việc cần làm
1. lab-sql-132 (senior): báo cáo tồn kho chạy từ 2 giây lên 9 phút. Nguyên nhân gốc: cột mã hàng VARCHAR2 so với tham số NUMBER, nên Oracle ép kiểu ngầm TO_NUMBER trên cột và bỏ qua index. Artifact: câu SQL, DBMS_XPLAN.DISPLAY_CURSOR (ALLSTATS LAST) có TABLE ACCESS FULL và dòng Predicate Information `filter(TO_NUMBER("ITEM_CODE")=:B1)`, mô tả bảng/index, số liệu A-Time/Buffers.
2. lab-sql-133 (lead): job đối soát đơn hàng ban đêm chậm dần sau một đợt nhập dữ liệu lớn. Nguyên nhân gốc: thống kê cũ làm E-Rows = 1 trong khi A-Rows = 2 triệu, optimizer chọn NESTED LOOPS chạy 2 triệu lần. Artifact: plan có Starts/E-Rows/A-Rows lệch rõ, kết quả truy vấn USER_TAB_STATISTICS (LAST_ANALYZED, NUM_ROWS cũ, STALE_STATS), log thời gian chạy job theo ngày.
Mỗi lab: scenario có số liệu, 2–3 artifact (content ≥ 200 ký tự, đúng định dạng DBMS_XPLAN của Oracle 19c), questions, hints ≥ 2 (tăng dần), answer (### Nguyên nhân gốc / ### Dẫn chứng trích dòng trong artifact / ### Cách sửa ngắn hạn và dài hạn / ### Phòng ngừa), rubric ≥ 3 ý, tags.

## Luật
- Đọc AGENTS.md mục 10 (Debug lab) và mục 5. Chỉ sửa file Owns và chỉ THÊM. Không commit. Dùng công ty HƯ CẤU.
- Artifact phải tự nhất quán: tên bảng, index, SQL_ID, plan hash value, số dòng, thời gian khớp nhau và khớp answer.
- Không có ký tự backtick, không có `${` trong template literal. Viết tiếng Việt CÓ DẤU đầy đủ (artifact giữ nguyên tiếng Anh như output thật).

## Nghiệm thu
`node --check js/data/labs-sql-2.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4536-auto-labs-sql-oracle-plan.md` → `check-owned: OK`. Xong: `Status: DONE`.

## Notes
- Đã THÊM 2 lab vào cuối `js/data/labs-sql-2.js` (diff chỉ thêm, 532 dòng), công ty hư cấu, Oracle 19c, artifact đúng định dạng DBMS_XPLAN ALLSTATS LAST / SQL*Plus:
  - **lab-sql-132 (senior)**: SaoKim Retail, báo cáo tồn kho 1,9 giây → 545,7 giây. Release 3.8 đổi tham số PL/SQL sang NUMBER, cột ITEM_CODE VARCHAR2(20) → `filter(TO_NUMBER("ITEM_CODE")=:B1)`, TABLE ACCESS FULL 26140 buffer/lần (so với INDEX RANGE SCAN 41 buffer). Artifact: diff + job Python (pandas đọc mã thành int64, mất số 0 đầu) + log; SQL*Plus tái hiện 2 plan (PHV 1984417130 / 2876512453); USER_TAB_COLUMNS, index, V$SQL 2 child, V$SQL_SHARED_CURSOR BIND_MISMATCH, V$SQL_BIND_CAPTURE.
  - **lab-sql-133 (lead)**: ChợNhanh, job đối soát đêm 4 phút → 2 giờ 52 phút sau đợt import sáp nhập. Thống kê PAY_SETTLE_STG gather lúc bảng rỗng rồi LOCK (NUM_ROWS 0, 12/06/2025, STALE_STATS YES) → E-Rows 1, A-Rows 2014K, NESTED LOOPS OUTER, Starts 2014K, Reads 1863K. Artifact: DISPLAY_CURSOR, USER_TAB_STATISTICS + ORA-20005 + tham số optimizer + script migration, log job theo ngày + AWR (cùng plan hash mọi đêm).
- Answer mỗi lab có: Tóm tắt, ### Nguyên nhân gốc, ### Dẫn chứng trích dòng trong artifact, ### Cách sửa ngắn hạn và dài hạn, ### Phòng ngừa, Trả lời mẫu, Senior tip. Đã đối chiếu số liệu chéo giữa artifact và answer (thời gian, buffer, số dòng, SQL_ID, plan hash).
- Kiểm tra: `node --check` OK; `node scripts/build-light-index.js` OK; validate trên bản HEAD + file này (thư mục tạm) → `OK — không có lỗi.`. Trong worktree chung, validate còn lỗi ở `bugs.js` (bug-007, bug-008: việc dở dang chưa commit của agent khác), không có lỗi nào ở `labs-sql-2.js`.
- Review Claude (integrator, 24/12/2026), đã đối chiếu lại toàn bộ số liệu (1% của 3.640.512 = 36.405; 3.640.512/84.960 ≈ 43; 403,48 ms × 1.350 ≈ 545 giây; log job khớp AWR từng ngày; Buffers/Reads cộng dồn đúng theo cây plan). Đã sửa trong `labs-sql-2.js`:
  - lab-sql-133 (Tóm tắt): khối lượng tăng 21 lần là do merchant của sàn sáp nhập chuyển sang cổng thanh toán chung (file quyết toán), không phải do đợt import; viết lại cho khớp scenario.
  - lab-sql-133 (Cách sửa, bước 2): bản review song song T4536R (kilo) đổi "ALTER SYSTEM CANCEL SQL có từ 18c" thành "12c" là SAI; lệnh này ra mắt ở Oracle 18c (trước 18c không có câu lệnh SQL riêng để huỷ một câu đang chạy ở session khác, thường phải KILL SESSION). Đã trả về 18c.
  - lab-sql-132: giữ thay đổi của T4536R đảo thứ tự hai lần chạy SQL*Plus (VARCHAR2 trước, NUMBER sau); đã kiểm child number, plan hash, Elapsed và predicate vẫn khớp nhau. Lưu ý: SQL_ID của SQL*Plus (f3w8n1q6z2k9d) khác SQL_ID của PL/SQL (8kq4m2v7xw3np), nên thứ tự cũ cũng không mâu thuẫn.
Reviewed-by: kilo (T4536R)
