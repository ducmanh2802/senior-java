# T4671 — Rà soát chất lượng 6 câu hỏi trong q-scenario.js (chủ đề scenario)

Status: DONE
Agent: claude
Reviewed-by: claude (adversarial review)
Owns: `js/data/q-scenario.js`
Audit-ids: scenario-261 scenario-262 scenario-263 scenario-264 scenario-265 scenario-266

## Bối cảnh
Nội dung do model free viết, chưa được kiểm chéo có hệ thống. Task này rà soát đúng 6 id ghi ở dòng `Audit-ids:` (mỗi id chỉ được rà một lần, không chọn id khác).

## Việc cần làm
1. Đọc từng câu trong danh sách: `node scripts/qtool.js show js/data/q-scenario.js <id>...`. KHÔNG đọc cả file.
2. Với MỖI câu kiểm tra:
   - Đúng kỹ thuật Java 17/21, Spring Boot 3.x/4.x, Hibernate 6/7, PostgreSQL 15+, Kafka 3.x, AWS hiện hành: không bịa API/flag/giá trị mặc định, đúng cơ chế, số liệu hợp lý, không nói đã lỗi thời.
   - Markup đúng AGENTS.md mục 5 (không backtick, không `${`, ~~~ khối đóng mở đủ, ~~~seq/~~~flow đúng cú pháp).
   - Không lẫn chữ Trung/Nhật/Hàn hay từ nước ngoài lạc vào.
   - Đủ các phần theo mục 6: **Tóm tắt:**, ### Ví dụ đời thực, ### Trả lời mẫu khi phỏng vấn, > Senior tip:, follow.
   - Mỗi id phải có `### Trả lời mẫu khi phỏng vấn` dài **150–220 từ** (đếm thật); thiếu hoặc dưới 100 từ thì **thêm/viết lại** (giọng nói tự nhiên của ứng viên Senior).
   - Không có mục trùng lặp (ví dụ hai heading "Cơ chế" / hai "### Ví dụ đời thực"): gộp lại; không còn từ rác/chữ vô nghĩa, không còn dấu đầu dòng hỏng kiểu `+- ` (đổi thành `- `).
   - Mọi ~~~seq phải khai báo đủ actor ở dòng `actors:` (mọi tên xuất hiện trong mũi tên đều phải có trong danh sách).
3. **Chỉ sửa chỗ SAI/THIẾU.** Không viết lại cho hay hơn, không kéo dài cho đủ chữ, không xoá mục, không đổi id. Không chắc thì viết ở mức nguyên lý, bỏ chi tiết bịa. Số object trước/sau phải bằng nhau.

## Luật
- Đọc AGENTS.md (mục 4–6). Chỉ sửa file Owns, và chỉ các id trong Audit-ids (qtool `apply` với `@@ fix` an toàn nhất).
- Ngoại lệ cho luật "chỉ thêm": task rà soát được sửa nội dung có sẵn.
- Không commit.

## Nghiệm thu
`node --check js/data/q-scenario.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4671-audit-q-scenario-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

Rà soát 6 id trong `js/data/q-scenario.js` (T4671), gồm writer và reviewer đối kháng. Số object trước/sau: 266/266. So với HEAD, chỉ field `a` của đúng 6 id thay đổi; id, follow, tags giữ nguyên.

Đã kiểm chứng:
- Tài liệu chính thức: PostgreSQL (continuous-archiving, runtime-config-wal, sql-droptable, ddl-priv), async-profiler (ProfilingInContainer, CpuSamplingEngines, CHANGELOG), Debezium (eos: mặc định at-least-once), Spring RestClient.
- Mã nguồn Spring 6.1.0: `DefaultRestClient.toBodilessEntity()` có gọi `applyStatusHandlers()`.
- Chạy thật trên JDK 17:
  - RestClient (Spring 7.0.10) với server trả 504/400/200/chậm cho ra lần lượt HttpServerErrorException$GatewayTimeout, HttpClientErrorException$BadRequest, 200 OK, ResourceAccessException.
  - Stack khi regex backtracking thảm hoạ có Matcher.matches/find, cùng các frame Pattern$Loop.match, GroupHead, GroupTail lặp lại.
  - Cú pháp `jcmd <pid> JFR.start name=cpu settings=profile duration=… filename=…` chạy được.

Độ dài Trả lời mẫu, đếm thật (trước → sau): 261: 106 → 195 từ, 262: 83 → 187, 263: 64 → 194, 264: 73 → 183, 265: 52 → 185, 266: 59 → 188.

| id | lỗi | đã sửa |
|---|---|---|
| scenario-261 | (1) Code PITR chạy `pg_basebackup ... -R` SAU khi DROP: bản mới đã mất bảng, PITR không lùi được về trước lúc base backup kết thúc, còn `-R` tạo standby.signal. (2) Nhánh "failover replica standby" mâu thuẫn với pitfall: streaming replica đã apply DROP. (3) Lý do freeze "PITR target bị trượt" sai cơ chế. (4) "Bỏ quyền DROP": PostgreSQL không có quyền DROP riêng. (5) Trả lời mẫu chỉ 106 từ. (6) Reviewer: câu "chỉ owner/superuser mới DROP được" bỏ sót owner của schema và role thành viên của role owner (docs DROP TABLE, ddl-priv), nên biện pháp "role app không là owner bảng" chưa đủ. | Writer: khối bash dùng base backup 02:00 có sẵn, ghi postgresql.auto.conf (restore_command, recovery_target_time có +07, recovery_target_action=promote), tạo recovery.signal rồi pg_ctl start. Nhánh quyết định và bảng trade-off đổi sang delayed replica (recovery_min_apply_delay, pg_wal_replay_pause()). Sửa lý do freeze và pitfall: PITR đưa cả cluster về trước 15:00 nên ghi sau DROP phải reconcile. Trả lời mẫu viết lại. Reviewer: Ví dụ đời thực sửa thành "role app không còn là owner của bảng lẫn schema; chỉ owner bảng, owner schema, role thành viên của các role owner đó hoặc superuser mới DROP được". Trả lời mẫu sửa thành "không được là owner bảng hay schema" (195 từ). |
| scenario-262 | (1) `./profiler.sh` đã được thay bằng `asprof` từ async-profiler 3.0. (2) Câu "phân biệt CPU-bound với I/O wait" trên flame graph CPU gây hiểu sai. (3) Bảng ghi "Stack chứa Pattern.matcher" là sai chỗ. (4) Trả lời mẫu chỉ 83 từ. (5) Reviewer: cùng một sự cố, Ví dụ đời thực ghi fix bằng "JsonView projection" còn trả lời mẫu ghi "projection DTO". | Writer: đổi sang `asprof -d 60 -f ...`, kèm ghi chú bản 2.x dùng profiler.sh. Giải thích `-e cpu` chỉ thấy thời gian chạy trên CPU, muốn thấy chờ I/O hoặc lock thì dùng `-e wall`. Bảng đổi thành Matcher.matches/find với frame Pattern$Loop.match lặp lại. Trả lời mẫu viết lại. Reviewer: trả lời mẫu đổi thành "JsonView projection" cho khớp ví dụ (187 từ). Frame regex đã kiểm bằng JDK 17. |
| scenario-263 | (1) Code outbox có dòng không phải Java. (2) `deliveryLog.exists → continue` chặn luôn việc retry. (3) Chỉ bắt TimeoutException nên 5xx làm vỡ cả batch. (4) `markSent()` không được lưu vì publish() không có transaction. (5) Không claim khi chạy nhiều instance. (6) Ví dụ "timeout 3s" mâu thuẫn với khoảng cách 2s và log 504. (7) Trả lời mẫu chỉ 64 từ. (8) Reviewer: ví dụ vẫn gắn "timeout client chỉ 3s" vào nguyên nhân và để "tăng timeout 15s" đầu phần fix, trong khi 504 về sau 2s nên timeout client không gây ra lần trùng. | Writer: viết lại publish() bằng RestClient (Spring 6.1+ / Boot 3.2+): header Idempotency-Key cố định qua mọi lần retry, `retrieve().toBodilessEntity()`, `catch RestClientException`, `outboxRepo.save(e)`, comment ShedLock hoặc FOR UPDATE SKIP LOCKED. Ví dụ đổi thành gateway đối tác trả 504 sau khoảng 2s (2 lần 504 rồi 1 lần 200), thêm bước đối tác ack 202. Trả lời mẫu viết lại (194 từ). Reviewer: fix chính trong ví dụ là đối tác ack 202 (gateway hết trả 504), Idempotency-Key và Redis TTL 24h. Ghi rõ timeout 3s không gây ra lần trùng này nhưng vẫn quá ngắn nên nâng lên 15s. |
| scenario-264 | (1) `pg_basebackup -h prod` chạy sau DROP nên không PITR được, mâu thuẫn với ví dụ dùng base backup 14:00. (2) Ghi "tạo standby.signal" là sai: targeted recovery dùng recovery.signal. (3) Cửa sổ mất dữ liệu ghi "14:59:59 -> 15:00", lệch với ví dụ mất 1 phút. (4) "Revoke DROP privilege" không tồn tại trong PostgreSQL. (5) Trả lời mẫu chỉ 73 từ. (6) Reviewer: câu "chỉ owner/superuser mới DROP được" bỏ sót owner schema và role thành viên. | Writer: restore base backup 14:00 có sẵn. Comment đổi thành recovery.signal. Cửa sổ mất dữ liệu tính từ 14:59:59 tới lúc chặn ghi; ví dụ thêm mốc chặn ghi 15:01. Trả lời mẫu viết lại (183 từ). Reviewer: post-mortem sửa thành "không dùng role owner của bảng hay schema", kèm liệt kê đúng ai được DROP. |
| scenario-265 | (1) `./profiler.sh` đã lỗi thời. (2) Pitfall "pod đang bị probe nên kết quả sai" vô nghĩa về kỹ thuật. (3) "GC pause bị nhầm là CPU" diễn đạt sai. (4) "async-profiler cần perf_event, container phải có permission" thiếu cơ chế và cách xử lý. (5) Trả lời mẫu chỉ 52 từ. Reviewer: không thấy lỗi thêm. | Writer: đổi sang `asprof -d 60 -f flame.html <pid>`, kèm ghi chú bản 2.x. Pitfall đổi thành pod fail readiness đã bị rút khỏi Service. Sửa thành: CPU của GC thread (do allocation rate cao) bị nhầm là CPU của code nghiệp vụ. Chế độ cpu dùng perf_events; container hay bị seccomp hoặc perf_event_paranoid chặn, nên sửa seccomp, dùng `--fdtransfer` hoặc `-e ctimer` (mất kernel stack). Trả lời mẫu viết lại (185 từ). Reviewer: đã đối chiếu docs async-profiler, giữ nguyên. |
| scenario-266 | (1) Nguyên nhân 4 "CDC phát event nhiều lần do replication slot reset" mơ hồ, không nêu cơ chế. (2) Ví dụ "vì timeout 3s" mâu thuẫn với khoảng cách 2s và log 504. (3) Trả lời mẫu chỉ 59 từ. (4) Reviewer: giống 263, ví dụ vẫn để timeout client 3s trong nguyên nhân và "timeout 15s" đầu phần fix. | Writer: nguyên nhân 4 đổi thành Debezium at-least-once: connector restart hoặc crash trước khi lưu offset thì phát lại từ offset đã lưu gần nhất. Ví dụ đổi thành gateway trả 504 sau khoảng 2s, 2 lần 504 rồi 1 lần 200, đối tác ack 202. Trả lời mẫu viết lại (188 từ). Reviewer: sửa ví dụ giống 263: fix chính là ack 202 và Idempotency-Key; timeout 3s không gây ra lần trùng này nhưng vẫn nâng lên 15s. |

