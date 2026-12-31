# T4764 — System design: 2 đề mới vào sd-problems.js

Status: DONE
Agent: claude
Reviewed-by: claude (adversarial fact-check subagent + integrator check)
Owns: `js/data/sd-problems.js`
After: T4737

Thêm **2 đề system design mới** vào `js/data/sd-problems.js` (id `sd-NNN` nối tiếp đề cuối). **Đọc kỹ 2–3 đề có sẵn** và giữ đúng schema (id, title, kind, level, prompt, phases, rubric, reference, followups, related) cùng độ sâu: yêu cầu chức năng/phi chức năng, ước lượng tải có phép tính, API, data model, kiến trúc (~~~seq cho luồng chính), deep dive điểm khó, trade-off, sự cố hay gặp. Đọc danh sách tiêu đề đề cũ để **không trùng**.

Đề: (1) **Hệ thống trả góp / BNPL**: duyệt hạn mức trong 3 giây, lịch trả nợ, nhắc nợ, phạt trễ hạn, đối soát với đối tác bán hàng. (2) **Hệ thống eKYC mở tài khoản online**: chụp CCCD + selfie, đọc chip NFC, hàng đợi duyệt thủ công, lưu ảnh an toàn, 50.000 hồ sơ/ngày.

> Vòng 14 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

> **Đã bão hoà, KHÔNG viết thêm câu về:** circuit breaker, idempotency key (cơ bản), Semaphore, structured concurrency, Redis distributed lock, token bucket rate limit (ở mức giải thích; riêng bài live-coding cài đặt thì được), cache stampede, phân trang keyset/OFFSET, bật virtual threads (spring.threads.virtual.enabled, pinning cơ bản), 4 golden signals, graceful shutdown / preStop / readiness-liveness probe (track devops đã có 12 bài, tới lesson-devops-035). Nếu ý được giao trùng các chủ đề này, chọn góc khác hẳn và ghi vào Notes.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x và 4.x (ghi rõ phiên bản khi khác nhau), Hibernate 6/7, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/sd-problems.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes

### Claude (31/12/2026)
## Notes (T4764)

**Đã thêm** vào `js/data/sd-problems.js` (vrepo):
- **sd-156** (bank, lead): *BNPL: sổ hạn mức tín dụng có giữ chỗ (hold): hạn mức dùng chung nhiều merchant, capture từng phần khi giao hàng, nhả khi huỷ/hết hạn, chỉ khôi phục khi tiền trả nợ đã chốt, hạ hạn mức giữa chừng*. related: banking-118, sql-080, sql-038, microservices-078.
- **sd-157** (bank, senior): *eKYC mở tài khoản sau chữ APPROVED: saga cấp phát qua core banking cũ (CIF, tài khoản, thẻ ảo, user ngân hàng số), timeout không rõ kết quả, khung EOD, thu hồi duyệt và đối soát*. related: microservices-095, microservices-022, spring-112, modern-012.

**Kiểm tra trùng.** Đã đọc tiêu đề và prompt của mọi đề BNPL/eKYC trong file, rồi grep từ khoá trong reference.
- BNPL đã có khoảng 15 đề:
  - Bản cơ bản: sd-040/043/055/068/080/094/112.
  - Các góc riêng: funding + quyết toán + thu hồi nợ (053), BNPL cho hoá đơn (054), platform nhiều ngân hàng (072), tất toán trước hạn (104), đổi trả và hoàn tiền một phần (106), kỳ đầu trừ hụt (116), QR trả góp tại quầy (137), vòng đời khoản vay (146).
  - Vì vậy các góc gợi ý dunning/collections và settlement/refund đều đã có.
  - Phần giữ hạn mức chỉ có câu UPDATE có điều kiện ở mức cơ bản (sd-055, sd-112, sdlc-014). Chưa đề nào viết về vòng đời hold (authorize, capture, void, expire), pending_restore chống bust-out, version cho quyết định hạn mức, bảng bút toán và đối soát bất biến. Tôi chọn góc **credit-limit ledger with holds**.
- eKYC đã có khoảng 13 đề:
  - Bản cơ bản: 041/044/056/069/081/095/113.
  - Các góc riêng: pKYC + AML (054), tự động hoá + forensics (073), vòng đời dữ liệu sinh trắc và xoá theo DSR (105), camera ảo/deepfake (107), một người nhiều hồ sơ + 1:N (117; sd-095 cũng có dedup 1:N), video liveness (147).
  - Vì vậy cả hai góc gợi ý thay thế (fraud/duplicate-identity, retention/DSR) đều đã có.
  - Bước tạo CIF/tài khoản trên core banking bị ghi out-of-scope ở hầu hết các đề. sdlc-015 chỉ có một bước nhỏ "gọi core bằng idempotency key", tức giả định core có idempotency. Tôi chọn góc **saga cấp phát với core không idempotent**: ghi ý định trước khi gọi, giao thức IN_DOUBT (chờ quá thời gian xử lý tối đa phía server rồi mới tra), lease + fencing, gắn CIF có sẵn, khung EOD, bù trừ theo ngữ nghĩa ngân hàng, đối soát core - thẻ - IAM.
- Không lấy số liệu hay cấu trúc từ sdlc-014/015. Công ty đều hư cấu (Sen Vàng Finance, Ngân hàng Phù Sa).
- Các chủ đề bão hoà (circuit breaker, idempotency key cơ bản, Redis lock, rate limit, SKIP LOCKED…) chỉ được nhắc khi cần, không giải thích lại.

**Kiểm tra đúng kỹ thuật:**
- Đoạn Java chuẩn hoá tên đã chạy bằng JDK 17: NFD xong vẫn còn "ĐANG", sau khi thay Đ thì ra "DANG THI HONG NGOC". Đây là bẫy chữ Đ (U+0110 không tách được bằng NFD).
- Các điểm PostgreSQL đã cân nhắc kỹ: dưới READ COMMITTED thì đánh giá lại WHERE sau khi chờ khoá; INSERT bảng con có FK lấy FOR KEY SHARE trên dòng cha (nên khoá hold trước khi insert capture); vế phải của SET dùng giá trị cũ; UNIQUE trên bảng partition phải chứa partition key; REPEATABLE READ cho đối soát; xung đột recovery trên standby.

**Lưu ý cho integrator:** cần chạy lại `build-search-index.js` và `build-related-index.js` khi tích hợp (validate báo hai file này đã cũ; một phần do dữ liệu của agent khác).

### Review phản biện

| id | lỗi | đã sửa |
|---|---|---|
| sd-156 | The fraud latency did not match across sections. Estimation and the phase guide use fraud = 50 ms (800 x 0,053 ~ 42 connections), but section 7's seq diagram and prose said fraud takes about 400 ms. | Seq step changed to 'PASS, p50 khoảng 50 ms'. Section 7 now says p50 is about 50 ms and p99 can reach 400 ms, refers back to the ~42-connection figure from section 3, and says the row lock is held for up to 400 ms. |
| sd-156 | The capture transaction compared expires_at > now() in Java, which contradicts the bullet 'Thời gian lấy từ DB' (always use DB now(), never the pod clock). | The capture SELECT now returns 'expires_at > now() AS not_expired', and the Java comment checks not_expired (giờ của DB). |
| sd-156 | Self-healing (releasing the customer's expired holds inside the checkout transaction) locked several hold rows with no rule. Two checkouts running at the same time for the same customer could lock those rows in crossed order and deadlock. | It now explicitly reuses the sweeper's FOR UPDATE SKIP LOCKED query and explains why skipping is safer than waiting. |
| sd-156 | Incident table said failover causes 'vài chục giây lỗi ghi' with RDS Multi-AZ as the example. A Multi-AZ DB instance (synchronous standby) usually fails over in 60–120 seconds. | Changed to 'Một đến hai phút lỗi ghi (RDS Multi-AZ DB instance thường failover trong 60–120 giây)'. Kept the point that the synchronous standby loses no committed transaction. |
| sd-156 | The text said 'đọc limit cũ' after the versioned UPDATE but did not say how. RETURNING gives only new values up to PostgreSQL 17, so the old limit cannot come from it. | It now says to read the old limit with SELECT limit_vnd ... FOR UPDATE right before the UPDATE, and notes that PostgreSQL 18 adds RETURNING old.col. |
| sd-156 | Reconciliation invariant 3 (pending = sum of POSTED principal_part) breaks when the partial early-restore policy from section 9 is used. | Invariant 3 now subtracts any portion restored early under the section 9 policy. |
| sd-156 | The estimate of 51.000 loans/day silently assumed one loan per hold, but the design creates one loan per capture. | Added the stated assumption (one capture per hold) and that split shipments make this a lower bound. No invented percentage. |
| sd-157 | Post-outage drain math was wrong. A 2h outage 'giữa chiến dịch' produced a 14.700 backlog (the whole 20:00–22:00 campaign), but the drain then assumed arrivals stayed at 2/s (5 - 2 = 3/s, 82 min). After 22:00 arrivals are only ~0,34/s. It also ignored the 22:55 EOD cutoff. | Recomputed in both the reference and the Estimation phase guide. Net drain ~4,66 case/s gives ~3.150 s ~ 53 min, ending around 22:53, close to the 22:55 cutoff. With the 10-minute ramp (~1.000 cases of capacity lost), about 340 cases wait past 00:30. Calculation: capacity 46.500 calls = 15.500 cases; demand 14.700 + 0,345 x 3.300 ~ 15.840. This is tied to the 'ngoài khung EOD' SLA and honest ETA. |
| sd-157 | The post-EOD drain of 6 minutes assumed full 15 TPS, while section 11 ramps from 5 to 15 TPS over 10 minutes. | Now gives both numbers. 1.700 cases need ~5.100 calls: about 6 minutes at full quota, about 9 minutes with the ramp (10 TPS average x 600 s = 6.000 calls). Finishes before 00:40, consistent with the 00:45 ETA example. Phase guide updated too. |
| sd-157 | Storage line said '190 MB/ngày, ~70 GB/năm kể cả core_call_log', but 190 MB x 365 = 69 GB already, before the call log. | Now 190 MB/day ~ 69 GB/year, plus core_call_log ~42.000 x 4 calls x ~200 B ~ 34 MB/day ~ 12 GB/year. |
| sd-157 | Partial UNIQUE logic was impossible. It said the second case for the same person 'INSERT lỗi và được chuyển NEEDS_REVIEW', but the row was never inserted. NEEDS_REVIEW is also inside the partial index (status NOT IN ACTIVATED, REVOKED), so it would violate the index too. | Rewritten. Insert with ON CONFLICT DO NOTHING; on 0 rows, look up by application_id. If found, it is a duplicate delivery and is ignored. If not, it is the same person: park the event in a separate table (provisioning_conflict) and send it to the ops console. Added an explicit note on why NEEDS_REVIEW cannot be used. |
| sd-157 | The worker claim query selected only PENDING, RUNNING and IN_DOUBT. WAITING_EOD cases (next_run_at = 00:30, and present in the case_ready index) would never be picked up again. | Added 'WAITING_EOD' to the claim query's status list. |
| sd-157 | The write-intent SQL had a COMMIT with no BEGIN, did not handle the step UPDATE matching 0 rows, and the result write (nhịp 3) did not say what happens on a version mismatch. It was also unclear how a step returns to FAILED for a re-create. | Added BEGIN and a '0 dòng => ROLLBACK, không gửi' comment for the step UPDATE. Nhịp 3 now runs in the same transaction as step DONE and core_call_log; on 0 rows it only logs the call and leaves the IN_DOUBT lookup to find the CIF. A sentence now defines FAILED as NOT_SENT or 'IN_DOUBT looked up twice, not found'; business errors go to NEEDS_REVIEW. |
| sd-157 | Overclaim: 'lần tra của worker mới sẽ thấy nó, vì đã chờ quá 120 giây kể từ lúc lời gọi cũ bắt đầu'. call_started_at is when the intent was committed, not when the request actually left. A worker that pauses after nhịp 1 can send late, and the core does not check fencing tokens. Separately, a batch of 20 claimed cases processed one by one can exceed the 90 s lease. | Added a 'Giới hạn của fencing' bullet. The version only protects writes to our own DB. Right before sending, the worker checks the monotonic clock (System.nanoTime()); if more than 5 s have passed since the nhịp 1 commit, it does not send, records NOT_SENT and resets the step to FAILED (version-checked). The remaining gap is covered by the 60 s margin and the second lookup. The lease bullet now says the 20 cases in a batch run in parallel under the adapter's concurrency cap, not one after another. |
| sd-157 | EOD example 'lệnh bắt đầu lúc 22:58 chạy tới 120 giây vắt qua 23:00' was off: 22:58 + 120 s is exactly 23:00. | Changed to 22:59, and stated that the 5-minute margin also covers ESB delay and clock skew. |
| sd-157 | The pivot section had ACTIVATE wait up to 2 minutes for AML screening, which alone can break the target of 90% usable within 2 minutes. | Wait cap is now 60 seconds, with a note that it must fit inside the 2-minute budget. |

**Còn lưu ý (không chặn):**
- sd-156: a DECLINED authorize is rolled back, so no hold row stays behind. If the merchant retries the same merchant_order_id, the request is evaluated again and may be APPROVED after limit frees up. This is acceptable but not discussed; I left it because it is a design choice, not a bug.
- sd-156: the RDS Multi-AZ failover figure (60–120 s) and 'PostgreSQL 18 adds RETURNING old.col' come from documentation I know, not checked online in this run. Both are standard facts.
- Both items still contain assumed operational numbers (vendor 120 s max server time, the real-life incident counts). They are labeled giả định đề or are fictional-company incident numbers, and they are consistent with each other.
- When integrating, the integrator must regenerate related-index.js and search-index.js (validate warns that both are stale; partly caused by other agents' data). Titles of sd-156/157 (195 and 177 chars) are long but match the length of sd-154/155.
