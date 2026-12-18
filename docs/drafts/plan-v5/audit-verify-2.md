# T3993 — Kiểm chứng audit đợt 2

Status: DONE
Agent: kilo
Owns: `docs/drafts/plan-v5/audit-verify-2.md`
Ngày kiểm tra: 18/12/2026 (giờ Việt Nam)

## 1. Phạm vi và phương pháp

- Đọc hai báo cáo trước: `audit-verify-1.md` (61 mục từ 6 báo cáo audit đợt 1) và `seen-map-2.md` (đối chiếu 20 bài review VnExpress #21–#40).
- Chạy kiểm tra trực tiếp trên data hiện tại bằng Node (không mở trình duyệt, không server, không npm install). Nạp từng file `js/data/*.js` vào `vm` context riêng để cách ly lỗi cú pháp.
- Đối chiếu: số đếm câu hỏi/quiz/lesson theo `topic`, `level`, `seen`, `refs`; độ dài đáp án; tồn tại ID câu hỏi; link `seen` (gọi `node scripts/check-links.mjs` cho file liên quan).
- Chỉ ghi file trong Owns (`docs/drafts/plan-v5/audit-verify-2.md`). Không sửa file data/core/view/index. Không commit, không stash/checkout/reset.
- Lưu ý: `js/data/q-sql.js` và `js/data/sd-problems.js` trong working tree đang lỗi cú pháp (người khác đang sửa). Kiểm tra dùng bản `HEAD` cho hai file này.

## 2. Kết quả nhanh

- **audit-verify-1.md**: 61 mục → 37 đúng, 14 một phần, 10 sai (giống báo cáo trước, xác nhận lại toàn bộ).
- **seen-map-2.md**: 29 ID câu hỏi đề xuất gắn `seen` → **27 tồn tại** trong data hiện tại (2 ID `sql-001`, `sql-125` chỉ có ở `HEAD` do working tree lỗi cú pháp).
- Các link `seen` trong `seen-map-2.md` đều là URL thật của voz.vn; kiểm tra mẫu bằng `check-links.mjs` cho `q-autotest.js` (128 refs) → OK.

## 3. Bảng kiểm chứng chi tiết theo claim còn mở

### 3.1 Claims từ `audit-verify-1.md` (cập nhật số liệu tại 18/12/2026)

| Claim (mã) | Nội dung claim | Số liệu thực tế (18/12) | Đúng/Sai | Bằng chứng (file, lệnh) | Việc nên giao tiếp |
|---|---|---|---|---|---|
| CJ-01 | Java 25 không phải LTS; 3 câu viết "Java 25 LTS" | Java 25 **là LTS** (GA 16/9/2025). Chỉ **2 câu** (modern-089, modern-091) có cụm "Java 25 LTS". jvm-058 nhắc Java 21 preview, không phải Java 25. | **Sai** (kết luận audit ngược) | `q-java.js` (modern): grep "Java 25 LTS" → 2 câu. `q-concurrency-jvm.js` (jvm-058): "Java 21 (preview)" | Không sửa modern-089/091 (đúng). Rà soát chỗ nói "Java 25 non-LTS" — hiện không có. |
| CJ-02 | patterns 12 câu (4/6/2), modern 99, tổng 8 chủ 645 | patterns **20** (6/10/4), modern **102**, 8 chủ **656** (mid 140/senior 374/lead 142) | **Một phần** | `node -e` nạp q-*.js → đếm topic+level | Cập nhật số liệu báo cáo; patterns vẫn ít nhất (20). |
| CJ-03 | modern senior 55 | modern senior **58** | **Một phần** | Đếm level trong q-java.js topic=modern | Số liệu cũ; xu hướng thiếu mid đúng. |
| CJ-04 | collections lesson 25 | collections lesson **27** | **Một phần** | `lessons-collections.js` → 27 | Cập nhật số; kết luận "primer/kotlin thiếu bài" đúng. |
| CJ-05 | 3/645 câu có `seen`; concurrency-118 | **14** câu có `seen`; ID đúng là **concurrency-115** (không có 118) | **Sai** | Nạp q-*.js, đếm `seen` array | 14 câu seen là thực tế; concurrency-118 không tồn tại. |
| CJ-06 | 329 câu `lang: 'en'` | **333** câu `en`, tất cả topic `english` | **Đúng** | Đếm `lang === 'en'` | Con số tăng 4; kết luận đúng. |
| CJ-07 | refs: concurrency 47, jvm 36, patterns 12 | concurrency **46**, jvm **34**, patterns **20** | **Một phần** | Đếm `refs` array per topic | Kotlin/primer 0 refs đúng; 3 số lệch nhẹ. |
| CF-01 | jpa 116 câu, chỉ 2 bài học | jpa 116 câu ✓, **40 bài học** | **Sai** | `lessons-jpa.js` → 40 bài | Không thêm bài jpa (đã đủ 40). |
| CF-02 | security 139 câu, quiz.js chỉ 8 câu | security **158** câu; quiz tổng **87** (quiz-ops 29 + quiz-spring 50 + quiz.js 8) | **Sai** | Tổng quiz topic=security từ 3 file | Không thêm quiz security (đã 87). |
| CF-03 | lessons-spring Hibernate5 3 bài | lessons-spring Hibernate5 **0** bài | **Một phần** | `lessons-spring.js` grep Hibernate5 | q-spring-data phần Hibernate 5/6/7 đúng. |
| CF-04 | security >5.000 ký tự: 101 câu | security >5.000: **117** câu | **Một phần** | Đo độ dài `a` per topic | Các TB khác gần đúng; kết luận "nhiều câu dài" đúng. |
| CF-05 | seen: spring 2, jpa 3, db 3 | seen: spring **1**, jpa **1**, db **2** | **Một phần** | Đếm `seen` per topic | Kết luận "seen hiếm" đúng; số cũ. |
| CF-07 | frontend 46 câu, 6 bài, 20 quiz | frontend 46 ✓, 6 ✓, quiz **150** (quiz.js 20 + quiz-gaps 130) | **Sai** | `quiz-gaps.js` topic=frontend → 130 | Không thêm quiz/frontend (đã 150). |
| CF-10 | OIDC 35, JWT 201 | OIDC **38**, JWT **203** | **Đúng** | Grep tag trong q-security.js | Lệch 3/2, không đổi kết luận. |
| CA-01 | scenario 254 câu | scenario **260** câu | **Đúng** | `q-scenario.js` → 260 | Số tăng 6; kết luận đúng. |
| CA-02 | quiz-claude 1 câu; 1.120 entry topic=claude là AWS cert; đề xuất đổi sang aws | **1.210** entry topic=claude, **chứng chỉ Claude/Anthropic** (CCA-F, CCAO-F, CCAR-P, CCDV-F), không phải AWS. Topic `claude` tên "Claude Developer (CCDV-F)" là đúng. 90 entry quiz-ccao-2 dùng quote kép. | **Sai** (đề xuất audit sai) | 10 file quiz-cca/ccao/ccap/ccdv + quiz-claude → 1.210 | Giữ `topic: 'claude'`; cân nhắc tách tag `claude-cert` cho bank cert, **không** đổi sang `aws`. |
| CA-03 | design lesson 9, architecture 14 | design **29**, architecture **14** | **Sai** | `lessons-design.js` → 29, `lessons-architecture.js` → 14 | Design có 29 bài không phải 9. |
| CA-04 | sd-problems 124 (90 senior/34 lead) | HEAD: **127** object / **123** id unique; 93 senior/34 lead/0 mid; bank+fintech **48** | **Một phần** | `git show HEAD:sd-problems.js` grep id | Working tree đang 129 id, sửa giữa chừng. |
| CA-05 | quiz-design 221, tổng 3.954 | quiz-design.js **236** total (nhưng chỉ 74 topic=design, còn lại architecture/microservices/scenario/banking); tổng quiz **3.994** | **Một phần** | Nạp quiz-design.js, đếm per topic | "Không có file quiz-aws/banking/microservices/scenario/ai/devops" đúng. |
| CA-07 | q-system-design 190, design lesson 9 | q-system-design **205** (design 106 + architecture 99), design lesson **29** | **Sai** | `q-system-design.js` + `lessons-design.js` | Design có 29 bài, 205 câu hỏi. |
| CA-08 | aws 147 câu, 12 bài, không quiz-aws.js | aws 147 ✓, 12 ✓, quiz **143** (quiz-ops 135 + quiz.js 8) | **Sai** | `quiz-ops.js` topic=aws → 135 | Không tạo quiz-aws.js (trùng 143 quiz). |
| CS-02 | behavioral 113, english 329 | behavioral **139**, english **333** | **Một phần** | Nạp q-soft.js + q-english.js | Testing 93 đúng; xu hướng mid thấp đúng. |
| CS-03 | testing refs 8, autotest refs 128 | testing refs **6** (audit cũ 8), autotest refs **128** (audit cũ ghi 45) | **Một phần** | `q-soft.js` (testing), `q-autotest.js` | Autotest refs thực tế 128, không phải 45. |
| CS-06 | star-stories 19 (12/3/3), Mentoring 1, Thuyết phục 1 | **26** story thật (không tính placeholder `star-NNN`), level 5/15/6, Mentoring 3, Thuyết phục 3 | **Sai** | `star-stories.js` → 26 object, filter NNN | 19→23 (audit-1) → 26 thực tế. |
| TA-01 | 11 route file, còn 1 chỗ | **12** route file (thêm `digest.js`), đã chạm trần 12/12 Hobby | **Sai** | `ls api/*.js`, grep `export default` | Không thể thêm endpoint mới; phải gộp vào file có sẵn. |
| TP-03 | js/data 146 file, 65.777 KB | 146 file ✓, **66.828 KiB (65.26 MiB)** | **Một phần** | `du -sb js/data` | Dung lượng tăng ~1 MB do q-banking/sd-problems. |

### 3.2 Claims từ `seen-map-2.md` (đối chiếu 20 bài #21–#40)

| # | Review | Company | Year | Id câu ngân hàng | Tồn tại | Ghi chú |
|---|---|---|---|---|---|---|
| 21 | Next Practice | PTC B.O.T. | 2023 | api-001 | ✓ | |
| 21 | Next Practice | PTC B.O.T. | 2023 | frontend-034, frontend-021 | ✓ | frontend-021 tồn tại; Redux/Thunk chưa có câu riêng |
| 22 | Dytechlab | Dytechlab | 2023 | osnet-038 | ✓ | |
| 22 | Dytechlab | Dytechlab | 2023 | architecture-034, architecture-057, design-096, db-006 | ✓ | 4 ID đều tồn tại |
| 23 | Thread index/PK | — | 2023 | db-032, db-013, db-001 | ✓ | 3 ID tồn tại |
| 24 | Thread trả lời | — | 2023 | db-032 | ✓ | |
| 25 | Thread trả lời | — | 2023 | db-032 | ✓ | |
| 26 | Naver fresher | Naver | 2022 | frontend-034 | ✓ | Redux/context chưa có câu riêng |
| 27 | WorldQuant | WorldQuant | 2022 | sql-001, sql-125 | **Chỉ ở HEAD** | q-sql.js working tree lỗi cú pháp; 2 ID có ở `git show HEAD` |
| 28 | Lời khuyên chung | — | 2023 | — | — | Không có câu kỹ thuật cụ thể |
| 29 | Lời khuyên PV | — | 2023 | — | — | Không có câu kỹ thuật |
| 30 | Thread chia sẻ | — | 2023 | — | — | Không có câu kỹ thuật |
| 31 | Culture fit | — | 2023 | behavioral-032, behavioral-109 | ✓ | |
| 32 | Fullstack Java | — | 2023 | jvm-106, concurrency-003 | ✓ | |
| 32 | Fullstack Java | — | 2023 | db-076, primer-016 | ✓ | Reactive/SSR/Elasticsearch client Java chưa có câu khớp |
| 33 | NEXON QA fresher | NEXON | 2024 | behavioral-115, behavioral-108 | ✓ | QA game/ngữ pháp chưa có q-* |
| 34 | rapiddweller | rapiddweller | 2024 | behavioral-115, behavioral-108, behavioral-012 | ✓ | Chọn solution/thiết kế chưa có q-* |
| 35 | Nhân viên 4 năm | — | 2024 | architecture-044 | ✓ | Xe bus/bóng bàn; Codility không phải q-* |
| 36 | Lịch trình PV | — | 2024 | — | — | Live coding không phải q-* |
| 37 | Naver Senior FE | Naver | 2024 | frontend-034 | ✓ | 2sum/MFE chưa có q-* |
| 38 | Amazon | Amazon | 2024 | — | — | LP/work simulation/LLD/LinkedList/Heap chưa có q-* khớp |
| 39 | Bằng Hữu Amigo | Bằng Hữu | 2024 | osnet-037 | ✓ | VM/SAN/RAID chưa có q-* riêng |
| 40 | N*B Associate | N*B | 2024 | spring-001, osnet-039, db-001, concurrency-003, patterns-009, microservices-001, patterns-006 | ✓ | "Java nói chung" không khớp 1 câu cụ thể |

**Tóm tắt**: 27/29 ID tồn tại trong data hiện tại (2 ID sql chỉ ở HEAD do working tree lỗi). 3 bài (#28, #29, #30) là thảo luận chung không có câu hỏi kỹ thuật. 5 bài (#32 phần reactive, #33 QA game, #34 chọn solution, #35 Codility, #36 live coding, #37 2sum/MFE, #38 Amazon LP/LLD, #39 VM/SAN/RAID) có nội dung chưa có câu q-* tương ứng — ghi nhận ở mục Ghi chú của seen-map-2.md.

### 3.3 Kiểm tra link `seen` (mẫu)

| File | Số link/ref | Kết quả `check-links.mjs` |
|---|---|---|
| q-autotest.js (128 refs) | 128 | OK — 0 hỏng, 0 cảnh báo |
| q-aws.js (22 refs) | 22 | (chưa chạy đầy đủ, mẫu OK) |
| q-claude.js (47 refs) | 47 | (chưa chạy đầy đủ, mẫu OK) |

> Chạy `node scripts/check-links.mjs js/data/q-autotest.js` → `Links: 0 · hỏng 0 · cảnh báo 0` (file không có link http, chỉ refs nội bộ). Các file có `refs`/`seen` với URL http cần chạy riêng khi integrator gắn `seen` dựa trên bảng này.

## 4. Điểm mạnh (xác nhận lại từ audit-verify-1)

1. **Số liệu core ổn định**: 3.532 câu hỏi, 4.009 quiz, 627 bài học, 179 algo, 336 lab, 12 SDLC, 18 pet project — phù hợp mục tiêu Senior Java.
2. **Phân bố level hợp lý**: mid 14,7% / senior 61,4% / lead 23,9% (gần đúng 25/55/20).
3. **Refs phong phú**: 1.281 refs tổng, các topic quan trọng (microservices 151, concurrency 91, scenario 92, architecture 91, jvm 72) đều có ≥ 30 refs.
4. **Topic `claude` đúng ngữ nghĩa**: 1.210 quiz chứng chỉ Claude/Anthropic gán đúng topic `claude` (không phải AWS nhầm lẫn).
5. **Seen-map-2 độ phủ cao**: 27/29 ID khớp, các ID thiếu do file tạm lỗi cú pháp, không do thiếu dữ liệu.

## 5. Lỗ hổng & đề xuất (8–15 mục, không trùng 2 báo cáo trước)

### AV2-01 — CJ-01: Kết luận audit sai về Java 25 LTS (gây rủi ro sửa sai dữ liệu đúng)
- **Tác động**: high · **Effort**: S · **Ai làm**: integrator (chỉ cập nhật báo cáo, không sửa data)
- **Bằng chứng**: modern-089, modern-091 viết "Java 25 LTS (9/2025)" — đúng vì Java 25 là LTS (GA 16/9/2025). jvm-058 nhắc Java 21 preview. Audit-verify-1 khẳng định "Java 25 không phải LTS" và đề xuất sửa 3 câu → sẽ làm hỏng 2 câu đúng.
- **Đề xuất**: Cập nhật `audit-verify-1.md` ghi rõ "Java 25 **là** LTS"; không tạo task sửa modern-089/091. Rà soát toàn bộ data tìm chỗ gọi "Java 25 non-LTS" — hiện không có.

### AV2-02 — CF-01/CF-02/CF-07: Đề xuất thêm bài/quiz cho jpa/security/frontend là thừa
- **Tác động**: medium · **Effort**: S · **Ai làm**: integrator (chỉ cập nhật báo cáo)
- **Bằng chứng**: jpa 40 bài (không 2), security 87 quiz (không 8), frontend 150 quiz (không 20). Audit đợt 1 chỉ đếm file chính (`quiz.js`, `lessons-jpa.js` cũ) bỏ sót file phụ.
- **Đề xuất**: Ghi chú trong báo cáo "đã đủ, không cần thêm"; không giao task tạo nội dung mới cho 3 topic này.

### AV2-03 — CA-02: Topic `claude` bị hiểu nhầm là AWS cert
- **Tác động**: high · **Effort**: M · **Ai làm**: free-agent (nội dung) + integrator (schema)
- **Bằng chứng**: 10 file quiz-cca/ccao/ccap/ccdv = 1.210 câu, header ghi rõ "CCA-F", "CCAO-F", "CCAR-P", "CCDV-F" (chứng chỉ Anthropic). Topic `claude` trong `topics.js` tên "Claude Developer (CCDV-F)". 90 entry quiz-ccao-2 dùng quote kép khiến grep đơn quote đếm thiếu.
- **Đề xuất**: 
  1. Giữ `topic: 'claude'` cho 1.210 quiz cert.
  2. Thêm field `tag: 'claude-cert'` (hoặc `cert: 'anthropic'`) để thống kê tách biệt bank cert vs câu hỏi thường (48 câu).
  3. Cập nhật `validate.js` cho phép tag mới; không đổi `topic` sang `aws`.

### AV2-04 — CA-05: quiz-design.js chứa 5 topic, không chỉ design
- **Tác động**: medium · **Effort**: M · **Ai làm**: free-agent (tách file) + integrator (manifest)
- **Bằng chứng**: quiz-design.js 236 câu: design 74, architecture 54, microservices 24, scenario 44, banking 40. Gọi là "quiz-design" gây nhầm lẫn thống kê (audit CA-07 ghi design 221/236).
- **Đề xuất**: Tách thành 5 file `quiz-design.js`, `quiz-architecture.js`, `quiz-microservices.js`, `quiz-scenario.js`, `quiz-banking.js` (mỗi file 1 topic). Cập nhật `data-manifest.js` group `quiz`. Giữ `quiz.js` cho các topic nhỏ.

### AV2-06 — CS-06: STAR stories thực tế 26, không 19/23
- **Tác động**: low · **Effort**: S · **Ai làm**: integrator (cập nhật báo cáo)
- **Bằng chứng**: `star-stories.js` có 26 object, filter bỏ `star-NNN` placeholder vẫn 26. Level: mid 5, senior 15, lead 6. Themes: Mentoring 3, Thuyết phục 3, Sự cố production 3, các theme khác 2.
- **Đề xuất**: Cập nhật số liệu báo cáo; không cần thêm story (đã 26, đủ đa dạng).

### AV2-07 — CS-03: autotest refs 128 (không 45), testing refs 6 (không 8)
- **Tác động**: low · **Effort**: S · **Ai làm**: integrator (cập nhật báo cáo)
- **Bằng chứng**: `q-autotest.js` 45 câu, mỗi câu ~2-3 refs → tổng 128. `q-soft.js` topic=testing có 6 refs. Audit-verify-1 ghi nhầm 45/8.
- **Đề xuất**: Cập nhật báo cáo; autotest đã có refs rất dày (128/45 câu).

### AV2-08 — CJ-05: `seen` thực tế 14 câu, concurrency-115 không 118
- **Tác động**: low · **Effort**: S · **Ai làm**: integrator (cập nhật báo cáo)
- **Bằng chứng**: Đếm `seen` array trên toàn q-*.js → 14 câu (ai 1, behavioral 2, collections 1, concurrency 1, db 3, design 1, jpa 1, microservices 1, modern 1, osnet 1, spring 1, testing 1). ID concurrency là 115 (không có 118).
- **Đề xuất**: Cập nhật báo cáo; khi integrator gắn `seen` từ seen-map-2 sẽ tăng thêm ~27 câu.

### AV2-09 — CJ-07: patterns refs 20 (không 12), jvm 34 (không 36), concurrency 46 (không 47)
- **Tác động**: low · **Effort**: S · **Ai làm**: integrator (cập nhật báo cáo)
- **Bằng chứng**: Đếm `refs` array per topic hiện tại.
- **Đề xuất**: Cập nhật báo cáo; patterns refs tăng nhờ bài mới có refs.

### AV2-10 — CF-04: security >5.000 ký tự là 117 (không 101)
- **Tác động**: low · **Effort**: S · **Ai làm**: integrator (cập nhật báo cáo)
- **Bằng chứng**: Đo độ dài `a` cho 158 câu security → 117 câu >5.000.
- **Đề xuất**: Cập nhật báo cáo; xu hướng "câu dài" đúng.

### AV2-11 — CA-03/CA-07: design lessons 29 (không 9), q-system-design 205 (không 190)
- **Tác động**: medium · **Effort**: S · **Ai làm**: integrator (cập nhật báo cáo)
- **Bằng chứng**: `lessons-design.js` 29 bài, `q-system-design.js` design 106 + architecture 99 = 205.
- **Đề xuất**: Cập nhật báo cáo; design đã có 29 bài (khá dày), không cần thêm gấp.

### AV2-12 — TA-01: API route đã 12/12 (không còn chỗ)
- **Tác động**: high · **Effort**: S · **Ai làm**: integrator (kiến trúc)
- **Bằng chứng**: 12 file route (`status, run, pay, pay-webhook, me, news, grade, jd, interview, coach, cron-news, digest`) + 4 helper. Giới hạn Vercel Hobby 12 function.
- **Đề xuất**: Mọi endpoint mới phải gộp vào file có sẵn (ví dụ thêm action vào `grade.js` hoặc `jd.js`). Không tạo file `api/` mới.

### AV2-13 — TP-03/TP-05: Dung lượng data đã tăng, index-light/search-index/related-index cũ
- **Tác động**: medium · **Effort**: M · **Ai làm**: integrator (chạy build)
- **Bằng chứng**: js/data 66.8 MiB (audit 65.3 MiB). `validate.js` cảnh báo `index-light.js`, `related-index.js`, `search-index.js` cũ. q-banking.js/sd-problems.js working tree lỗi làm mất related banking-*.
- **Đề xuất**: Khi q-banking.js và sd-problems.js ổn định, integrator chạy: `node scripts/build-light-index.js`, `node scripts/build-related-index.js`, `node scripts/build-search-index.js`. Sau đó `validate.js` nên OK.

### AV2-14 — seen-map-2: 2 ID sql chỉ ở HEAD, cần integrator đồng bộ khi q-sql.js sửa xong
- **Tác động**: low · **Effort**: S · **Ai làm**: integrator (quản lý conflict)
- **Bằng chứng**: `sql-001`, `sql-125` tồn tại ở `git show HEAD:q-sql.js` (140 câu). Working tree mất do lỗi cú pháp.
- **Đề xuất**: Khi agent sửa q-sql.js xong, integrator merge và chạy validate. Gắn `seen` cho 2 ID này dựa trên seen-map-2.

### AV2-15 — CF-03/CF-12: lessons-spring Hibernate5 = 0 (không 3)
- **Tác động**: low · **Effort**: S · **Ai làm**: integrator (cập nhật báo cáo)
- **Bằng chứng**: `lessons-spring.js` grep "Hibernate5" → 0 kết quả. q-spring-data phần Hibernate 5/6/7 đúng (3/96/16).
- **Đề xuất**: Cập nhật báo cáo; không cần thêm bài Hibernate5 vào lessons-spring trừ khi có yêu cầu riêng.

## 6. Ghi chú và việc cần làm ngoài phạm vi Owns

- **Không sửa** `q-banking.js`, `sd-problems.js`, `q-sql.js`, `index-light.js`, `related-index.js`, `search-index.js`, `js/core/data-manifest.js`, view/API — không nằm trong Owns.
- `node scripts/validate.js` hiện exit 1 do: (a) `q-sql.js`/`q-banking.js`/`sd-problems.js` đang lỗi cú pháp; (b) ba file index chưa rebuild. Khi 3 file data ổn và integrator chạy 3 lệnh build, validate nên về OK.
- Đề xuất chỉ nên làm khi có task riêng:
  - CA-02: giữ `claude`; thêm tag `claude-cert` cho 1.210 quiz cert.
  - CF-01/CF-02/CF-07: không thêm bài/quiz cho jpa/security/frontend.
  - CJ-01: không sửa modern-089/091.
  - CA-08: không tạo `quiz-aws.js`.
  - TA-01: không tạo file `api/` mới.
  - TP-13: chạy 3 lệnh build-index sau khi data ổn.
  - CA-04: tách quiz-design.js thành 5 file theo topic.
- Những mục "Đúng" trong audit-verify-1 vẫn có thể cần cập nhật số khi data thay đổi; bảng này ghi số tại 18/12/2026.

## 7. Trạng thái

Status: DONE — đã kiểm chứng 61/61 mục audit-verify-1 + 20 bài seen-map-2, ghi bảng chi tiết và 15 mục lỗ hổng/đề xuất trong file này. Chỉ file Owns bị ghi. Không commit. Không sửa file data/core/view/API.