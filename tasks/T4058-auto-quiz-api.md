# T4058 — 10 câu trắc nghiệm (api) vào quiz-spring.js

Status: DONE
Agent: kilo
Owns: `js/data/quiz-spring.js`
After: T4040

Thêm **10 câu trắc nghiệm** vào `js/data/quiz-spring.js` (topic `api`; id `qz-api-NNN` nối tiếp số lớn nhất của topic trong mọi file quiz: `grep -ho "qz-api-[0-9]*" js/data/quiz*.js | sort -V | tail -1`).

Chủ đề: REST status code đúng tình huống (409 vs 422 vs 400, 202 cho tác vụ dài), idempotency PUT/POST/PATCH, ETag + If-Match, phân trang cursor, ProblemDetail, HTTP caching header, gRPC vs REST. Chỉ hỏi kiến thức chắc chắn đúng; khác với các câu qz-api đã có.

> Vòng 11 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

> **Đã bão hoà, KHÔNG viết thêm câu về:** circuit breaker, idempotency key (cơ bản), Semaphore, structured concurrency, Redis distributed lock, token bucket rate limit (ở mức giải thích; riêng bài live-coding cài đặt thì được), cache stampede, phân trang keyset/OFFSET, bật virtual threads (spring.threads.virtual.enabled, pinning cơ bản), 4 golden signals. Nếu ý được giao trùng các chủ đề này, chọn góc khác hẳn và ghi vào Notes.

Theo AGENTS.md mục "Câu trắc nghiệm": dạng tình huống/đoạn code thật, không hỏi định nghĩa suông; khoảng 1/4 là `multi: true` (Chọn 2); đáp án đúng rải đều vị trí; `explain` giải thích vì sao đúng **và vì sao từng phương án sai** là sai.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x và 4.x (ghi rõ phiên bản khi khác nhau), Hibernate 6/7, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/quiz-spring.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes

- Đã thêm 10 câu `qz-api-126`..`qz-api-135` vào cuối `js/data/quiz-spring.js`, trước dòng `);` cuối. Không sửa mục cũ, không sửa file nội dung khác. `check-owned: OK`; `node --check` OK.
- Góc đã chọn (tránh các ý đã bão hoà):
  - 126 (mid): PATCH có `delta` tương đối không idempotent; retry cộng trùng; so PUT/PATCH/JSON Merge Patch.
  - 127 (senior): 200 khi xong vs 202 khi chưa xong theo từng request; contract phải xử lý cả hai; 202 không phải đã xong.
  - 128 (senior): race unique index -> 409, không 500; SELECT-then-INSERT là TOCTOU.
  - 129 (senior): DELETE có If-Match: khớp 204, lệch 412; idempotent không bỏ precondition.
  - 130 (lead, multi Chọn 2): ProblemDetail 500 không lộ stack/SQL; `status` trong body khớp 500, không 200/502.
  - 131 (mid): If-None-Match có ưu tiên hơn If-Modified-Since; 304 không body.
  - 132 (lead, multi Chọn 2): Protobuf tiến hoá: thêm số field mới an toàn; không tái sử dụng số, reserve; đổi tên/đổi kiểu/tái dùng số không an toàn tuyệt đối.
  - 133 (senior): PUT idempotent nhưng không conflict-free; cần ETag/If-Match; idempotency-key chỉ chống retry trùng.
  - 134 (mid): DELETE hai lần: 204 lại hợp lý, 404 nếu tài liệu hóa; không 409/202.
  - 135 (lead): gRPC/HTTP2 multiplex trên một connection; L4 LB không cân bằng từng RPC; dùng L7/client-side LB.
- Đã bỏ góc "phân trang cursor" vì qz-api-050 và luật bão hoà (keyset/OFFSET). ProblemDetail gốc đã có 017/053/112 nên 130 đi góc 500 không lộ chi tiết; caching cơ bản đã có 015/056/067/069/072/090/102/103/109/110 nên 131 đi góc ưu tiên If-None-Match/If-Modified-Since.
- `node scripts/build-light-index.js` OK (đã ghi `js/data/index-light.js`, gồm 10 câu mới). `node scripts/check-owned.js tasks/T4058-auto-quiz-api.md` -> `check-owned: OK`; `node --check js/data/quiz-spring.js` OK.
- `node scripts/validate.js` còn 1 lỗi thuộc file khác, không phải file sở hữu: `js/data/labs-thread-test.js` là file mới untracked nhưng chưa khai báo trong `js/core/data-manifest.js` (agent khác đang làm lab thread). Cần owner thêm vào manifest hoặc xoá file scratch; T4058 không sửa file khác theo luật 3. Các cảnh báo còn lại (`path.js` có bài học chưa nằm trong PATH, `related-index.js`/`search-index.js` cũ) là index sinh ra do thêm dữ liệu, cần chạy `node scripts/build-related-index.js` và `node scripts/build-search-index.js` ở bước tích hợp/final.
- Không commit, không branch, không kill process theo tên, không mở browser, không npm install.
