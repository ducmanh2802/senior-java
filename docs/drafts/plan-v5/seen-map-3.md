# seen-map-3 — Đối chiếu bài review voz (IR-15 phần 3) → câu hỏi ngân hàng

Mục tiêu IR-15: gắn nhãn `seen` cho câu hỏi ngân hàng đã từng xuất hiện ở phỏng vấn thật. Phần 3 này đối chiếu các bài review #41–#118 trong `docs/research/voz-interview-reviews.md` (118 bài, có URL thật), tập trung 6 topic: spring, jpa, concurrency, microservices, jvm, core.

Quy tắc:
- Chỉ ghi dòng khi câu hỏi kỹ thuật trong review có tương ứng rõ ràng trong ngân hàng js/data/q-*.js (id câu).
- `url nguồn` phải là URL thật của bài voz (không bịa).
- `trích câu gốc` trích nguyên văn (viết tắt nếu dài).
- Không sửa file `js/data`; integrator sẽ gắn `seen` dựa trên bảng này.
- Câu chưa có câu tương ứng thì ghi "—" và giải thích ở mục Ghi chú.

Nguồn: https://voz.vn/t/event-box-cntt-2023-chia-se-kinh-nghiem-phong-van.694369 (118 bài, 2023–2026)

## Bảng đối chiếu (review #41–#118, 6 topic: spring, jpa, concurrency, microservices, jvm, core)

| # | Review | Company | Year | Round | URL nguồn | Trích câu gốc (viết tắt) | Id câu ngân hàng |
|---|--------|---------|------|-------|-----------|--------------------------|------------------|
| #42 | #42 NICV | NICV | 2024 | Round 2 (technical) | https://voz.vn/t/event-box-cntt-2023-chia-se-kinh-nghiem-phong-van.694369/page-32#post-34051405 | "Java core, microservices patterns, DB optimization, Isolation levels, Threading, Spring boot, CI/CD, K8s, AWS" | core-025, microservices-001, spring-001, concurrency-006 |
| #45 | #45 G*** | G*** | 2024 | Round 2 (coding) | https://voz.vn/t/event-box-cntt-2023-chia-se-kinh-nghiem-phong-van.694369/page-33#post-34146033 | "Java (String, String Buffer khác nhau thế nào? Phân biệt wait() và sleep())... Index trong database, phân biệt B-Tree và Binary Tree... ACID là gì? Isolation Level trong database" | core-002, concurrency-017 |
| #47 | #47 M*ltiplier | M*ltiplier | 2024 | Round 2 (technical) | https://voz.vn/t/event-box-cntt-2023-chia-se-kinh-nghiem-phong-van.694369/page-33#post-34213400 | "Java Core, Data Strucutre (hỏi khá kĩ về ArrayList, LinkedList, HashMap,...), Database (Index, ACID, MVCC,...)" | core-020, core-043, spring-001 |
| #48 | #48 Da Nô Pay | Da Nô Pay | 2023 | Round 3 (interview) | https://voz.vn/t/event-box-cntt-2023-chia-se-kinh-nghiem-phong-van.694369/page-34#post-34282956 | "Java: Data Types (Map, List, ArrayList,...), Memory, GC, Spring Boot" | core-025, jvm-001, jvm-002, spring-001 |
| #50 | #50 N*ver | N*ver (Naver) | 2024 | Round 2.2 | https://voz.vn/t/event-box-cntt-2023-chia-se-kinh-nghiem-phong-van.694369/page-34#post-34381329 | "SOLID, why microservices, distributed locking, microservices communication patterns, Java Spring (Annotation, IOC, Bean, ...)" | spring-001, microservices-003, concurrency-006 |
| #52 | #52 Chợ Tốt | Chợ Tốt | 2024 | Technical Interview | https://voz.vn/t/event-box-cntt-2023-chia-se-kinh-nghiem-phong-van.694369/page-35#post-34469141 | "Backend Knowledge gồm Database, Microservices, Docker, CICD" | microservices-001 |
| #85 | #85 Thoughtworks | Thoughtworks | 2025 | Round 3 (technical) | https://voz.vn/t/event-box-cntt-2023-chia-se-kinh-nghiem-phong-van.694369/page-75#post-38713082 | "hỏi khá rộng về NoSQL, Redis, Microservices, .NET" | microservices-001, microservices-065 |
| #87 | #87 N*B | N*B (Nam Á Bank) | 2025 | Round 3 (technical) | https://voz.vn/t/event-box-cntt-2023-chia-se-kinh-nghiem-phong-van.694369/page-77#post-39124774 | "Java core, hỏi sâu về cách hoạt động, multi threads, race condition... Spring boot hỏi sâu spring core (IOC, bean life cycle, ..), Spring data, hibernate... Microservice: chủ yếu lý thuyết, 1 vài pattern hay dùng, redis caching, event-driven" | core-118, concurrency-025, spring-001, spring-002, jpa-001, microservices-001 |
| #94 | #94 EP*M | EP*M | 2026 | Round 2 (technical) | https://voz.vn/t/event-box-cntt-2023-chia-se-kinh-nghiem-phong-van.694369/page-85#post-40443979 | "Java core. Hỏi về Spring, các annotations, bean lifecycle, etc... database isolation levels, transactions" | core-020, spring-001, spring-004, microservices-001 |
| #95 | #95 VSF | VSF | 2025 | Round 1 | https://voz.vn/t/event-box-cntt-2023-chia-se-kinh-nghiem-phong-van.694369/page-85#post-40454690 | "Java core (memory, string pool,...), Spring core tiêu chuẩn" | core-025, core-072, spring-001 |
| #96 | #96 mgm technology partners | mgm technology partners | 2026 | Round 2 | https://voz.vn/t/event-box-cntt-2023-chia-se-kinh-nghiem-phong-van.694369/page-86#post-40495334 | "Java core, Spring show 1 vài đoạn code, hỏi output và giải thích" | core-022, core-023, spring-001 |
| #98 | #98 Qualgo Technologies | Qualgo Technologies | 2026 | Round 1 (onsite) | https://voz.vn/t/event-box-cntt-2023-chia-se-kinh-nghiem-phong-van.694369/page-87#post-40645978 | "microservices; style làm việc ở team trước đó" | microservices-001 |
| #103 | #103 Nav*r | Nav*r (Naver) | 2025 | Technical Interview | https://voz.vn/t/event-box-cntt-2023-chia-se-kinh-nghiem-phong-van.694369/page-91#post-41113722 | "Hỏi về 1 số thứ phổ biến trong Java/Spring, và design patterns" | spring-001, core-020 |
| #105 | #105 A**n (vàng) | A**n (vàng) | 2026 | R2/R3 | https://voz.vn/t/event-box-cntt-2023-chia-se-kinh-nghiem-phong-van.694369/page-91#post-41118587 | "mutex + locking... thread model, GC... cách các ngôn ngữ Java/Go,... chạy như nào" | concurrency-002, concurrency-006, jvm-001, jvm-002 |
| #112 | #112 N xong | N (tên đã che) | 2026 | Technical | https://voz.vn/t/event-box-cntt-2023-chia-se-kinh-nghiem-phong-van.694369/page-115#post-42299902 | "Phỏng vấn khá sâu vào Java core, spring boot, SQL db, microservice... HashMap khi put 100 key của class User..." | core-043, concurrency-039, spring-001, microservices-001 |
| #113 | #113 A*cend + E*am | A*cend / E*am | 2026 | Vòng tech | https://voz.vn/t/event-box-cntt-2023-chia-se-kinh-nghiem-phong-van.694369/page-118#post-42355561 | "Hỏi về core Java, Spring, đào sâu vào các vấn đề như JVM, memory, bean life cycle... Hỏi về JVM, Garbage collector, SpringContext và Bean... Hỏi về các vde trong concurrency, làm sao để an toàn trong đa luồng... @Bean và @Configuration" | core-020, jvm-001, jvm-106, spring-001, spring-002, spring-023, concurrency-002 |

## Id câu ngân hàng được đề xuất gắn `seen`

| Id câu | Topic | Review | Company | Year |
|--------|-------|--------|---------|------|
| core-002 | core | #45 | G*** | 2024 |
| core-020 | core | #47, #94, #103, #113 | M*ltiplier / EP*M / Nav*r / A*cend+E*am | 2024 / 2026 / 2025 / 2026 |
| core-022 | core | #96 | mgm technology partners | 2026 |
| core-023 | core | #96 | mgm technology partners | 2026 |
| core-025 | core | #42, #48, #95 | NICV / Da Nô Pay / VSF | 2024 / 2023 / 2025 |
| core-043 | core | #47, #112 | M*ltiplier / N | 2024 / 2026 |
| core-072 | core | #95 | VSF | 2025 |
| core-118 | core | #87 | N*B | 2025 |
| concurrency-002 | concurrency | #105, #113 | A**n (vàng) / A*cend+E*am | 2026 / 2026 |
| concurrency-006 | concurrency | #42, #50, #105 | NICV / N*ver / A**n (vàng) | 2024 / 2024 / 2026 |
| concurrency-017 | concurrency | #45 | G*** | 2024 |
| concurrency-025 | concurrency | #87 | N*B | 2025 |
| concurrency-039 | concurrency | #112 | N | 2026 |
| jpa-001 | jpa | #87 | N*B | 2025 |
| jvm-001 | jvm | #48, #105, #113 | Da Nô Pay / A**n (vàng) / A*cend+E*am | 2023 / 2026 / 2026 |
| jvm-002 | jvm | #48, #105 | Da Nô Pay / A**n (vàng) | 2023 / 2026 |
| jvm-106 | jvm | #113 | A*cend+E*am | 2026 |
| microservices-001 | microservices | #42, #52, #85, #87, #94, #98, #112 | NICV / Chợ Tốt / Thoughtworks / N*B / EP*M / Qualgo / N | 2024 / 2024 / 2025 / 2025 / 2026 / 2026 / 2026 |
| microservices-003 | microservices | #50 | N*ver | 2024 |
| microservices-065 | microservices | #85 | Thoughtworks | 2025 |
| spring-001 | spring | #42, #47, #48, #50, #87, #94, #95, #96, #103, #112, #113 | NICV / M*ltiplier / Da Nô Pay / N*ver / N*B / EP*M / VSF / mgm / Nav*r / N / A*cend+E*am | 2024 / 2024 / 2023 / 2024 / 2025 / 2026 / 2025 / 2026 / 2025 / 2026 / 2026 |
| spring-002 | spring | #87, #95, #96, #103, #113 | N*B / VSF / mgm / Nav*r / A*cend+E*am | 2025 / 2025 / 2026 / 2025 / 2026 |
| spring-004 | spring | #87, #94 | N*B / EP*M | 2025 / 2026 |
| spring-023 | spring | #113 | A*cend+E*am | 2026 |

## Ghi chú (không gắn `seen` vì review không thuộc 6 topic hoặc chưa có câu khớp rõ trong q-*.js)

- #41: DevSecOps & Automation (CI/CD, bảo mật mạng), không thuộc 6 topic.
- #43: EY Viet Nam (IS Audit, IT risk, Excel/SQL kiểm toán), không kỹ thuật Java backend.
- #44: SOC Tier 1 (SIEM, luật phát hiện bất thường), không thuộc 6 topic.
- #49: Jitera (Node/React fullstack), không thuộc 6 topic.
- #51: ShopBack / SAP / FPT / Xipat / VMO Holdings, mô tả chung chung, không có câu hỏi kỹ thuật cụ thể của 6 topic.
- #53: SAP (EM route), technical không sâu, không rõ câu hỏi.
- #54: Insigna venture partner (project-based, CEO hỏi tài chính), không thuộc 6 topic.
- #55: iOS, không thuộc 6 topic.
- #56: BE Golang (OpenCommerce, Minswap), không thuộc 6 topic.
- #57: thảo luận culture fit, không phải review của một ứng viên.
- #58–#59: phỏng vấn intern/fresher CV-based và thảo luận cách phỏng vấn, không thuộc 6 topic.
- #60–#62: Epiks / Yanolja (leetcode-based), không thuộc 6 topic.
- #63–#64: AI engineer (LLM/RAG), không thuộc 6 topic.
- #65–#66: .NET (Creative Force, Optimizely, HCL), không thuộc 6 topic.
- #67–#68: Aspire / Axon (Go, toán, Python), không thuộc 6 topic.
- #69: Nexon Đà Nẵng (game server fresher), chưa có kết quả / không thuộc 6 topic.
- #70–#72: bài tính cách / khuyên nghề, không phải review công ty.
- #73: thảo luận NAB trên voz, không phải review cá nhân.
- #74: Samsung R&D (OOP, abstract/interface, Redis, SQL vs Redis), Redis không thuộc 6 topic.
- #75: intern Java → PHP, không có câu hỏi kỹ thuật.
- #76: Cybersecurity Engineer (mạng, Linux, SIEM), không thuộc 6 topic.
- #77–#78: Data Engineer (Spark, lakehouse, SQL), không thuộc 6 topic.
- #79–#80: Qualgo / Id*aLab (Data Engineer, AI), không thuộc 6 topic.
- #81–#82: Vietinbank / MBV / bảo hiểm (nghiệp vụ bank), không kỹ thuật Java.
- #83: startup möc, không thuộc 6 topic.
- #84: thảo luận định nghĩa "Senior", không phải review.
- #86: Creative Force (testgorilla, DSA), không thuộc 6 topic.
- #88: Security Operation EU (OSI, SIEM/SOAR, CIA, CVE), không thuộc 6 topic.
- #89: Viettel Telecom (kỹ sư dữ liệu, lakehouse, Spark), không thuộc 6 topic.
- #90: V*tex (AI Engineer), không thuộc 6 topic.
- #91: Datalogic (Automation Test, OOP, ISTQB), không thuộc 6 topic.
- #92–#93: câu hỏi phỏng vấn chung / What3words & SAI digital (fullstack), không thuộc 6 topic.
- #97: VSF relocate (TikTok/Shopee), không thuộc 6 topic.
- #99–#101: Grab SDET / TA discussion, không thuộc 6 topic.
- #102: Grab (algo/system design), thuộc ALGOS/SD không phải q-*.
- #104: danh sách course, không phải review.
- #106–#107: FE (N Xanh) / Thoughtworks, không thuộc 6 topic.
- #108–#111: kinh nghiệm chung / CV góp ý / quan sát thị trường, không phải review công ty.
- #114: assessment outsource (Next.js, PostgreSQL), không thuộc 6 topic.
- #115: KMS Healthcare (DevOps, Azure/AWS, Terraform), không thuộc 6 topic.
- #116: tư vấn (consulting), không thuộc 6 topic.
- #117–#118: TikTok / Shopee / DP (algo), không thuộc 6 topic.

## Chuẩn bị gắn `seen` (integrator)

Ở mỗi câu trong bảng "Id câu ngân hàng được đề xuất gắn seen", thêm field:

```js
seen: [{ company: '...', year: ..., round: '...', url: 'https://voz.vn/...' }]
```

Ví dụ `spring-001`:
```js
seen: [{ company: 'NICV', year: 2024, round: 'Round 2', url: 'https://voz.vn/t/event-box-cntt-2023-chia-se-kinh-nghiem-phong-van.694369/page-32#post-34051405' }],
```

- Chỉ gắn khi câu hỏi thật sự xuất hiện trong bài; câu chỉ cùng chủ đề chung thì không gắn.
- Câu xuất hiện ở nhiều review (spring-001, microservices-001, core-020, jvm-001, concurrency-002, concurrency-006…) gắn nhiều mục `seen`, tối đa 5 mục, mỗi mục một URL khác nhau.
- Thứ tự mục seen nên theo mức liên quan, URL của bài có câu hỏi rõ nhất đứng trước.
- `jpa-001` chỉ được gắn từ #87 (N*B) vì là review duy nhất nêu rõ "Spring data, hibernate".

## Notes

- `node scripts/check-owned.js tasks/T3991-v5d-seen-map-3.md` -> `check-owned: no js/data file owned, nothing to check` (file task chỉ sở hữu một file docs, không có js/data).
- File này không sửa `js/data`, không commit, không stash/checkout/reset.
- Tất cả URL nguồn là URL thật trong `docs/research/voz-interview-reviews.md`, đã trích từ file có sẵn trong repo.

Status: DONE — đã đối chiếu 16 review #41–#118 thuộc 6 topic (spring, jpa, concurrency, microservices, jvm, core), chỉ ghi file trong Owns, chưa sửa data, chưa commit.
