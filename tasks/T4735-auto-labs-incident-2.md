# T4735 — 2 debug lab incident mới (OOM native, retry storm) vào labs-incident.js

Status: DONE
Agent: claude
Owns: `js/data/labs-incident.js`
After: T4724

Thêm **2 debug lab mới** vào `js/data/labs-incident.js` (id `lab-incident-NNN` nối tiếp số lớn nhất hiện có, tính cả 2 lab T4724 vừa thêm; đọc kỹ toàn bộ lab hiện có để không trùng).

Tình huống gợi ý (nếu trùng, chọn sự cố production khác chưa có và ghi Notes):
1. **Pod bị OOMKilled dù heap Java chưa đầy**: container limit 2Gi, heap Xmx 1,5Gi nhưng RSS vượt limit do direct buffer/native memory hoặc thread stack; artifact gồm sự kiện OOMKilled, số liệu memory pool/native, log; sửa cấu hình heap/native/direct memory và điều tra allocation.
2. **Retry storm khi downstream chậm**: 3 tầng service mỗi tầng retry 3 lần không backoff khi DB/đối tác chậm làm tải tăng 27 lần, timeouts dây chuyền; artifact log timeout + metrics; sửa retry một tầng, exponential backoff + jitter, timeout ngắn và cô lập.

Mỗi lab theo AGENTS.md mục 10: id `lab-<category>-NNN` nối tiếp, level senior, scenario mở đầu bằng bối cảnh hệ thống + triệu chứng + số liệu, artifacts giống thật (log/jstack/GC log/EXPLAIN…) mỗi artifact ≥ 200 ký tự và **tự nhất tất** với answer (tên thread, lock id, timestamp, số liệu khớp nhau), questions ≥ 2, hints ≥ 2 tăng dần, answer có Nguyên nhân gốc / Dẫn chứng trích dòng cụ thể / Cách sửa / Phòng ngừa, rubric ≥ 3 ý.

## Luật
- Đọc AGENTS.md trước (mục 4–6, 9, 10, 12, 16 tuỳ loại nội dung). **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ**; không lẫn chữ Trung/Nhật/Hàn.
- Trong nội dung đưa vào js/data: **không** dùng dấu huyền (backtick), **không** dùng chuỗi nội suy đô-la-mở-ngoặc của template literal; chỉ dùng markup AGENTS.md mục 5 (**đậm**, {{code}}, ###, bảng, ~~~java/sql/yaml/json/seq/flow).
- **Chỉ THÊM** nội dung mới vào đúng file Owns; không sửa mục đã có, không sửa file khác, không commit, không chạy git, không mở trình duyệt, không npm install.
- Trước khi viết: đọc nhanh nội dung hiện có của file/chủ đề để **không trùng ý** (qtool list/show, grep id + tiêu đề). Nếu ý được giao đã có, chọn góc gần nhất chưa có và ghi Notes.
- Kiến thức phải ĐÚNG: Java 17/21, Spring Boot 3.x và 4.x (ghi rõ phiên bản khi khác nhau), Hibernate 6/7, PostgreSQL 15+, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa API/flag/giá trị mặc định/số liệu; không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm chuẩn bị phỏng vấn Senior/Lead: giải thích từ gốc, từng bước, VÌ SAO, ví dụ cụ thể có số liệu khớp nhau.
- Debug lab: đọc kỹ mục 10; artifact và answer phải tự nhất quán; không sửa lab đã có.

## Nghiệm thu
`node --check js/data/labs-incident.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4735-auto-labs-incident-2.md` → `check-owned: OK`. KHÔNG commit.

Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi rõ id/nội dung đã thêm và các quyết định thay thế nếu có. KHÔNG commit.

## Notes

### Claude (31/12/2026)
## Notes (T4735, writer: claude)

**Đã thêm 2 lab vào `js/data/labs-incident.js`, nối sau lab-incident-087 (max id đã kiểm lại ngay trước khi chèn):**
- `lab-incident-088`: "Pod report-export bị Evicted lúc 02:47 dù RAM còn dư: file tạm không được xoá khi upload S3 lỗi 403, ổ đĩa node chạm ngưỡng ephemeral-storage" (senior, 5 artifact).
- `lab-incident-089`: "Ví điện tử ngừng ghi sổ 69 phút lúc 03:12: sequence int4 của ledger_entries chạm 2.147.483.647 dù bảng mới có 1,03 tỷ dòng" (senior, 4 artifact).

**Quyết định thay thế:** cả hai tình huống gợi ý đều đã có trong file. OOMKilled do native/direct memory có ở 014, 040, 042, 055. Retry storm 3 tầng có ở 002, 009, 033, cùng 030 và 001. Vì vậy chọn hai sự cố production cùng độ sâu mà chưa file lab hay câu hỏi nào có:
1. Kubelet evict pod vì ephemeral-storage, gần với gợi ý 1 ("pod chết dù heap chưa đầy") nhưng tài nguyên thiếu là đĩa. Bài này dạy phân biệt Evicted với OOMKilled, và Exit Code 137 do SIGKILL sau grace tối thiểu 2 giây của hard eviction.
2. Sequence int4 cạn vì `INSERT ... ON CONFLICT DO NOTHING` đốt nextval. Đã grep: `2147483647`, `integer out of range`, `MINVALUE`, `nodefs` đều chưa có trong bất kỳ lab nào.

**Số liệu nhất quán chính (088):**
- Ổ node 85886742528 byte; ngưỡng 10% = 8588674252 byte.
- Lúc evict còn trống 8320512Ki (7,94 GiB); container dùng 41875392Ki (39,94 GiB) = 2,6 GiB file ad-hoc + 107,1 phút × 0,348 GiB/phút + khoảng 0,04 GiB log.
- 0,348 GiB/phút = 4 worker × 285 MiB / 3,2 phút. Log: bytes=299431870 in 191.5 s. Grafana giảm 10,45 GiB mỗi 30 phút.
- RetryScheduler requeue 37 job/15 phút ≈ 8 worker × 15 / 3,2.
- Image GC lúc 02:36:12 (vượt 85%) muốn giải phóng 4586691030 byte để về 80%, không có image nào xoá được.
- Đợt hai: pod w6n3c bị evict 05:20:40 với 41857728Ki. Dữ liệu chụp lúc 05:14 (df 70G/11G/88%, du 38G, 139 file) và stats summary lúc 05:19:50 khớp tốc độ trên.

**Số liệu nhất quán chính (089):**
- est_rows 1.032.964.352, tức khoảng 1,11 tỷ id không có dòng nào.
- Delta sequence: khoảng 2,07 triệu/ngày trước 02/06 và khoảng 9,96 triệu/ngày sau đó; số dòng thật vẫn khoảng 2,07 triệu/ngày. Ngày 02/06 chỉ tính nửa ngày (6.731.450) vì deploy lúc 10:00.
- Đốt khoảng 7,9 triệu id/ngày ≈ 48 lượt × khoảng 164.000 dòng.
- Snapshot 17/10 lúc 23:59 còn 1.136.680 id = 6 lượt đối soát (985.908) + API ban đêm (18.360) + 132.412 dòng đề xuất (chunk 133, Batch entry 412) của lượt 03:00.
- Capacity review: 470.112.904 id, dự báo khoảng 810 ngày (khoảng cuối 03/2028).
- Sự cố kéo dài 4.173 giây × 1,48 giao dịch/giây = 6.176 giao dịch bị từ chối.
- Lệnh dải âm đầu tiên bị từ chối với "START value (1) cannot be greater than MAXVALUE (-1)"; bản sửa thêm START WITH.

**Kiểm tra (trong vrepo):** `node --check` OK; `build-light-index` OK; `validate.js` → OK — không có lỗi (incident 89), không lỗi hay cảnh báo nào nhắc tới labs-incident; `check-owned` chạy với bản copy của file task → `check-owned: OK`. Không có chuỗi đô-la-mở-ngoặc, backtick hay ký tự CJK trong phần mới; markup đã render thử qua `browser-shim`.

**Bàn giao (31/12/2026):** người dùng dừng Claude để tiết kiệm token. Bản writer nằm trong worktree, CHƯA review phản biện. Autopilot cần chạy review (T4735R) rồi verify + commit.
Reviewed-by: opencode (T4735R)
