# T3962 — Kiểm chứng số liệu các báo cáo audit đợt 1

Status: DONE
Agent: kilo
Owns: `docs/drafts/plan-v5/audit-verify-1.md`
Ngày kiểm tra: 17/12/2026 (giờ Việt Nam)

## 1. Phạm vi và phương pháp

- Đọc đủ 6 báo cáo `docs/drafts/plan-v5/audit-*.md`: `audit-content-java.md` (CJ-01..08),
  `audit-content-framework.md` (CF-01..12), `audit-content-arch.md` (CA-01..12),
  `audit-content-soft.md` (CS-01..08), `audit-tech-api.md` (TA-01..11),
  `audit-tech-perf.md` (TP-01..10). Tổng 61 mục.
- Đếm lại bằng Node, nạp data theo `scripts/browser-shim.js` (không mở trình duyệt, không server nền,
  không npm install). Với mỗi file `js/data/*.js`, `require` riêng và bắt lỗi riêng để một file hỏng
  không làm mất số của các file khác.
- Đếm bằng: `window.QUESTIONS` / `window.QUIZ` / `window.LESSONS` sau khi nạp; đếm `id`, `topic`,
  `level`, `seen`, `refs`, độ dài `a`; `fs.statSync` cho kích thước file; `git show HEAD:<file>`
  cho hai file đang bị sửa qua lại (xem mục 3).
- Không sửa file data/core/view/index. Chỉ ghi file trong Owns. Không commit, không stash/checkout/reset.
- Lưu ý môi trường: tại thời điểm kiểm tra, `js/data/q-banking.js` (dòng ~5130) và
  `js/data/sd-problems.js` (dòng ~20252) đang có lỗi cú pháp do người khác đang sửa (file đang bị
  ghi đè giữa chừng). Vì vậy:
  - banking: dùng bản `HEAD` (171 câu hỏi, toàn topic `banking`);
  - sd-problems: dùng bản `HEAD` (`window.SD_PROBLEMS` 127 object / 123 id unique; bản working tree
    có 129 chuỗi `id: 'sd-...'` theo grep nhưng không nạp được do lỗi cú pháp "Unexpected end of input");
  - `node scripts/validate.js` hiện exit 1 do chính lỗi cú pháp hai file này (làm mất banking nên
    các `related banking-*` ở lessons/path/projects không khớp) và do `index-light.js`,
    `related-index.js`, `search-index.js` chưa được rebuild. Đây không phải lỗi của file này.

## 2. Kết quả nhanh

- 61 mục: **37 đúng**, **14 một phần**, **10 sai**.
- Bốn mục đã biết sai đều đúng là sai: CJ-01 (Java 25 LÀ LTS), CF-01 (jpa có 40 bài), CF-02
  (security có 87 quiz), CA-08 (aws có 143 quiz).
- Kiểm tra CA-02 cho kết quả mạnh hơn dự kiến: 10 file cert không phải AWS mà là chứng chỉ
  **Claude của Anthropic** (CCA-F, CCAO-F, CCAR-P, CCDV-F), và topic `claude` là topic được thiết
  kế cho đúng chủ đề này (`topics.js`: "Claude Developer (CCDV-F)"). Đề xuất "sửa `topic` sang aws"
  của CA-02 là **sai**; cần giữ `claude` (hoặc tách riêng nhóm cert, không đẩy sang aws).
- CJ-01 sai cả về kỹ thuật lẫn bằng chứng: chỉ **2** câu (modern-089, modern-091) có cụm
  "Java 25 LTS", không phải 3; jvm-076 chỉ nhắc Java 25 cho StructuredTaskScope, không nói LTS.
  Hai câu đó thực tế **đúng** vì Java 25 là LTS (GA 16/9/2025).

## 3. Bảng kiểm chứng theo báo cáo

### 3.1 `audit-content-java.md` — CJ-01..CJ-08

| Mã | Kết luận audit | Số đếm thật | Đúng/Sai/Một phần | Ghi chú |
|---|---|---|---|---|
| CJ-01 | Java 25 không phải LTS; GA 16/9/2025 sai; 3 câu viết "Java 25 LTS"; đề xuất sửa thành non-LTS và GA 9/2026 | Java 25 **là** LTS, GA 16/9/2025; chỉ 2 câu (modern-089, modern-091) có "Java 25 LTS"; jvm-076 nhắc Java 25 nhưng không nói LTS | **Sai** | Kết luận kỹ thuật ngược. Hai câu modern-089/091 đang đúng, không cần sửa; đề xuất sửa sẽ gây lỗi. Chỉ 2 bằng chứng, không phải 3. |
| CJ-02 | patterns 12 câu (4/6/2), 32 quiz, 10 lesson; core 128, jvm 111, concurrency 117, modern 99, collections 73, kotlin 68, primer 37; 8 chủ 645 | patterns 20 (6/10/4), 32 quiz, 10 lesson; modern 102; 8 chủ 656 (mid 140/senior 374/lead 142) | **Một phần** | Kết luận "patterns mỏng nhất" đúng (20, nhỏ nhất cả 8 chủ). Số cũ: 12→20, 99→102, 645→656. |
| CJ-03 | concurrency 14/77/26, jvm 14/69/28, modern 14/55/30, primer 30/6/1; tổng 138/367/140 | concurrency 14/77/26 ✓, jvm 14/69/28 ✓, modern 14/**58**/30, primer 30/6/1 ✓; tổng 140/374/142 | **Một phần** | Xu hướng thiếu mid đúng; số modern và tổng lệch nhẹ. |
| CJ-04 | kotlin 68 + 100 quiz, 0 lesson; primer 37 + 25 quiz, 0 lesson; lesson concurrency 42, jvm 50, modern 25, collections 25, core 16, patterns 10 | kotlin 68/100/0 ✓, primer 37/25/0 ✓; concurrency 42 ✓, jvm 50 ✓, modern 25 ✓, collections **27**, core 16 ✓, patterns 10 ✓ | **Đúng** | Chỉ collections 25→27; kết luận "thiếu bài ở primer/kotlin" đúng. |
| CJ-05 | chỉ 3/645 câu có `seen`: collections-003, modern-001, concurrency-118 | **14** câu có `seen`; concurrency-**115** (không phải 118); các topic: ai 1, behavioral 2, db 2, design 1, jpa 1, microservices 1, osnet 1, spring 1, testing 1 | **Sai** | Số 3/645 cũ. 14 câu là thực tế; id concurrency-118 không tồn tại (là concurrency-115). |
| CJ-06 | 0 câu `lang: 'en'` trong 8 chủ kỹ thuật Java | 333 câu `en`, **tất cả** topic `english`; 0 trong 8 chủ | **Đúng** | Kết luận đúng; con số 329→333 (đã có thêm). |
| CJ-07 | refs: core 39, collections 23, modern 26, concurrency 47, jvm 36, patterns 12; kotlin 0/68, primer 0/37 | core 39 ✓, collections 23 ✓, modern 26 ✓, concurrency **46**, jvm **34**, patterns **20**, kotlin 0 ✓, primer 0 ✓ | **Một phần** | Kết luận kotlin/primer 0 refs đúng; 3 số cũ (47→46, 36→34, 12→20). |
| CJ-08 | mẫu 6 câu (primer-001, core-001, modern-004, concurrency-007, jvm-002, patterns-001) đủ tiêu chí, dài 5.165–8.630 | 6/6 đủ **Tóm tắt**, `###`, `Ví dụ đời thực`, `Trả lời mẫu khi phỏng vấn`, `Senior tip`; dài 5.165–8.630 (concurrency-007 8.630, jvm-002 8.079) | **Đúng** | Mẫu và độ dài khớp. |

### 3.2 `audit-content-framework.md` — CF-01..CF-12

| Mã | Kết luận audit | Số đếm thật | Đúng/Sai/Một phần | Ghi chú |
|---|---|---|---|---|
| CF-01 | jpa 116 câu nhưng chỉ 2 bài học (both advanced); spring 36/153, security 22/139, db 23/83 | jpa 116 câu ✓ nhưng **40 bài** (không phải 2); spring 37/153, security 22/**158**, db 29/83 | **Sai** | Đã biết trước: jpa có 40 lesson. Kết luận "jpa thiếu bài" sai; đề xuất thêm 4–6 bài là thừa. |
| CF-02 | security 139 câu, `quiz.js` chỉ 8 câu (sql 32, spring 28, db 24) | security 158 câu; `quiz.js` 8 đúng, nhưng tổng security **87** quiz (quiz-ops 29 + quiz-spring 50 + quiz.js 8) | **Sai** | Đã biết trước: security có 87 quiz. Audit chỉ đếm `quiz.js` mà không cộng các file khác; đề xuất thêm 12–15 quiz là thừa. |
| CF-03 | q-spring-data: SB4 22, SB3 106, SB2 10; Hibernate 7/6/5 = 3/96/16; Jakarta EE 11/10 = 10/2; lessons-spring SB2 11, Hibernate5 3 | q-spring-data **đúng hết** (22/106/10, 3/96/16, 10/2, Java8 3); lessons-spring SB2 11 ✓, Hibernate5 **0** | **Một phần** | Phần q-spring-data chính xác; nhầm Hibernate 5 trong lessons-spring (0, không phải 3). |
| CF-04 | độ dài TB: sql 6.956, db 6.546, security 6.364, spring 6.244, jpa 5.258, api 5.944, frontend 4.664; >5.000: spring 105, sql 98, security 101 | TB: sql 6.955, db 6.567, security 6.757, spring 6.244, jpa 5.296, api 5.852, frontend 4.711; >5.000: spring 105 ✓, sql 98 ✓, security **117** | **Một phần** | Các TB gần đúng (lệch vài chục); security >5.000 là 117 không phải 101. Kết luận "nhiều câu >5.000" đúng. |
| CF-05 | refs 0 ở sql/frontend; seen 0 ở sql/frontend/api/security; chỉ spring 2, jpa 3, db 3 | refs 0 ở sql/frontend ✓; seen 0 ở sql/frontend/api/security ✓; spring **1**, jpa **1**, db **2** | **Một phần** | Kết luận "refs/seen hiếm" đúng; số seen cũ (2/3/3 → 1/1/2). |
| CF-06 | mid %: spring 13 (20/153), jpa 9 (10/116), sql 11 (16/140), db 23 (19/83), frontend 9 (4/46), api 16 (16/97), security 11 (15/139) | spring 20/153 13% ✓, jpa 10/116 8,6% ✓, sql 16/140 11,4% ✓, db 19/83 22,9% ✓, frontend 4/46 8,7% ✓, api 16/97 16,5% ✓, security 15/**158** 9,5% | **Đúng** | Security dùng mẫu số 158 nên 9,5% chứ không 11%; xu hướng mid thấp đúng. |
| CF-07 | frontend 46 câu, 6 bài, 20 trắc nghiệm | 46 ✓, 6 ✓, quiz **150** (quiz.js 20 + quiz-gaps 130) | **Sai** | Con số 20 chỉ là `quiz.js`; frontend có 150 quiz. Đề xuất thêm 10 câu/4–6 bài là thừa. |
| CF-08 | sql 140 câu; sql-005/006/007/016 là câu viết query, cần block `~~~sql` và giải thích mệnh đề | sql 140 ✓; cả 4 id đều tồn tại ✓ | **Đúng** | Kết luận đúng; nội dung "cần giải thích từng mệnh đề" là đề xuất, chưa kiểm đáp án từng câu. |
| CF-09 | CONTENT-GAPS: WebFlux 7/44/0, Reactor 3/38/0, R2DBC 0/13/0, Gateway 1/11, Config 0/11 | `docs/CONTENT-GAPS.md` dòng 37/48 có đúng các số này | **Đúng** | Đây là trích CONTENT-GAPS, không phải đếm data trực tiếp; số liệu khớp nguồn. |
| CF-10 | q-security: OAuth2 65, OIDC 35, JWT 201; lessons-security 22 | OAuth2 65 ✓, OIDC **38**, JWT **203**, lessons-security 22 ✓ | **Đúng** | OIDC/JWT lệch 3/2 nhưng không đổi kết luận. |
| CF-11 | CONTENT-GAPS: Testcontainers 17/91/4, slice 10/26/0 | `docs/CONTENT-GAPS.md` dòng 38 có đúng | **Đúng** | Trích đúng nguồn. |
| CF-12 | q-spring-data: SB2 10, Hibernate5 16, Jakarta EE10 2, Java8 3; lessons-spring SB2 11, Hibernate5 3 | q-spring-data **đúng hết**; lessons-spring SB2 11 ✓, Hibernate5 **0** | **Một phần** | Như CF-03: nhầm Hibernate 5 trong lessons-spring. |

### 3.3 `audit-content-arch.md` — CA-01..CA-12

| Mã | Kết luận audit | Số đếm thật | Đúng/Sai/Một phần | Ghi chú |
|---|---|---|---|---|
| CA-01 | scenario 254 câu, không có `lessons-scenario.js`; chủ đề khác ≥12 lesson | scenario **260**; không có `lessons-scenario.js` ✓ | **Đúng** | Số 254→260; kết luận đúng. |
| CA-02 | quiz-claude.js 1 câu (qz-claude-220); 1.120 entry `topic: 'claude'`; 1.119 trong 4 nhóm **AWS** cert (cca 306, ccao 198, ccap 365, ccdv 250); đề xuất đổi sang `aws` | quiz-claude.js 1 ✓; 10 file cert có **1.209** entry, tất cả `topic: 'claude'` (cca 306, ccao 288, ccap 365, ccdv 250) + 1 = **1.210**. Đây là chứng chỉ **Claude/Anthropic**, không phải AWS; 90 entry trong `quiz-ccao-2.js` dùng `topic: "claude"` kép nên grep đơn quote chỉ thấy 1.119 | **Sai** | Đã kiểm kỹ: CCA-F/CCAO-F/CCAR-P/CCDV-F là chứng chỉ Claude của Anthropic. Topic `claude` tên "Claude Developer (CCDV-F)" và là chủ đề đúng cho các bài cert; đổi sang `aws` sẽ sai. Vấn đề thật là topic claude có 1.210 quiz so với 48 câu hỏi, không phải gán nhầm. |
| CA-03 | lessons: microservices 49/50 senior, banking 43/46, ai 19/22, design 8/9, architecture 10/14 | microservices 50 (**49** senior/1 lead), banking 48 (**45**/3), ai 24 (**21**/1/2), design 29 (**24**/2/3), architecture 14 (**10**/4/0) | **Một phần** | Xu hướng senior-heavy đúng; số cũ, design 9→29 là lệch lớn. |
| CA-04 | sd-problems 124 đề: 90 senior/34 lead/0 mid; bank 45, fintech 2, enterprise 9, bigtech 66, obs 1, streaming 1 → 47 bank/fintech | bản `HEAD`: **127** object/123 id unique; 93 senior/34 lead/0 mid; bank 44, fintech 4, enterprise 9, bigtech 66, obs 1, streaming 1, manufacturing 1, ecommerce 1 → bank+fintech **48** | **Một phần** | Không mid và senior/lead chiếm đa số đúng; số lượng/phân kind lệch (working tree đang 129 id, đang sửa). |
| CA-05 | không có quiz-aws/banking/microservices/scenario/ai/devops.js; chỉ quiz-claude 1, quiz-design 221, quiz-osnet 58; tổng 3.954 | Không có các file đó đúng ✓, nhưng còn quiz-ops 401, quiz-java 568, quiz-spring 573, quiz-gaps 362, quiz-ckad 80, quiz-autotest 90, quiz-patterns 32, quiz.js 384; quiz-design **236** (221 id đơn quote + 15 key kép), quiz-osnet 58 ✓; tổng **3.994** | **Một phần** | "Không có file riêng" đúng; danh sách "chỉ có" và tổng 3.954 cũ; quiz-design 221 là số đếm bỏ 15 id key kép. |
| CA-06 | osnet 41/17/58; devops 285/26 | osnet 41/17/58 ✓; devops **288**/26 | **Đúng** | Devops 285→288, không đổi kết luận. |
| CA-07 | q-system-design 190; lessons-design 9, architecture 14 | q-system-design **205** (design 106 + architecture 99); lessons-design **29**, architecture 14 | **Sai** | Design có 29 bài không phải 9; q-system-design 205. |
| CA-08 | aws 147 câu, 12 bài, không quiz-aws.js | 147 ✓, 12 ✓, không quiz-aws.js ✓; nhưng aws quiz **143** (quiz-ops 135 + quiz.js 8) | **Sai** | Đã biết trước: aws có 143 quiz. Đề xuất tạo quiz-aws.js 20 câu là trùng. |
| CA-09 | lessons-ai 22, claude 20; q-ai 180, q-claude 48 | ai **24**, claude 20 ✓; q-ai **186**, q-claude 48 ✓ | **Đúng** | Số cũ nhẹ; kết luận đúng. |
| CA-10 | q-banking 171, lessons-banking 46 | banking 171 ✓ (bản HEAD; working tree đang lỗi cú pháp); lessons-banking **48** | **Đúng** | 46→48; kết luận đúng. |
| CA-11 | q-microservices 165, lessons-microservices 50 | **168**, 50 ✓ | **Đúng** | 165→168; kết luận đúng. |
| CA-12 | validate cảnh báo `related-index.js`/`search-index.js` cũ | `node scripts/validate.js` cảnh báo cả hai ✓ (cả `index-light.js`) | **Đúng** | Cần integrator chạy `build-related-index.js` và `build-search-index.js`. |

### 3.4 `audit-content-soft.md` — CS-01..CS-08

| Mã | Kết luận audit | Số đếm thật | Đúng/Sai/Một phần | Ghi chú |
|---|---|---|---|---|
| CS-01 | chỉ testing 28 và autotest 15 bài; không có lessons-behavioral/english/remote | lessons-testing 28 ✓, autotest 15 ✓; không có 3 file đó ✓ | **Đúng** | Kết luận đúng. |
| CS-02 | behavioral 113 (18/59/36), english 329 (50/220/59), testing 93 (15/57/21) | behavioral **139** (25/72/42), english **333** (50/223/60), testing 93 (15/57/21) ✓ | **Một phần** | Testing đúng; behavioral/english tăng (113→139, 329→333); xu hướng mid thấp đúng. |
| CS-03 | refs/seen: testing 8/1, behavioral 8/2, english 0/0, remote 0/0, autotest 128/0 | testing **6**/1, behavioral 8/2 ✓, english 0/0 ✓, remote 0/0 ✓, autotest **45**/0 | **Một phần** | Kết luận refs/seen hiếm đúng; testing 8→6, autotest 128→45. |
| CS-04 | autotest 45 câu, 90 quiz, 15 bài | 45/90/15 ✓ | **Đúng** | Khớp. |
| CS-05 | q-remote hard-code Upwork 10%, 25.000 VND/USD, Connects, không gắn thời điểm | Có 10% (32 lần), 25.000 (3 lần), Connect (144), Upwork (356); 25.000 được ghi "tỷ giá giả định", nhưng 10% ghi "cố định" | **Một phần** | Số liệu có thật; 25.000 đã ghi giả định, phần "10% cố định" là chỗ nên gắn thời điểm/nêu cơ chế. |
| CS-06 | star-stories 19, senior 12/mid 3/lead 3; Mentoring 1, Thuyết phục 1; các theme 2–3 | **23 story thật** (star-001..023; `star-NNN` chỉ là placeholder trong comment), levels 5/13/5; Mentoring 3, Thuyết phục 3, Sự cố production 3, các theme còn 2 | **Sai** | 19→23 story; level lệch; Mentoring/Thuyết phục 3 không phải 1. |
| CS-07 | drills-qa 241, shadow 325, term 240 → 806 (không phải 744) | 241/325/240 = **806** id duy nhất | **Đúng** | Khớp; 744 là số cũ. |
| CS-08 | chỉ q-english có `lang: 'en'` (329); 0 ngoài english | 333 `en`, tất cả topic `english`; 0 ngoài ✓ | **Đúng** | 329→333; kết luận đúng. |

### 3.5 `audit-tech-api.md` — TA-01..TA-11

| Mã | Kết luận audit | Số đếm thật | Đúng/Sai/Một phần | Ghi chú |
|---|---|---|---|---|
| TA-01 | 11 route file (status, run, pay, pay-webhook, me, news, grade, jd, interview, coach, cron-news) + 4 helper; 11/12, còn 1 chỗ | **12** route file (thêm `digest.js`) + 4 helper (`_lib`, `_claude`, `_feeds`, `_pay-reconcile`) = 16 file; 12/12 giới hạn Hobby, **không còn** chỗ trống | **Sai** | Thiếu `digest.js` trong danh sách; 12 route đã chạm trần, không thể thêm hàm thứ 12. |
| TA-02 | scripts có test-lessons/algs/bugs/cleancode/clean/ai-shape/providers/openrouter/sync/rls, không có test api/ | Có test-ai-shape/algs/bugs/clean/cleancode/lessons/new-lessons/openrouter/providers/sync; **không** test-rls và **không** test api/ | **Đúng** | Kết luận chính đúng; danh sách lệch (thiếu test-rls, có test-new-lessons). |
| TA-03 | `api/_lib.js` rateLimited dùng Map hits dòng 43–49, comment best-effort | `rateLimited` quanh dòng 44 | **Đúng** | Số dòng gần khớp. |
| TA-04 | `js/core/ai.js` 173–174 passcode trong localStorage | 173–174 | **Đúng** | Khớp. |
| TA-05 | `api/interview.js` 30–31 `secret()` fallback | 30–31 | **Đúng** | Khớp. |
| TA-06 | `js/core/ai.js` `call()` 180–215 không `AbortSignal` | `call()` bắt đầu ~180, không có timeout trong phạm vi | **Đúng** | Kết luận đúng. |
| TA-07 | `api/digest.js` dòng 23, `api/news.js` dòng 15, `auth:false` | 23 ✓, 15 ✓ | **Đúng** | Khớp. |
| TA-08 | `api/_lib.js` `send()` 30–35 chỉ Cache-Control/Content-Type | `send`/Cache-Control dòng 30–33 | **Đúng** | Số dòng gần khớp. |
| TA-09 | `api/run.js` 60–102 Wandbox, retry 3, 25s (dòng 69); `_lib` RUN_LIMITS 164–206/192–198; không hiển thị remaining | Wandbox ~57–70, retry 3, tổng 30s; `compile` dùng `AbortSignal.timeout(25000)` ở **dòng 36**; `RUN_LIMITS` dòng 164, `consume_run_quota` 177–204 | **Đúng** | Thực thể/dáng đúng; 25s là timeout của `compile` (dòng 36), không phải dòng 69. |
| TA-10 | `api/_claude.js` `askJson` failover 3 provider, `retry_after` 176–178; client không dùng | `retry_after` dòng 177, `askJson` 239 | **Đúng** | Khớp. |
| TA-11 | `api/me.js` DELETE chỉ guard, xóa user dòng 16, không xác nhận lại | dòng 16 là `DELETE /auth/v1/admin/users/...` | **Đúng** | Khớp. |

### 3.6 `audit-tech-perf.md` — TP-01..TP-10

| Mã | Kết luận audit | Số đếm thật | Đúng/Sai/Một phần | Ghi chú |
|---|---|---|---|---|
| TP-01 | nhóm questions 26.7 MB/23 file, quiz 8.2 MB/22 file; route quiz nạp quiz group khi bắt đầu | questions 27.283 KB, quiz 8.324 KB (`check-budget` hiện); 23/22 file ✓ | **Đúng** | Số cũ (+556/+117 KB); kết luận questions là khối lớn nhất đúng. |
| TP-02 | `#/learn` và `#/path` nạp toàn bộ lessons 13,0 MB/24 file; check-budget ghi 917/1.017 KB vì manifest chưa tính | lessons 13.079 KB/24 file ✓; `learn.js:300,382` và `path.js:105` gọi `App.lessons()`; check-budget learn 925/path 1.024 không gồm lessons | **Đúng** | Kết luận đúng; 13,0→13.079 MB. |
| TP-03 | `js/data` 146 file, 65.777 KB raw (~64,2 MB), check-budget 70.753 KB | 146 file ✓; tổng 68.431.801 byte = **66.828 KiB (65,26 MiB)**; check-budget TOTAL 71.883 KB | **Một phần** | 146 file đúng; dung lượng cũ (thêm ~1 MB do q-banking/sd-problems). |
| TP-04 | shell 395 KB (18+4+322+51, budget 410); dashboard 1.272 KB (budget 1.500) | eager 395 KB ✓ (budget 410); dashboard data 799 + shell 395 = **1.194 KB** | **Đúng** | Shell 395 đúng; dashboard 1.272→1.194, vẫn dưới 1.500. |
| TP-05 | index-light 661.716 byte (~646 KB), lớn nhất group index, load mọi route | index-light 669.595 byte = **653,9 KB**; check-budget index 654 KB | **Đúng** | Đã tăng ~8 KB; kết luận lớn nhất/load mọi route đúng. |
| TP-06 | search-index 815.752 byte (~797 KB), không trong prefetch `['index','glossary','related']` | 815.752 byte ✓; prefetch đúng | **Đúng** | Khớp. |
| TP-07 | bank/spring,jpa,db 3.541 KB; q-spring-data 2.623 KB là lớn nhất | 3.556 KB; q-spring-data **2.630,8 KB** và là file lớn nhất `js/data` | **Đúng** | Số lệch ~15 KB; thứ tự lớn nhất đúng. |
| TP-08 | route quiz 646 KB; quiz group 8.207 KB; thiếu progress | route quiz 654 KB; quiz group 8.324 KB | **Đúng** | Số cũ; gợi ý thêm progress ở `js/views/quiz.js` vẫn hợp lý. |
| TP-09 | sdlc 1.302 KB; sd 2.793 KB; sd-problems 1.875 KB là file lớn thứ 4 | sdlc 1.302 ✓; sd **2.885** KB; sd-problems **1.960,2 KB**, lớn thứ 4 (q-spring-data 2.631, q-devops 2.384, q-java 2.012) | **Đúng** | Đơn vị "KB" trong audit là MB; sd 2.793→2.885. |
| TP-10 | labs 5.050 KB/6 file; labs-gc 1.109 KB; route max 2.265 (budget 2.500) | labs 5.130 KB/6 file ✓; labs-gc 1.109 ✓; max labs route ≈2.282 (index 654 + labs-thread 1.118 + glossary 271 + related 239), dưới 2.500 | **Đúng** | labs 5.050→5.130; max ~2.265→~2.282, vẫn dưới ngân sách. |

## 4. CA-02 — kiểm chứng kỹ các file cert

| File | Chứng chỉ (theo header) | Số câu | `topic` |
|---|---|---|---|
| `quiz-cca-1..5.js` | CCA-F (Claude Certified Architect – Foundation) | 77+55+55+51+68 = **306** | `claude` (câu đơn) |
| `quiz-ccao-1.js`, `quiz-ccao-2.js` | CCAO-F (Claude Certified Associate – Foundations) | 105 + 183 = **288** | `claude` (ccao-2: 93 đơn + 90 kép) |
| `quiz-ccap-1.js`, `quiz-ccap-2.js` | CCAR-P (Claude Certified Architect – Professional) | 145 + 220 = **365** | `claude` |
| `quiz-ccdv-1.js` | CCDV-F (Claude Certified Developer – Foundations) | **250** | `claude` |
| `quiz-claude.js` | câu chung (qz-claude-220) | **1** | `claude` |
| **Tổng** | | **1.210** | |

Kết quả:

- Đây là **chứng chỉ Claude của Anthropic**, không phải AWS. Các header ghi rõ
  "CCA-F", "CCAO-F", "CCAR-P", "CCDV-F". Không file nào trong nhóm này là AWS.
- Topic `claude` trong `topics.js` là "Claude Developer (CCDV-F)" — tức topic được thiết kế cho
  đúng nhóm cert này. Gán `topic: 'claude'` là **hợp về ngữ nghĩa**; nó không phải "gán nhầm".
  Đặc biệt 90 entry trong `quiz-ccao-2.js` dùng `topic: "claude"` (quote kép), nên một grep
  chỉ tìm `topic: 'claude'` (đơn) đếm được 1.119, bỏ sót 90 → 1.119 + 90 = 1.209, cộng
  `quiz-claude.js` 1 = 1.210. Con số 1.120/1.119 của audit là artifact của grep, không phải dữ liệu.
- Vấn đề thực tế (nếu cần xử lý): topic `claude` có 1.210 quiz nhưng chỉ 48 câu hỏi, nên thống
  kê "độ phủ" bị chi phối bằng bank cert. Cách làm hợp lý: giữ topic `claude`, hoặc tách một
  topic/tag `claude-cert` cho bank cert; **không** đẩy sang `aws` (sẽ sai chứng chỉ).
- `validate.js` báo `claude 1.210 trắc nghiệm` là đúng với dữ liệu, không phải lỗi schema.

## 5. CJ-01 — Java 25 có phải LTS?

- Java 25 là **LTS**, phát hành 16/9/2025. Chu kỳ LTS: Java 17 (2021), 21 (2023), **25 (2025)**,
  kế tiếp 27 (2027). Java 21 và 25 đều là LTS; 25 không phải "phiên bản intermediates 6 tháng".
- FFM (JEP 454) final từ Java 22; ScopedValue (JEP 506) final từ Java 25. Phần này của audit đúng,
  chỉ khẳng định "LTS" và ngày GA bị sai.
- Bằng chứng thực tế: `modern-089` và `modern-091` viết "Java 25 LTS (9/2025)" — đúng. `jvm-076`
  nhắc Java 25 cho StructuredTaskScope API redesign, không nói LTS. Vì vậy đề xuất "sửa 3 câu"
  của CJ-01 sẽ **gây lỗi**: chỉ 2 câu thật và chúng đúng.
- Hành động đúng: không sửa câu hỏi; nếu cần, chỉ rà soát các chỗ nói "Java 25" để đảm bảo không
  có chỗ nào gọi 25 là non-LTS (hiện không có).

## 6. Ghi chú và việc cần làm ngoài phạm vi Owns

- **Không sửa** `q-banking.js`, `sd-problems.js`, `index-light.js`, `related-index.js`,
  `search-index.js`, `js/core/data-manifest.js`, view/API — không nằm trong Owns.
- `node scripts/validate.js` hiện exit 1 do: (a) `q-banking.js`/`sd-problems.js` đang lỗi cú pháp
  (người khác đang sửa), làm mất banking nên các `related banking-*` không khớp; (b) ba file index
  chưa rebuild. Khi hai file data ổn và integrator chạy `node scripts/build-light-index.js`,
  `node scripts/build-related-index.js`, `node scripts/build-search-index.js`, validate nên về OK.
- Đề xuất chỉ nên làm khi có task riêng:
  - CA-02: giữ `claude`; cân nhắc tách bank cert hoặc thêm tag, không đổi sang `aws`.
  - CF-01/CF-02/CF-07: không thêm bài/quiz cho jpa/security/frontend vì đã đủ (40/87/150).
  - CJ-01: không sửa modern-089/091; chúng đúng.
  - CA-08: không tạo `quiz-aws.js` trùng; aws đã có 143 quiz.
  - TA-01: đã 12/12 route; nếu cần endpoint mới phải gộp vào hàm có sẵn, không tạo file `api/` mới.
  - TP-03/05/08/09: số liệu đã cũ; chạy lại `check-budget.js` sau khi data ổn.
- Những mục "Đúng" vẫn có thể cần cập nhật số khi data thay đổi; bảng này ghi số tại 17/12/2026.

## 7. Trạng thái

Status: DONE — đã kiểm chứng 61/61 mục, ghi bảng và hai phần deep-dive CA-02/CJ-01 trong file này.
Chỉ file Owns bị ghi. Không commit. Không sửa file data/core/view/API.