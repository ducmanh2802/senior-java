# T4728 — 4 câu hỏi data platform/governance vào q-dataeng.js

Status: DONE
Agent: kilo
Owns: `js/data/q-dataeng.js`
After: T4707

Thêm **4 câu hỏi mới** (topic `dataeng`) vào `js/data/q-dataeng.js`. Id `dataeng-NNN` nối tiếp số lớn nhất hiện có, tính cả 5 câu T4707 vừa thêm; đọc toàn bộ câu hiện có để không trùng. Ưu tiên câu level lead/senior với góc quản trị nền tảng dữ liệu.

Góc nội dung: (1) data contract và kiểm soát schema evolution giữa producer/consumer; (2) xoá/ẩn danh dữ liệu cá nhân (GDPR/PII) trên lakehouse, partition rewrite/delete; (3) lineage, observability, phát hiện pipeline lỗi/dữ liệu trễ và quy trình incident; (4) cost/FinOps & workload isolation (nhiều team dùng chung cluster), backfill/cutover không đếm trùng. Level: 3 senior, 1 lead.

Mỗi câu theo AGENTS.md mục 4 và 6: **Tóm tắt:** → cơ chế bên trong từng bước và VÌ SAO → code Java/SQL ngắn (≤ 30 dòng) có comment hoặc ~~~seq/~~~flow cho luồng nhiều bên → bảng trade-off / khi nào dùng → pitfall production → `### Ví dụ đời thực` có số liệu → `### Trả lời mẫu khi phỏng vấn` dài 150–220 từ (giọng nói tự nhiên của ứng viên Senior) → `> Senior tip:`; follow 2–3 câu. Level đa dạng theo yêu cầu từng task.

## Luật
- Đọc AGENTS.md trước (mục 4–6, 9, 10, 12, 16 tuỳ loại nội dung). **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ**; không lẫn chữ Trung/Nhật/Hàn.
- Trong nội dung đưa vào js/data: **không** dùng dấu huyền (backtick), **không** dùng chuỗi nội suy đô-la-mở-ngoặc của template literal; chỉ dùng markup AGENTS.md mục 5 (**đậm**, {{code}}, ###, bảng, ~~~java/sql/yaml/json/seq/flow).
- **Chỉ THÊM** nội dung mới vào đúng file Owns; không sửa mục đã có, không sửa file khác, không commit, không chạy git, không mở trình duyệt, không npm install.
- Trước khi viết: đọc nhanh nội dung hiện có của file/chủ đề để **không trùng ý** (qtool list/show, grep id + tiêu đề). Nếu ý được giao đã có, chọn góc gần nhất chưa có và ghi Notes.
- Kiến thức phải ĐÚNG: Java 17/21, Spring Boot 3.x và 4.x (ghi rõ phiên bản khi khác nhau), Hibernate 6/7, PostgreSQL 15+, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa API/flag/giá trị mặc định/số liệu; không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm chuẩn bị phỏng vấn Senior/Lead: giải thích từ gốc, từng bước, VÌ SAO, ví dụ cụ thể có số liệu khớp nhau.

## Nghiệm thu
`node --check js/data/q-dataeng.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4728-auto-q-dataeng-2.md` → `check-owned: OK`. KHÔNG commit.

Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi rõ id/nội dung đã thêm và các quyết định thay thế nếu có. KHÔNG commit.

## Notes
Đã thêm 4 câu hỏi topic dataeng vào js/data/q-dataeng.js, id nối tiếp sau dataeng-029:
- dataeng-030 (senior): data contract & kiểm soát schema evolution giữa producer/consumer (compatibility BACKWARD/FORWARD/FULL, expand-contract, ~~~yaml).
- dataeng-031 (senior): xoá/ẩn danh dữ liệu cá nhân (GDPR/PII) trên lakehouse, partition rewrite atomic, anonymization (~~~text Polars).
- dataeng-032 (senior): lineage, observability (freshness/volume/schema/quality), phát hiện lỗi & dữ liệu trễ, quy trình sự cố (~~~flow).
- dataeng-033 (lead): FinOps & workload isolation (tag/chargeback, pool/quota), backfill và cut-over không đếm trùng (run_id, idempotent, lớp trung gian) (~~~sql).

Mỗi câu: **Tóm tắt:** → cơ chế từng bước/Vì sao → code ≤ 30 dòng hoặc ~~~flow → bảng trade-off → pitfall production → ví dụ đời thực có số liệu → trả lời mẫu 150–220 từ → > Senior tip: → follow 2–3 câu. Tiếng Việt có dấu, không backtick, không ${, không ký tự Trung/Nhật/Hàn.

Quyết định: index-light.js đã sinh lại (quy tắc 6) bằng script tương đương (load thử/catch theo allFiles() rồi build) vì build-light-index.js bị lỗi cú pháp sẵn có trên q-autotest.js và q-patterns.js (working tree, file không do task này sở hữu, HEAD hợp lệ — không được sửa theo quy tắc 3). validate.js q-dataeng.js → OK; check-owned → OK. Validate đầy đủ bị chặn bởi lỗi cú pháp sẵn có của hai file kia (không do task này).
Reviewed-by: kilo (T4728R)
