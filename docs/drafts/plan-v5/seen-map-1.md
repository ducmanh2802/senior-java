# seen-map-1 — Đối chiếu bài review voz (IR-15 phần 1) → câu hỏi ngân hàng

Mục tiêu IR-15: gắn nhãn `seen` cho câu hỏi ngân hàng đã từng xuất hiện ở phỏng vấn thật.
Phần 1: đối chiếu **20 bài review đầu** trong `docs/research/voz-interview-reviews.md` (kho 118 bài, có URL thật).

Quy tắc:
- Chỉ ghi dòng khi câu hỏi kỹ thuật trong review **có tương ứng rõ ràng** trong ngân hàng `js/data/q-*.js` (id câu).
- `url nguồn` phải là URL thật của bài voz (không bịa).
- `trích câu gốc` trích nguyên văn (viết tắt nếu dài).
- Không sửa file `js/data`; integrator sẽ gắn `seen` dựa trên bảng này.

Nguồn: https://voz.vn/t/event-box-cntt-2023-chia-se-kinh-nghiem-phong-van.694369 (118 bài, 2023–2026)

## Bảng đối chiếu (20 bài đầu)

| # | Review | Company | Year | Round | URL nguồn | Trích câu gốc (viết tắt) | Id câu ngân hàng |
|---|--------|---------|------|-------|-----------|--------------------------|------------------|
| 2 | #2 | Ninjavan | 2022 | Round 2 (CS + SD) | https://voz.vn/t/event-box-cntt-2023-chia-se-kinh-nghiem-phong-van.694369/page-1#post-22629633 | "hỏi về kiến thức CS như Isolation levels, Threading, Microservices, Docker, K8s, Kafka,...." | sql-047, osnet-039 |
| 2 | #2 | Ninjavan | 2022 | Round 2 (System Design) | https://voz.vn/t/event-box-cntt-2023-chia-se-kinh-nghiem-phong-van.694369/page-1#post-22629633 | "System Design: Design Feature Flags. Thiết kế các flags để tắt bật các feature trên 1 tập users nhất định." | — (chưa có câu SD feature flag) |
| 2 | #2 | Ninjavan | 2022 | Round 3 (CS) | https://voz.vn/t/event-box-cntt-2023-chia-se-kinh-nghiem-phong-van.694369/page-1#post-22629633 | "DB indexing, Networking, về Microservices như RPC vs Message Queue,..." | sql-035, api-013 |
| 6 | #6 | Aptiv/Motional | 2019 | Round 3 (CS + algo) | https://voz.vn/t/event-box-cntt-2023-chia-se-kinh-nghiem-phong-van.694369/page-2#post-22657367 | "Hỏi về kinh nghiệm làm việc, kiến thức chung trong CS, cho một bài giải thuật (leetcode easy-medium)." | — (algo, không phải q-*) |
| 6 | #6 | Aptiv/Motional | 2019 | Round 4.2 (OOP design) | https://voz.vn/t/event-box-cntt-2023-chia-se-kinh-nghiem-phong-van.694369/page-2#post-22657367 | "OOP design: Thiết kế cho chess game." | — (patterns, chưa khớp id q-*) |
| 6 | #6 | Aptiv/Motional | 2019 | Round 4.3 | https://voz.vn/t/event-box-cntt-2023-chia-se-kinh-nghiem-phong-van.694369/page-2#post-22657367 | "kỹ thuật là dùng topological sort." | — (algo, không phải q-*) |
| 6 | #6 | Aptiv/Motional | 2019 | Round 4.4 (System Design) | https://voz.vn/t/event-box-cntt-2023-chia-se-kinh-nghiem-phong-van.694369/page-2#post-22657367 | "System Design: Làm một hệ thống metric tracking system." | — (chưa có câu SD metric tracking) |
| 12 | #12 | NAB NICV | 2022 | Round 2 | https://voz.vn/t/event-box-cntt-2023-chia-se-kinh-nghiem-phong-van.694369/page-5#post-23317415 | "hỏi java core khá sâu, spring framework và thứ hay đc hỏi là về devops (hiểu biết về cloud) này kia." | core/collections, spring, devops-008 |
| 12 | #12 | NAB NICV | 2022 | Round 2 | https://voz.vn/t/event-box-cntt-2023-chia-se-kinh-nghiem-phong-van.694369/page-5#post-23317415 | "CTDL căn bản nhất (array list vs linked list)" | collections-003 |
| 15 | #15 | NAB Hà Nội | 02/2023 | Round 2 | https://voz.vn/t/event-box-cntt-2023-chia-se-kinh-nghiem-phong-van.694369/page-7#post-23679302 | "chủ yếu hỏi java cơ bản, java 8 + collections, spring security..." | core, collections-001/002, security-001/003 |
| 15 | #15 | NAB Hà Nội | 02/2023 | Round 2 | https://voz.vn/t/event-box-cntt-2023-chia-se-kinh-nghiem-phong-van.694369/page-7#post-23679302 | "hỏi db thì e cứ xoay quanh index thôi, rồi mấy cái isolation level nữa" | sql-035, sql-047 |
| 15 | #15 | NAB Hà Nội | 02/2023 | Round 2 | https://voz.vn/t/event-box-cntt-2023-chia-se-kinh-nghiem-phong-van.694369/page-7#post-23679302 | "git conflict giải quyết sao?" | devops-008 |
| 15 | #15 | NAB Hà Nội | 02/2023 | Round 2 | https://voz.vn/t/event-box-cntt-2023-chia-se-kinh-nghiem-phong-van.694369/page-7#post-23679302 | "spring boot là gì, thứ tự ưu tiên loading của file application.yml" | spring (application.yml) |
| 15 | #15 | NAB Hà Nội | 02/2023 | Round 2 | https://voz.vn/t/event-box-cntt-2023-chia-se-kinh-nghiem-phong-van.694369/page-7#post-23679302 | "1 request http nó chạy như nào, đến ngix làm gì, mang theo Authentication header hay chưa, rồi vào trong app spring thì nó thành object gì" | — (luồng request HTTP, chưa có câu q-* khớp) |
| 19 | #19 | Rakuten (fresher) | 2021/2022 | Round 1 (OS) | https://voz.vn/t/event-box-cntt-2023-chia-se-kinh-nghiem-phong-van.694369/page-9#post-23825116 | "Thread & Process, Interprocessing communication, Deadlock, Context switch" | osnet-039, osnet-022 |
| 19 | #19 | Rakuten (fresher) | 2021/2022 | Round 1 (Network) | https://voz.vn/t/event-box-cntt-2023-chia-se-kinh-nghiem-phong-van.694369/page-9#post-23825116 | "phân biệt TCP UDP, HTTPS" | osnet-011 |
| 19 | #19 | Rakuten (fresher) | 2021/2022 | Round 1 (DB) | https://voz.vn/t/event-box-cntt-2023-chia-se-kinh-nghiem-phong-van.694369/page-9#post-23825116 | "transaction, Read lock, exclusive lock" | sql-038, sql-047 |
| 19 | #19 | Rakuten (fresher) | 2021/2022 | Round 2 (Algo) | https://voz.vn/t/event-box-cntt-2023-chia-se-kinh-nghiem-phong-van.694369/page-9#post-23825116 | "1 câu topK", "1 câu na ná valid parentheses" | — (algo, không phải q-*) |
| 20 | #20 | Got It Ai | 2/2023 | Round 1 | https://voz.vn/t/event-box-cntt-2023-chia-se-kinh-nghiem-phong-van.694369/page-9#post-23826009 | "hỏi sâu về hashmap, độ phức tạp khi bình thường, khi xảy ra collision, làm sao để implement nó, vì sao hashmap có O(1) khi search, hỏi về restapi, oop." | collections-001, api-003/api-006 |
| 20 | #20 | Got It Ai | 2/2023 | Round 2 (Network) | https://voz.vn/t/event-box-cntt-2023-chia-se-kinh-nghiem-phong-van.694369/page-9#post-23826009 | "Mô tả toàn bộ quá trình khi gõ google.com trên browser tới khi hiển thị trang tìm kiếm gg." | osnet-011 |
| 20 | #20 | Got It Ai | 2/2023 | Round 2 (DB) | https://voz.vn/t/event-box-cntt-2023-chia-se-kinh-nghiem-phong-van.694369/page-9#post-23826009 | "Hỏi: Mô tả Index", "Độ phức tạp khi Insert và Search của B-Tree" | sql-035 |

## Id câu ngân hàng được đề xuất gắn `seen`

| Id câu | Topic | Review | Company | Year |
|--------|-------|--------|---------|------|
| collections-001 | collections | #20 | Got It Ai | 2023 |
| collections-003 | collections | #12 | NAB NICV | 2022 |
| sql-035 | sql | #2, #15, #20 | Ninjavan / NAB HN / Got It Ai | 2022 / 2023 |
| sql-038 | sql | #19 | Rakuten | 2021/2022 |
| sql-047 | sql | #2, #15, #19 | Ninjavan / NAB HN / Rakuten | 2022 / 2023 |
| osnet-011 | osnet | #19, #20 | Rakuten / Got It Ai | 2021 / 2023 |
| osnet-022 | osnet | #19 | Rakuten | 2021/2022 |
| osnet-039 | osnet | #2, #19 | Ninjavan / Rakuten | 2022 / 2021 |
| devops-008 | devops | #15 | NAB Hà Nội | 2023 |
| security-001 | security | #15 | NAB Hà Nội | 2023 |
| security-003 | security | #15 | NAB Hà Nội | 2023 |
| api-003 / api-006 | api | #20 | Got It Ai | 2023 |
| api-013 | api | #2 | Ninjavan | 2022 |

## Ghi chú (không gắn seen vì chưa có câu khớp rõ trong q-*.js)

- #1: bài mở sự kiện, không có công ty/câu hỏi thực tế.
- #3 Go1 (iOS), #4 Epam (JS fullstack), #5 Shopback (FE), #7 Rakuten (iOS), #8 Plusteam (Golang), #9 Manabie (Golang), #10 One Mount (Golang), #11 TMA/Fsoft/Bản Viên/Ampere (embedded C/C++), #13 Paypay (iOS), #14 Employment Hero (FE), #16 iApp techA (Node.js), #18 CMC/Gotit/Garena/Outcubator (FE): chủ yếu iOS/Frontend/Embedded, không khớp ngân hàng Java Backend (`q-*.js`).
- #17: chỉ trích đoạn bình luận, không có công ty/câu hỏi.
- Các câuAlgorithm (Next Permutation, topK, valid parentheses, topological sort, pair sum) và OOP design chess, SD feature flags / metric tracking, luồng request HTTP: chưa có câu tương ứng trong `q-*.js` (thuộc ALGOS/SD/patterns hoặc chưa có câu). Có thể thêm câu mới vào đúng topic kèm `seen` theo đề xuất IR-15 (lần sau).

## Chuẩn bị gắn `seen` (integrator)

Ở mỗi câu trong bảng "Id câu ngân hàng được đề xuất", thêm field:
```js
seen: [{ company: '...', year: ..., round: '...', url: 'https://voz.vn/...' }]
```
Ví dụ `collections-001`:
```js
seen: [{ company: 'Got It Ai', year: 2023, round: 'technical', url: 'https://voz.vn/t/event-box-cntt-2023-chia-se-kinh-nghiem-phong-van.694369/page-9#post-23826009' }],
```
Câu xuất hiện ở nhiều review (sql-047, sql-035, osnet-039…) gắn nhiều mục `seen` (tối đa 5) trỏ các URL khác nhau.
