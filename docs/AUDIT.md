# AUDIT — Còn gì chặn việc "học và thực hành ok"

Ngày: 2026-12-02 · Phạm vi: dữ liệu, luồng học, luồng thực hành, điều hướng, hiệu năng. Bỏ qua dashboard (đang làm lại).
Số liệu lấy từ HEAD (`2dd7470c`, snapshot sạch) trừ khi ghi "working tree". Dữ liệu ở HEAD: 3096 câu hỏi, 510 bài học, 3571 câu quiz, 165 algo, 237 lab, 56 bug, 95 SD.

## 1. Tóm tắt

1. Dữ liệu ở HEAD hợp lệ (`validate` OK). Nhưng working tree đang có 2 file vỡ cú pháp (`q-ai.js`, `sd-problems.js`). Nếu commit, topic AI còn 0 câu và kéo theo 115 lỗi link chết.
2. Chặn lớn nhất cho việc thực hành: mỗi lần **Chạy test** Java tốn 1 lượt hạn mức AI. Gói free chỉ có 3 lượt/ngày, dùng chung cho chấm, review và chạy. Mở qua `file://` thì không chạy được gì.
3. Quiz bị "lộ đáp án": ở 84% câu một đáp án (95% với topic claude), đáp án đúng là phương án dài nhất. Khoảng 160 lời giải nhắc "A/B/C" trong khi options đã bị xáo.
4. Luồng học bị đứt. PATH chỉ chứa 195/510 bài học. Bài học, ngân hàng câu hỏi, lab, bug và SD gần như không link sang nhau. SRS chỉ ôn câu hỏi và algo. `#/learn` không có ô tìm kiếm cho 510 bài.
5. Nội dung trùng lặp: 12 bài circuit breaker, ≥ 10 bài idempotency, 6 cặp bài gần như trùng tên. Menu có 28 mục, nhiều mục trùng mục đích. Vài route tải 11–29 MB dữ liệu.

## 2. Bảng vấn đề

| # | Mức | Khu vực | Vấn đề + bằng chứng | Đề xuất xử lý | Ai làm | Effort |
|---|---|---|---|---|---|---|
| 1 | P1 | Dữ liệu (working tree) | `js/data/q-ai.js:11954` có backtick trong template (`{id, question, …}`). `js/data/sd-problems.js:15013` có backtick quanh `ekyc.read`. Validate báo topic ai 0 câu. Kéo theo 80 lỗi ở `lessons-ai.js`, 13 ở `projects.js`, 12 ở `bugs.js`, 6 ở `path.js`. `index-light.js` cũ. | Thay backtick bằng `{{…}}`. Chạy `build-light-index`. Chặn commit nếu `node --check` của file data fail (verify-staged). | agent free (task đang mở) + integrator (gate) | S |
| 2 | P1 | Thực hành code | `api/run.js:43` gọi `charge(…,'run')`. `supabase/schema.sql` `consume_ai_quota` gộp mọi kind ≠ interview vào `ai_daily_limit`, mặc định 3 cho free. Học viên free chỉ chạy test được 3 lần/ngày, cho cả 566 bài tập + 165 algo + 56 bug. | Tách `run` khỏi hạn mức AI: rate-limit riêng (ví dụ 60/giờ/user) hoặc miễn phí khi có runner riêng. Hiển thị số lượt còn lại cạnh nút Chạy. | integrator | M |
| 3 | P1 | Thực hành code | Không đăng nhập hoặc không có passcode thì `ai.js:155` ném `no_passcode`/`no_auth`. Qua `file://` thì ném `no_server`. Bài tập chỉ "pass" khi chạy server (`learn.js:364`). Không có đường tự học offline. | Thêm nút "Tôi đã tự chạy local, đánh dấu xong" và "Tải file Main.java" (assemble + tests) để chạy bằng `java Main.java`. | integrator | S |
| 4 | P1 | Quiz/Exam | Đáp án đúng là phương án dài nhất ở 1392/1658 câu đơn (84%), topic claude 1043/1094 (95%). Học viên đoán theo độ dài vẫn được điểm cao, nên quiz mất giá trị đo lường. | Lint trong validate: cảnh báo khi option đúng dài hơn 1.5× trung bình các option khác. Giao task viết lại distractor theo topic, ưu tiên claude, devops, spring. | agent free (theo file quiz) + integrator (lint) | L |
| 5 | P2 | Quiz | Khoảng 160 `explain` nhắc chữ cái (`**A) …**`, `(B)`, "phương án C"…), ví dụ `qz-sql-004`, `qz-core-007..010`, `qz-devops-107`. `quiz.js:143`/`exam.js:176` xáo options nên chữ cái không còn khớp. | Viết lại explain theo nội dung option, không dùng chữ cái. Thêm lint regex trong validate. | agent free + integrator (lint) | M |
| 6 | P2 | Quiz | Topic `claude` có 1429/3571 câu (40%). Chọn "tất cả" (`quiz.js:135`) thì gần nửa phiên là câu Claude cert, lệch khỏi mục tiêu Java backend. | Bỏ claude khỏi pool mặc định. Chỉ giữ trong `#/exam/claude`. | integrator | S |
| 7 | P2 | Luồng học | PATH + PATH_PLATFORM chỉ chứa 195/510 bài học. 315 bài nằm ngoài. Nhiều nhất: banking 33, concurrency 31, jvm 28, microservices 27, jpa 25. Học theo lộ trình sẽ không gặp 62% bài. | Thêm "bài mở rộng" (optional) cho từng chặng, hoặc tạo chặng mới cho banking/ai/claude. Giữ cảnh báo trong validate. | integrator (path.js) | M |
| 8 | P2 | Liên kết chéo | `bank.js`, `flash.js`, `quiz.js`, `labs.js`, `bugs.js` không có link `#/learn/…` (0 lần). 79 bài học không có `related`. Lab không có field `related` (0/237). Trả lời sai một câu thì không có đường tới bài học dạy khái niệm đó. | Dựng reverse index lesson.related → question (461 câu đã được tham chiếu). Hiện "📖 Học bài này" trong bank/flash/quiz, và "Luyện tiếp: lab/bug" ở cuối bài học (theo tags). | integrator | M |
| 9 | P2 | SRS | `app.js:196` `dueItems()` chỉ lấy `questions` + `algos`. Bài học, bài tập, lab, bug được `setStatus('known')` (nên có `due`) nhưng không bao giờ xuất hiện để ôn. | Thêm lessons (ôn bằng `check`) và labs vào dueItems, hoặc bỏ lên lịch cho các kind này để tránh dữ liệu "ma". | integrator | M |
| 10 | P2 | Tìm kiếm | `#/learn` có 510 bài nhưng không có ô tìm, chỉ có TOC theo track. Không có tìm kiếm toàn cục (không có Ctrl+K). | Thêm ô lọc theo tiêu đề/tags vào learn (dùng `lite('lessons')`). Dài hạn: command palette tìm qua lite index (câu, bài, lab, algo). | integrator | S/M |
| 11 | P2 | Nội dung trùng | 12 bài circuit breaker (`lesson-design-004`, `microservices-015/016/025/027/029/031/033/035/037`, `devops-007`, `ai-006`). ≥ 10 bài idempotency (`microservices-002/006/014/020/026/028/030`, `design-005`…). Cặp gần trùng: `collections-012/016`, `concurrency-022/035`, `microservices-025/033`, `jvm-029/033` (trùng tên y hệt), `testing-014/020`, `core-008`/`modern-003`. | Gộp hoặc đánh `order` thành chuỗi "cơ bản → nâng cao". Bài trùng đánh dấu ẩn khỏi TOC. Cấm mk-backlog sinh tiếp chủ đề đã ≥ 3 bài. | integrator (quyết định) + agent free (gộp nội dung) | M |
| 12 | P2 | Hiệu năng | `check-budget`: `#/mock` 23 MB, `#/interview` 22.3 MB, `#/jobs/prep` 22.4 MB, `#/legal/about` 29.4 MB (chỉ để đếm số), `#/projects` 11.9 MB, `#/learn`/`#/path` 11 MB. Trên mobile 4G thì rất chậm. | about: dùng counts từ `index`. interview/jobs-prep: chỉ nạp `q:<file>` theo topic đã chọn. mock: nạp lười theo preset. learn/path: tách lessons theo track như `q:*`. | integrator | M/L |
| 13 | P2 | Chất lượng đáp án | 382/2799 câu tiếng Việt thiếu "Trả lời mẫu" (devops 64, microservices 43, sql 41, db 34, scenario 31, aws 30, claude 30, concurrency 24). 20 câu thiếu `**Tóm tắt:**` (ai 7, sql 5, api 4). 16 câu thiếu Senior tip. 252 câu < 3000 ký tự, 38 câu < 1500. | Sinh task "deepen" theo topic, ưu tiên devops/microservices/sql. Đổi cảnh báo validate thành danh sách id. | agent free | L |
| 14 | P2 | Level | mid 13% / senior 63% / lead 24% (mục tiêu 25/55/20). Người 4–5 năm thiếu bậc đệm. | Backlog chỉ nhận câu `mid` cho tới khi đạt ≥ 20%. | agent free | M |
| 15 | P2 | Menu | 28 mục trong 5 nhóm, nhiều mục trùng mục đích (xem mục 3). Nhóm "Sự nghiệp" lẫn Pricing, News và Invest. | Gộp theo mục 3. | integrator | M |
| 16 | P3 | Dữ liệu | 26 câu tiếng Việt gần như không dấu, ví dụ `modern-069..071`, `spring-047`, `sql-094..097`. | Thêm lại dấu (`scripts/find-nodiac.js`). | agent free | S |
| 17 | P3 | Dữ liệu | 23 cặp câu hỏi trùng 70 ký tự đầu: `modern-075/081`, `modern-076/082`, `jvm-080/087`, `jvm-081/088`, `sql-123/126`, `security-030/099`… | Review rồi đổi góc hỏi hoặc ẩn bản trùng (không xoá id, giữ tiến độ người dùng). | agent free | S |
| 18 | P3 | Labs | 16 lab có tổng artifact < 600 ký tự. 27 lab chỉ có 1 artifact. 3 cặp lab trùng tiêu đề. | Bổ sung artifact (log + metric) cho các lab mỏng. | agent free | M |
| 19 | P3 | Quiz | 155 `explain` < 200 ký tự (khó giải thích được vì sao từng phương án sai). Vị trí đáp án gốc lệch: B 44%, D 13% (đã xáo lúc chạy nên chỉ là dấu hiệu sinh dữ liệu cẩu thả). | Gộp vào task #4. | agent free | S |
| 20 | P3 | Roadmap vs Path | `roadmap.js` (26 tuần) có 0 id bài học. `path.js` có lộ trình riêng. `#/assess` dẫn vào PATH. Hai "kế hoạch" song song, không đồng bộ tiến độ. | Roadmap thành "lịch" sinh từ PATH (tuần → chặng), hoặc gộp hẳn (xem mục 3). | integrator | M |
| 21 | P3 | i18n | `check-i18n` ở HEAD lỗi 3: `topics-1.en.js` thiếu ids `autotest`, `banking`, `remote`. `stale-i18n.js` chạy > 120 s, không dùng được. | Cập nhật danh sách ids. Tối ưu stale-i18n (hash theo file). | integrator | S |
| 22 | P3 | Quiz markup | `quiz-spring.js` `qz-api-079/080` có `{{…{…}…}}` lồng nhau nên hiển thị sai (working tree). | Đưa vào `~~~json`. | agent free | S |
| 23 | P3 | Repo | 1543 file untracked (938 ở gốc: `tmp_*`, `fix_*`, `*.class`, file tên `C:UsersWindows…`, `{{word}}`). Một lệnh `git add -A` là commit rác, và agent dễ đọc nhầm file. | `.gitignore` theo pattern và dọn một lần. Agent ghi file tạm vào `.tmp/` duy nhất. | integrator | S |
| 24 | P3 | Mobile | Phần lớn CSS dùng `minmax(min(100%, …))`. Chỉ còn `roadmap.css:93` `.rm-table min-width:520px` và `interview.css:186` `min-width:430px`; cần chắc bảng nằm trong wrapper `overflow-x:auto`. | Kiểm tra khi test UI 360px. | integrator | S |

Đã kiểm tra, không thấy vấn đề: bài học đều có `exercises` + `check`; ALGOS đều có `tests` + `starter`; không có id trùng; lấy mẫu `test-algos` (algo-001, algo-120), `test-lessons` (microservices-033), `test-bugs` (bug-050) đều pass với JDK cục bộ; `check-budget`, `check-assess`, `check-aws`, `check-ckad`, `check-toeic-lr`, `check-upwork`, `check-freelance`, `check-path-media` đều OK.

## 3. Đề xuất gộp/giản lược menu (28 → ~16 mục)

**Học** (4): Lộ trình · Bài học · Ngân hàng câu hỏi · Ôn tập (SRS).
- `#/assess` thành bước đầu của `#/path` (nút "Kiểm tra đầu vào" trên trang path), bỏ khỏi menu.
- `#/roadmap` gộp vào `#/path` thành tab "Lịch theo tuần". Giữ route cũ, redirect sang `#/path/plan`.
- `#/flash` đổi tên thành "Ôn tập hôm nay" và gom mọi item đến hạn (xem #9).

**Luyện** (5): Trắc nghiệm · Thuật toán · Debug & Sửa bug · System Design · Dự án.
- `#/labs` + `#/bugs` thành một mục "Debug & sửa bug" có 2 tab, vì cùng mô hình "đọc artifact → tìm root cause".
- `#/sdlc` + `#/projects` thành mục "Dự án" có 2 tab ("Mô phỏng SDLC", "Pet project").

**Phỏng vấn** (3): Phỏng vấn thử (tab: tự bấm giờ = `#/mock`, với AI = `#/interview`) · Theo công ty · Luyện nói tiếng Anh.
- `#/speak` giữ nguyên. Không gộp với TOEIC S&W, vì speak là câu phỏng vấn còn TOEIC là định dạng đề thi.

**Chứng chỉ** (2): Thi thử (gồm `#/exam` + `#/ckad` + `#/aws` thành tab theo chứng chỉ; `exams.js` đã có id `ckad`, `claude`…) · TOEIC (tab L&R = `#/toeiclr`, S&W = `#/toeic`).

**Sự nghiệp** (3): Việc làm (`#/jobs`, có tab `#/news`) · STAR/CV (`#/career`) · Freelance (`#/upwork` + `#/freelance` thành 2 tab).
- `#/pricing` chuyển sang menu tài khoản / footer. `#/invest` (admin-only) giữ ẩn.

Giữ mọi route cũ dưới dạng alias để không vỡ bookmark và tiến độ.
