# T4719 — 4 câu hỏi test automation nâng cao vào q-autotest.js

Status: DONE
Agent: kilo
Owns: `js/data/q-autotest.js`

Thêm **4 câu hỏi mới** (topic `autotest`) vào `js/data/q-autotest.js`. Id `autotest-NNN` nối tiếp số lớn nhất hiện có; đọc 45 câu hiện có để không trùng.

Góc nội dung: (1) Playwright storageState/auth state dùng lại giữa test và nhiều vai trò; (2) dữ liệu test khi chạy song song: seed qua API/DB, unique run id, cleanup, test độc lập thứ tự; (3) chia shard CI theo thời lượng lịch sử, cân bằng shard, quarantine/tự động phát hiện flaky; (4) contract testing giữa UI/API/service (schema, consumer-driven) khi nào chọn cái nào. Level: 1 mid, 2 senior, 1 lead.

Mỗi câu theo AGENTS.md mục 4 và 6: **Tóm tắt:** → cơ chế bên trong từng bước và VÌ SAO → code Java/SQL ngắn (≤ 30 dòng) có comment hoặc ~~~seq/~~~flow cho luồng nhiều bên → bảng trade-off / khi nào dùng → pitfall production → `### Ví dụ đời thực` có số liệu → `### Trả lời mẫu khi phỏng vấn` dài 150–220 từ (giọng nói tự nhiên của ứng viên Senior) → `> Senior tip:`; follow 2–3 câu. Level đa dạng theo yêu cầu từng task.

## Luật
- Đọc AGENTS.md trước (mục 4–6, 9, 10, 12, 16 tuỳ loại nội dung). **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ**; không lẫn chữ Trung/Nhật/Hàn.
- Trong nội dung đưa vào js/data: **không** dùng dấu huyền (backtick), **không** dùng chuỗi nội suy đô-la-mở-ngoặc của template literal; chỉ dùng markup AGENTS.md mục 5 (**đậm**, {{code}}, ###, bảng, ~~~java/sql/yaml/json/seq/flow).
- **Chỉ THÊM** nội dung mới vào đúng file Owns; không sửa mục đã có, không sửa file khác, không commit, không chạy git, không mở trình duyệt, không npm install.
- Trước khi viết: đọc nhanh nội dung hiện có của file/chủ đề để **không trùng ý** (qtool list/show, grep id + tiêu đề). Nếu ý được giao đã có, chọn góc gần nhất chưa có và ghi Notes.
- Kiến thức phải ĐÚNG: Java 17/21, Spring Boot 3.x và 4.x (ghi rõ phiên bản khi khác nhau), Hibernate 6/7, PostgreSQL 15+, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa API/flag/giá trị mặc định/số liệu; không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm chuẩn bị phỏng vấn Senior/Lead: giải thích từ gốc, từng bước, VÌ SAO, ví dụ cụ thể có số liệu khớp nhau.

## Nghiệm thu
`node --check js/data/q-autotest.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4719-auto-q-autotest-1.md` → `check-owned: OK`. KHÔNG commit.

Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi rõ id/nội dung đã thêm và các quyết định thay thế nếu có. KHÔNG commit.

## Notes

- Đã thêm vào `js/data/q-autotest.js`: `autotest-046` (senior) Playwright storageState nhiều vai trò: file state riêng mỗi role, setup tạo trước suite, context riêng cho từng vai trò, xử lý TTL/401, ghi file nguyên tử tránh worker ghi đè, bảo mật credential; mở rộng từ `autotest-033` nên không lặp phần cơ bản.
- `autotest-047` (mid) test data song song: run id + worker id, seed qua API test-only hay DB, cleanup 3 lớp, chứng minh độc lập thứ tự bằng chạy ngẫu nhiên/song song; góc cụ thể hoá run id/cleanup so với chiến lược tổng quát ở `autotest-009`.
- `autotest-048` (senior) sharding CI theo thời lượng lịch sử: thu thập duration, thuật toán LPT, xử lý drift/test mới, quarantine + phát hiện flaky từ rerun-pass và nightly lặp; liên kết `autotest-014`, `autotest-018`, `autotest-019` nhưng đi sâu phân bổ shard/quarantine.
- `autotest-049` (lead) chọn contract testing theo ranh giới UI–API (OpenAPI schema), service–service REST (CDC Pact/Spring Cloud Contract), Kafka (schema registry + tương thích); bảng quyết định, chi phí vận hành và quản trị; mở rộng từ `autotest-021`.
- Đã chạy `node --check js/data/q-autotest.js`, `node scripts/build-light-index.js`, `node scripts/check-owned.js tasks/T4719-auto-q-autotest-1.md` → OK. `node scripts/validate.js` hiện còn lỗi ở `js/data/sdlc.js` (`sdlc-014`, ký tự lạ) do agent khác sửa đồng thời, không thuộc file sở hữu của task này; không có lỗi nào ở `q-autotest.js`.

Reviewed-by: opencode (T4719R)
