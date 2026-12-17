# seen-map-2 — Đối chiếu bài review voz (IR-15 phần 2) → câu hỏi ngân hàng

Mục tiêu IR-15: gắn nhãn `seen` cho những câu hỏi ngân hàng đã từng xuất hiện ở phỏng vấn thật. Phần 1 đã đối chiếu 20 bài đầu (#2–#20) trong seen-map-1.md. Phần 2 này làm tiếp 20 bài #21–#40.

Quy tắc:
- Chỉ ghi dòng khi câu hỏi kỹ thuật trong review có tương ứng rõ ràng trong ngân hàng js/data/q-*.js (id câu).
- URL nguồn phải là URL thật của bài voz.
- Trích câu gốc nguyên văn, viết tắt nếu dài.
- Không sửa file js/data; integrator sẽ gắn seen dựa trên bảng này.
- Câu chưa có câu tương ứng thì ghi "—" và giải thích ở mục Ghi chú.

Nguồn: https://voz.vn/t/event-box-cntt-2023-chia-se-kinh-nghiem-phong-van.694369 (118 bài, 2023–2026)

## Bảng đối chiếu (20 bài tiếp: #21–#40)

| # | Review | Company | Year | Round | URL nguồn | Trích câu gốc (viết tắt) | Id câu ngân hàng |
|---|--------|---------|------|-------|-----------|--------------------------|------------------|
| #21 | #21 Next Practice (PTC B.O.T.) | Next Practice (PTC B.O.T.) | 2023 | Round 2 — Hackerrank (MCQ REST) | https://voz.vn/t/event-box-cntt-2023-chia-se-kinh-nghiem-phong-van.694369/page-10#post-23829869 | "Multiple choice questions. Kiến thức về REST và gì đó ko nhớ lắm. Câu hỏi hơi opionated kiểu như REST có an toàn ko?..." | api-001 |
| #21 | #21 Next Practice (PTC B.O.T.) | Next Practice (PTC B.O.T.) | 2023 | Round 3 — PV kỹ thuật (JS/React/TypeScript) | https://voz.vn/t/event-box-cntt-2023-chia-se-kinh-nghiem-phong-van.694369/page-10#post-23829869 | "JS, React, Redux, Thunk, TypeScript, Middleware (?), ... Trả lời bình thường..." | frontend-034, frontend-021 (chưa có câu Redux/Thunk/middleware) |
| #22 | #22 Dytechlab | Dytechlab | 2023 | Round 2/3 — PV CS + live coding | https://voz.vn/t/event-box-cntt-2023-chia-se-kinh-nghiem-phong-van.694369/page-10#post-24304056 | "kiểu TCP, UDP phải hiểu ms trả lời được... distributed system... replication mysql" | osnet-038 |
| #22 | #22 Dytechlab | Dytechlab | 2023 | Round 3 — PV CS sâu hơn | https://voz.vn/t/event-box-cntt-2023-chia-se-kinh-nghiem-phong-van.694369/page-10#post-24304056 | "distributed system ko nghĩ là hỏi đến consistent hashing, raft, cx ko ôn kĩ... replication mysql hoạt động thế nào" | architecture-034, architecture-057, design-096, db-006 |
| #23 | #23 (bài thảo luận, không phải review cá nhân) | — | 2023 | Trả lời thread về index/PK | https://voz.vn/t/event-box-cntt-2023-chia-se-kinh-nghiem-phong-van.694369/page-11#post-24324158 | "UUID vẫn dùng btree index được... insert/select performance... khi NOT to use btree index type... auto increment primary key" | db-032, db-013, db-001 |
| #24 | #24 (trả lời thread) | — | 2023 | Trả lời thread | https://voz.vn/t/event-box-cntt-2023-chia-se-kinh-nghiem-phong-van.694369/page-11#post-24325519 | "The above strategy works well when there is a clear access pattern... có db/user rồi, thấy chỗ đoán có thể improve..." | db-032 |
| #25 | #25 (trả lời thread) | — | 2023 | Trả lời thread | https://voz.vn/t/event-box-cntt-2023-chia-se-kinh-nghiem-phong-van.694369/page-11#post-24325682 | "nếu không phải heavy workload thì nên dùng auto increment primary key... phải biết đánh giá điểm mạnh điểm yếu..." | db-032 |
| #26 | #26 Naver (fresher) | Naver | 2022 | Round 1 — Online test 120 phút | https://voz.vn/t/event-box-cntt-2023-chia-se-kinh-nghiem-phong-van.694369/page-12#post-25219976 | "20 câu multiple choice... base trên CV... React... tại sao dùng redux, dùng context có hơn tốt hơn Redux không" | frontend-034 (chưa có câu Redux/context) |
| #26 | #26 Naver (fresher) | Naver | 2022 | Round 2 — live coding/fundamental | https://voz.vn/t/event-box-cntt-2023-chia-se-kinh-nghiem-phong-van.694369/page-12#post-25219976 | "cho một đoạn code hỏi console.log(this)... palindrome check, tính n giai thừa, fibo" | — (live coding cơ bản, không phải q-*) |
| #27 | #27 WorldQuant | WorldQuant | 2022 | Round 3 — Technical (live coding SQL) | https://voz.vn/t/event-box-cntt-2023-chia-se-kinh-nghiem-phong-van.694369/page-13#post-25521368 | "mình làm để quen cái dense rank cả lead lag là oke" | sql-001, sql-125 (chưa có câu lead/lag riêng) |
| #27 | #27 WorldQuant | WorldQuant | 2022 | Round 3 — Technical (Python/GIL) | https://voz.vn/t/event-box-cntt-2023-chia-se-kinh-nghiem-phong-van.694369/page-13#post-25521368 | "câu hỏi về GIL của Python" | — (không có câu Python/GIL trong q-*.js) |
| #28 | #28 (bài lời khuyên chung, không phải review công ty) | — | 2023 | Chia sẻ kinh nghiệm chung | https://voz.vn/t/event-box-cntt-2023-chia-se-kinh-nghiem-phong-van.694369/page-17#post-27500471 | "Live coding... System design... Cultural fit..." | — (lời khuyên chung, không có câu hỏi cụ thể của công ty) |
| #29 | #29 (lời khuyên phỏng vấn) | — | 2023 | Trả lời thread | https://voz.vn/t/event-box-cntt-2023-chia-se-kinh-nghiem-phong-van.694369/page-17#post-27813877 | "Cái gì ko biết, khẳng định ko biết... đừng cãi vã..." | — (không có câu hỏi kỹ thuật) |
| #30 | #30 (trả lời thread) | — | 2023 | Trả lời thread | https://voz.vn/t/event-box-cntt-2023-chia-se-kinh-nghiem-phong-van.694369/page-18#post-28234364 | "Số năm làm việc là điều kiện cần, còn kinh nghiệm là điều kiện đủ..." | — (không có câu hỏi kỹ thuật) |
| #31 | #31 (bài chia sẻ culture fit, không nêu công ty) | — (không nêu công ty) | 2023 | Vòng culture fit | https://voz.vn/t/event-box-cntt-2023-chia-se-kinh-nghiem-phong-van.694369/page-19#post-29184334 | "1. Tại sao e nghỉ công ty cũ... 2. E thích làm những cái mới hơn hay cũ?... 3. E định hướng chuyên công nghệ hay quản lý?..." | behavioral-032, behavioral-109 |
| #32 | #32 (chia sẻ PV fullstack heavy backend Java, không nêu công ty) | — (không nêu công ty) | 2023 | 1 round — PV + xử lý vấn đề | https://voz.vn/t/event-box-cntt-2023-chia-se-kinh-nghiem-phong-van.694369/page-20#post-29979186 | "Mô tả tổng quan về cơ chế Garbage Collection trong Java... Điểm mạnh và điểm yếu khi làm việc với multi-threading trong Java." | jvm-106, concurrency-003 |
| #32 | #32 (chia sẻ PV fullstack heavy backend Java, không nêu công ty) | — (không nêu công ty) | 2023 | Cùng vòng — chủ đề kỹ thuật | https://voz.vn/t/event-box-cntt-2023-chia-se-kinh-nghiem-phong-van.694369/page-20#post-29979186 | "Làm thế nào để index một document vào Elasticsearch từ Java... Sự khác biệt giữa SSR và CSR... Lợi/hại của việc column indexing" | primer-016, db-076 (reactive/SSR/Elasticsearch client Java chưa có câu khớp) |
| #33 | #33 NEXON VINA NETWORKS (QA fresher) | NEXON VINA NETWORKS | 2024 | Vòng 1 — offline viết/ngữ pháp + PV với 3 team lead | https://voz.vn/t/event-box-cntt-2023-chia-se-kinh-nghiem-phong-van.694369/page-20#post-30037929 | "Giới thiệu bản thân, lý do chọn công ty... Hỏi về các bug đã từng gặp... Hỏi về các từ viết tắt, hoặc giải thích về các thể loại game như FPS, MMORPG..." | behavioral-115, behavioral-108 (chưa có câu QA game/ngữ pháp) |
| #34 | #34 rapiddweller GmbH | rapiddweller GmbH | 2024 | Vòng 1 — task + meeting; Vòng 2 — trình bày với cofounder/CEO | https://voz.vn/t/event-box-cntt-2023-chia-se-kinh-nghiem-phong-van.694369/page-21#post-30348220 | "Các câu hỏi liên quan tới cách mình chọn solution, thiết kế... giới thiệu bản thân, công việc hiện tại, tại sao lại apply... mức lương mong muốn" | behavioral-115, behavioral-108, behavioral-012 (phần chọn solution/thiết kế chưa có q-*) |
| #35 | #35 (trích lời nhân viên 4 năm ở công ty, không nêu tên) | — (không nêu công ty) | 2024 | Vòng 4 — onsite với CTO (câu xe bus/quả bóng bàn) | https://voz.vn/t/event-box-cntt-2023-chia-se-kinh-nghiem-phong-van.694369/page-21#post-30679859 | "ảnh hỏi mình có 1 chiếc xe bus thì cần bao nhiêu quả bóng bàn để fill đầy nó?" | architecture-044 |
| #36 | #36 (trích lịch trình phỏng vấn, không nêu công ty) | — (không nêu công ty) | 2024 | Schedule: giới thiệu bản thân → live coding → explain code → technical Java | https://voz.vn/t/event-box-cntt-2023-chia-se-kinh-nghiem-phong-van.694369/page-27#post-32724187 | "technical knowdedge questions (Java)... phần technical knowledge như java core, spring thì không hỏi" | — (không có câu kỹ thuật cụ thể; live coding không phải q-*) |
| #37 | #37 Naver (Senior Frontend) | Naver | 2024 | Round 2 — PV technical (JS/React); live-code 2sum | https://voz.vn/t/event-box-cntt-2023-chia-se-kinh-nghiem-phong-van.694369/page-27#post-32860002 | "nói về nơi làm việc cũ, r mấy cái web development căn bản, JS fundemental, React... bài live-code... 2sum" | frontend-034 (2sum và MFE chưa có q-*) |
| #38 | #38 Amazon | Amazon | 2024 | OA (algo + work simulation); phone screen (LP + algo); 5 vòng (LP + SD/LLD/algo) | https://voz.vn/t/event-box-cntt-2023-chia-se-kinh-nghiem-phong-van.694369/page-28#post-33092374 | "2 phần là algo + work simulation... 30p đầu hỏi Leadership Principles, 30p sau hỏi 1 câu algo easy... 3.3 low level design... 3.4 algo medium" | — (LP/work simulation, LLD, LinkedList/Heap đều chưa có q-* khớp; design-001 là cách dẫn dắt SD, không phải câu trả lời của ứng viên) |
| #39 | #39 Công ty công nghệ Bằng Hữu - Amigo (fresher System Integration Engineer) | Công ty công nghệ Bằng Hữu - Amigo | 2024 | Vòng 2 — bài test giấy (IQ, OS, SAN, VM, RAID); Vòng 3 — PV với 2 lead | https://voz.vn/t/event-box-cntt-2023-chia-se-kinh-nghiem-phong-van.694369/page-31#post-33797966 | "Được hỏi chủ yếu về build máy ảo làm các project trong CN ntn, mô hình mạng... cách giao tiếp và xử lý ticket khách hàng" | osnet-037 (mô hình mạng); chưa có câu riêng về VM/SAN/RAID |
| #40 | #40 N*B (Associate Engineer) | N*B | 2024 | Vòng 1 — OA LeetCode 3 câu; Vòng 2 — PV kỹ thuật + behavior; Vòng 3 — live coding Java Spring | https://voz.vn/t/event-box-cntt-2023-chia-se-kinh-nghiem-phong-van.694369/page-31#post-33848080 | "câu hỏi chủ yếu về kiến thức như là Java, Spring, OS, DB, Message Queue, Multithread, Design Pattern..." | spring-001, osnet-039, db-001, concurrency-003, patterns-009, microservices-001, patterns-006 (Java nói chung chưa có câu cụ thể) |

## Id câu ngân hàng được đề xuất gắn `seen`

| Id câu | Topic | Review | Company | Year |
|--------|-------|--------|---------|------|
| api-001 | api | #21 | Next Practice (PTC B.O.T.) | 2023 |
| frontend-034 | frontend | #21, #26, #37 | Next Practice / Naver / Naver | 2023 / 2022 / 2024 |
| frontend-021 | frontend | #21 | Next Practice (PTC B.O.T.) | 2023 |
| osnet-038 | osnet | #22 | Dytechlab | 2023 |
| architecture-034 | architecture | #22 | Dytechlab | 2023 |
| architecture-057 | architecture | #22 | Dytechlab | 2023 |
| design-096 | design | #22 | Dytechlab | 2023 |
| db-006 | db | #22 | Dytechlab | 2023 |
| db-032 | db | #23, #24, #25 | thread thảo luận (không nêu công ty) | 2023 |
| db-013 | db | #23 | thread thảo luận | 2023 |
| db-001 | db | #23, #40 | thread / N*B | 2023 / 2024 |
| sql-001 | sql | #27 | WorldQuant | 2022 |
| sql-125 | sql | #27 | WorldQuant | 2022 |
| behavioral-032 | behavioral | #31 | không nêu công ty | 2023 |
| behavioral-109 | behavioral | #31 | không nêu công ty | 2023 |
| jvm-106 | jvm | #32 | không nêu công ty | 2023 |
| concurrency-003 | concurrency | #32, #40 | không nêu công ty / N*B | 2023 / 2024 |
| db-076 | db | #32 | không nêu công ty | 2023 |
| primer-016 | primer | #32 | không nêu công ty | 2023 |
| behavioral-115 | behavioral | #33, #34 | NEXON VINA / rapiddweller | 2024 / 2024 |
| behavioral-108 | behavioral | #33, #34 | NEXON VINA / rapiddweller | 2024 / 2024 |
| behavioral-012 | behavioral | #34 | rapiddweller GmbH | 2024 |
| architecture-044 | architecture | #35 | không nêu công ty | 2024 |
| osnet-037 | osnet | #39 | Công ty công nghệ Bằng Hữu - Amigo | 2024 |
| spring-001 | spring | #40 | N*B | 2024 |
| osnet-039 | osnet | #40 | N*B | 2024 |
| patterns-009 | patterns | #40 | N*B | 2024 |
| microservices-001 | microservices | #40 | N*B | 2024 |
| patterns-006 | patterns | #40 | N*B | 2024 |

## Ghi chú (không gắn seen vì chưa có câu khớp rõ trong q-*.js)

- #28, #29, #30: bài lời khuyên/thảo luận chung, không phải review của một ứng viên cho một công ty; không có câu hỏi kỹ thuật cụ thể để ánh xạ.
- #31: phần "ý tưởng mới", "đọc blog" và "mới hay cũ" chưa có câu q-* tương ứng; chỉ behavioral-032 (vì sao nghỉ) và behavioral-109 (mục tiêu 2–3 năm) là rõ.
- #32: reactive programming trong Java, SSR so với CSR và Elasticsearch client Java chưa có câu q-* khớp; jvm-106, concurrency-003, db-076 và primer-016 là các câu gần nhất.
- #33: phần QA game (FPS/MMORPG, mô hình nhân vật/vũ khí) và bài viết/ngữ pháp tiếng Anh không có q-*; behavioral-115/108 tương ứng phần giới thiệu bản thân và vì sao chọn công ty.
- #34: phần "cách chọn solution/thiết kế" với cofounder chưa có q-*; behavioral-115/108/012 tương ứng phần giới thiệu, vì sao apply và lương mong muốn.
- #35: chỉ có câu ước lượng xe bus/quả bóng bàn; kiến thức dữ liệu và giải thuật cùng Codility không phải q-*.
- #36: buổi phỏng vấn không hỏi kiến thức Java core/spring, chỉ live coding; không có q-* cho live coding.
- #37: 2sum live-code và chủ đề MFE không có q-*; frontend-034 là câu React cơ bản gần nhất.
- #38: LP/work simulation, LLD, LinkedList/Heap và 5 vòng Amazon không có q-* khớp; design-001 là cách dẫn dắt buổi SD, không phải câu trả lời của ứng viên.
- #39: bài test giấy về SAN/VM/RAID và phần định hướng/xử lý ticket không có q-*; osnet-037 là câu mô hình mạng gần nhất.
- #40: "Java nói chung" không tương ứng một câu cụ thể; các câu spring-001, osnet-039, db-001, concurrency-003, patterns-009, microservices-001 và patterns-006 ứng với từng mảng kỹ thuật được nêu.
- #23–#25: đây là ba bài trong một thread thảo luận về index/PK, không phải ba ứng viên; vẫn giữ riêng vì task yêu cầu phủ 20 bài #21–#40.

## Chuẩn bị gắn `seen` (integrator)

Ở mỗi câu trong bảng "Id câu ngân hàng được đề xuất gắn seen", thêm field:

seen: [{ company: 'Next Practice (PTC B.O.T.)', year: 2023, round: 'Round 2', url: 'https://voz.vn/t/event-box-cntt-2023-chia-se-kinh-nghiem-phong-van.694369/page-10#post-23829869' }]

- Chỉ gắn khi câu hỏi thật sự xuất hiện trong bài; câu chỉ cùng chủ đề chung thì không gắn.
- Câu xuất hiện ở nhiều review (db-001, concurrency-003, frontend-034, behavioral-115, behavioral-108) gắn nhiều mục seen, tối đa 5 mục, mỗi mục một URL khác nhau.
- Thứ tự mục seen nên theo mức liên quan, URL của bài có câu hỏi rõ nhất đứng trước.

## Notes

- `node scripts/check-owned.js tasks/T3961-v5b-seen-map-2.md` -> `check-owned: no js/data file owned, nothing to check` (file task chỉ sở hữu một file docs, không có js/data).
- `bash scripts/verify-staged.sh HEAD` -> `verify: OK (content-only, smoke skipped)`: bản HEAD validate sạch.
- `node scripts/validate.js` trên working tree hiện đỏ do thay đổi chưa commit của agent khác, không phải file này: `js/data/q-banking.js` mất dấu `)` ở dòng 5131 (syntax error) và nhiều `related` trỏ `banking-*` chưa tồn tại. Không sửa file của người khác theo luật.
- Validate trên bản HEAD gốc + file này: `OK — không có lỗi.` (exit 0), chỉ có cảnh báo `path.js` 56 bài học chưa nằm trong PATH và `search-index.js` đang cũ — đều là cảnh báo, không phải lỗi.
- File này không sửa `js/data`, không commit, không stash/checkout/reset.

Status: DONE — đã đối chiếu đủ 20 bài #21–#40, chỉ ghi file trong Owns, chưa sửa data, chưa commit.
