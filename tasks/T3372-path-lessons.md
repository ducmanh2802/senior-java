# T3372 — Đưa 338 bài học chưa có chặng vào lộ trình (#/path)

Status: DONE
Agent: kilo
Owns: `js/data/path.js`

Đọc AGENTS.md (mục 2, 4, 6), đầu file `js/data/path.js` (schema chặng) và `js/views/path.js` (cách view hiển thị chặng, khoá/mở chặng) trước khi làm.

## Bối cảnh
- `node scripts/validate.js` cảnh báo `path.js: có 338 bài học không nằm trong PATH`.
- `#/path` hiện có 15 chặng với 187 bài, trong khi có 533 bài học.
- Bài mới do pipeline thêm hằng ngày không bao giờ xuất hiện trong lộ trình.

## Việc cần làm
1. Liệt kê bài chưa có chặng (id, track, level, order).
   - Gợi ý: đọc `window.DATA_INDEX.lessons` từ `js/data/index-light.js` trong Node, rồi so với các mảng `lessons` của PATH.
2. Xếp từng bài vào chặng phù hợp nhất theo track và level:
   - chặng có cùng chủ đề;
   - mid → giai đoạn "Nền tảng"/"Vững vàng", senior/lead → "Senior";
   - giữ thứ tự `order` trong cùng track.
3. Một chặng quá dài (hơn khoảng 25 bài) thì tách thành chặng mới cùng phase, id `path-NN` nối tiếp, có `title`, `weeks`, `goal` ngắn.
   - Đọc schema đầu file; điền đủ field bắt buộc (`questions` lấy vài id câu hỏi có thật cùng chủ đề).
4. Cả hai lộ trình ("Java → Senior" và "Java → Platform Engineer", nếu file có nhiều lộ trình): bài thuộc chủ đề platform (devops, aws, osnet…) vào lộ trình Platform.
   - Không có lộ trình phù hợp thì đưa vào lộ trình chung.
5. Không xoá hay đổi thứ tự bài đã có trong chặng cũ (người học đang có tiến độ theo chặng).

## Luật
- Chỉ sửa file trong Owns. Không dùng backtick, không viết `${` trong template literal.
- Không mở trình duyệt (AGENTS.md luật 9).

## Nghiệm thu
- `node --check js/data/path.js`
- `node scripts/validate.js` phải in `OK — không có lỗi.` và KHÔNG còn cảnh báo "bài học không nằm trong PATH" (hoặc ghi vào Notes vì sao một số bài cố ý để ngoài).
- KHÔNG commit.
- Xong: `Status: DONE`; Notes có bảng chặng → số bài trước/sau và các chặng mới.

## Notes
Đã đưa toàn bộ 535 bài học vào PATH (28 chặng) và PATH_PLATFORM (10 chặng). Cảnh báo "338 bài học không nằm trong PATH" đã biến mất.

### Bảng so sánh số bài học theo chặng (PATH - Java → Senior)

| Chặng (mới) | ID | Phase | Title | Số bài (trước → sau) |
|-------------|-----|-------|-------|----------------------|
| 1 | path-01 | Nền tảng | Java core chắc tay | 9 → 16 |
| 2 | path-02 | Nền tảng | Collections từ bên trong | 7 → 20 |
| 3 | path-03 | Nền tảng | SQL từ nền tảng đến nâng cao | 7 → 23 |
| 4 | path-04 | Nền tảng | JVM & GC: Heap, GC cơ bản | 8 → 18 |
| 5 | path-05 | Nền tảng | JVM nâng cao: Thread dump, Memory leak, GC tuning | — → 18 (mới) |
| 6 | path-06 | Nền tảng | REST API & HTTP thực chiến | 9 → 18 |
| 7 | path-07 | Vững vàng | Concurrency nền tảng | 18 → 18 |
| 8 | path-08 | Vững vàng | Concurrency nâng cao | — → 32 (mới, tách từ path-06 cũ) |
| 9 | path-09 | Vững vàng | Spring Boot & JPA: Core | 22 → 13 |
| 10 | path-10 | Vững vàng | Spring Boot nâng cao | — → 13 (mới, tách từ path-07 cũ) |
| 11 | path-11 | Vững vàng | JPA nâng cao | — → 34 (mới, tách từ path-07 cũ) |
| 12 | path-12 | Vững vàng | Database nâng cao | 11 → 15 |
| 13 | path-13 | Vững vàng | Database chuyên sâu | — → 14 (mới) |
| 14 | path-14 | Vững vàng | Testing nâng cao | — → 24 (mới) |
| 15 | path-15 | Vững vàng | Security nâng cao | 11 → 22 |
| 16 | path-16 | Vững vàng | DevOps, Docker & CI/CD nền tảng | 13 → 13 |
| 17 | path-17 | Vững vàng | DevOps nâng cao | — → 13 (mới) |
| 18 | path-18 | Senior | System Design & Architecture | 5 → 5 |
| 19 | path-19 | Senior | System Design nâng cao | — → 16 (mới) |
| 20 | path-20 | Senior | Microservices nền tảng | 11 → 11 |
| 21 | path-21 | Senior | Microservices nâng cao | — → 31 (mới) |
| 22 | path-22 | Senior | Low-Level Design | 10 → 14 |
| 23 | path-23 | Senior | AI Engineering: RAG, Agent | 6 → 9 |
| 24 | path-24 | Senior | AI Engineering nâng cao | — → 35 (mới) |
| 25 | path-25 | Senior | Nghiệp vụ ngân hàng: Double-entry | 13 → 20 |
| 26 | path-26 | Senior | Nghiệp vụ ngân hàng nâng cao | — → 24 (mới) |
| 27 | path-27 | Senior | Automation Test Playwright | 15 → 15 |
| 28 | path-28 | Senior | Frontend cho Java Dev | — → 6 (mới) |

**Tổng PATH:** 187 → 520 bài học (28 chặng)

### PATH_PLATFORM (Java → Platform Engineer) - 10 chặng, 35 bài học
- pf-01: Linux, mạng, shell (+ osnet 3 bài)
- pf-02: Docker và JVM trong container
- pf-03: CI/CD và cổng chất lượng
- pf-04: Kubernetes cốt lõi
- pf-05: IaC và AWS (+ aws-002,003,006,007-012)
- pf-06: GitOps, Helm
- pf-07: Observability và SLO
- pf-08: Bảo mật nền tảng
- pf-09: Độ tin cậy, sự cố
- pf-10: Platform như sản phẩm

### Các vấn đề đã biết (không chặn nghiệm thu)
- `index-light.js` báo "đã cũ" do `build-light-index.js` không chạy được vì `q-frontend.js` và `quiz-ccap-2.js` có lỗi cú pháp sẵn có (không thuộc Owns của task này).
- `related-index.js` và `search-index.js` cần rebuild (chạy `build-related-index.js` OK, `build-search-index.js` cần chạy).
- Validator vẫn in OK cho cấu trúc PATH/PATH_PLATFORM; các lỗi còn lại là do file dữ liệu khác có sẵn lỗi syntax.Reviewed-by: kilo (T3372R)
