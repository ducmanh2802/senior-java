# T4740 — 2 code review lab mới (thanh toán, thread-safety) vào labs-review.js

Status: DONE
Agent: kilo
Owns: `js/data/labs-review.js`
After: T4733

Thêm **2 code review lab mới** vào `js/data/labs-review.js` (id `lab-review-NNN` nối tiếp số lớn nhất hiện có, tính cả 2 lab T4733 vừa thêm; đọc toàn bộ lab hiện có để không trùng).

Tình huống gợi ý (nếu trùng, chọn PR khác chưa có và ghi Notes):
1. **PR gọi API thanh toán có retry nhưng thiếu idempotency key và retry cả lỗi 4xx**: timeout mạng khiến request đầu có thể đã thành công, retry tạo giao dịch thứ hai; review nêu blocker, yêu cầu key ổn định, phân loại lỗi retry được, lưu trạng thái và đối soát.
2. **PR dùng SimpleDateFormat/static mutable state hoặc HashMap dùng chung trong singleton service**: dữ liệu sai/lỗi khi nhiều thread, test đơn luồng vẫn xanh; đề xuất DateTimeFormatter bất biến, ConcurrentHashMap/copy, hoặc thiết kế không chia sẻ state.

Mỗi lab theo AGENTS.md mục 10: id `lab-<category>-NNN` nối tiếp, level senior, scenario mở đầu bằng bối cảnh hệ thống + triệu chứng + số liệu, artifacts giống thật (log/jstack/GC log/EXPLAIN…) mỗi artifact ≥ 200 ký tự và **tự nhất tất** với answer (tên thread, lock id, timestamp, số liệu khớp nhau), questions ≥ 2, hints ≥ 2 tăng dần, answer có Nguyên nhân gốc / Dẫn chứng trích dòng cụ thể / Cách sửa / Phòng ngừa, rubric ≥ 3 ý.

## Luật
- Đọc AGENTS.md trước (mục 4–6, 9, 10, 12, 16 tuỳ loại nội dung). **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ**; không lẫn chữ Trung/Nhật/Hàn.
- Trong nội dung đưa vào js/data: **không** dùng dấu huyền (backtick), **không** dùng chuỗi nội suy đô-la-mở-ngoặc của template literal; chỉ dùng markup AGENTS.md mục 5 (**đậm**, {{code}}, ###, bảng, ~~~java/sql/yaml/json/seq/flow).
- **Chỉ THÊM** nội dung mới vào đúng file Owns; không sửa mục đã có, không sửa file khác, không commit, không chạy git, không mở trình duyệt, không npm install.
- Trước khi viết: đọc nhanh nội dung hiện có của file/chủ đề để **không trùng ý** (qtool list/show, grep id + tiêu đề). Nếu ý được giao đã có, chọn góc gần nhất chưa có và ghi Notes.
- Kiến thức phải ĐÚNG: Java 17/21, Spring Boot 3.x và 4.x (ghi rõ phiên bản khi khác nhau), Hibernate 6/7, PostgreSQL 15+, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa API/flag/giá trị mặc định/số liệu; không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm chuẩn bị phỏng vấn Senior/Lead: giải thích từ gốc, từng bước, VÌ SAO, ví dụ cụ thể có số liệu khớp nhau.
- Debug lab: đọc kỹ mục 10; artifact và answer phải tự nhất quán; không sửa lab đã có.

## Nghiệm thu
`node --check js/data/labs-review.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4740-auto-labs-review-2.md` → `check-owned: OK`. KHÔNG commit.

Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi rõ id/nội dung đã thêm và các quyết định thay thế nếu có. KHÔNG commit.

## Notes

Đã thêm 2 lab vào `js/data/labs-review.js`, id nối tiếp sau 033 (T4733 đã thêm 032/033):

- **lab-review-034** — "PR Payout ra ngân hàng qua TechPay: retry không idempotent và retry cả lỗi 422" (senior). 4 artifact (PR-9101.md, PayoutClient.java, bank-payouts.log, app-payout.log), 3 questions, 3 hints, 7 rubric. Answer có **Tóm tắt:** / ### Nguyên nhân gốc / ### Dẫn chứng (trích dòng cụ thể) / ### Cách sửa / ### Phòng ngừa / ### Test cần thêm / ### Cách viết comment review / > Senior tip. Nội dung: thiếu Idempotency-Key + retry POST /v1/transfers → PAY-7781/PAY-7782 trùng 24.500.000 VND cho PO-55120; retry 422 vĩnh viễn làm PO-55121 gọi 3 lần; timeout 2000ms vs p99 8s; log lộ accountNumber/amount; thiếu trạng thái/unique/đối soát. Gợi ý 1 trùng lab-027 (client gọi đối tác thanh toán, retry không an toàn, HashMap) nên đổi ngữ cảnh sang payout ra ngân hàng, giữ nguyên bài học.
- **lab-review-035** — "PR UserProfileCache trong singleton @Component: HashMap chung, check-then-act và cache không bao giờ hết hạn" (senior). 4 artifact (PR-8802.md, UserProfileCache.java, profile-cache.log, db-profile-queries.log), 3 questions, 3 hints, 7 rubric. Answer cùng cấu trúc trên. Nội dung: HashMap không thread-safe + check-then-act/duplicate load (777001 load "B" trước commit rồi put sau, ghi đè "B Updated"); không invalidate → 482131 vẫn thấy "An" sau commit "An Nguyen"; không TTL/size/eviction → ~900k entry/pod, heap 1.8GB/2GB, OOM/restart; refresh duyệt keySet → CME 14:02:11.220; snapshot() expose map mutable. Gợi ý 2 có nhánh SimpleDateFormat/static mutable state; lab-005 đã phủ static SimpleDateFormat trong CSV export nên chọn nhánh HashMap trong singleton @Component.

Kiểm tra: `node --check js/data/labs-review.js` OK; `node scripts/build-light-index.js` OK (ghi js/data/index-light.js); `node scripts/validate.js` → `OK — không có lỗi.` (có warning unrelated về path/assess/related/search index); `node scripts/check-owned.js tasks/T4740-auto-labs-review-2.md` → `check-owned: OK`. Không commit, không sửa file khác.

Reviewed-by: kilo (T4740R)
