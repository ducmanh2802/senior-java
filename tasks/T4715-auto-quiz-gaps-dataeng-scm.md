# T4715 — 10 câu trắc nghiệm dataeng & scm vào quiz-gaps.js

Status: DONE
Agent: kilo
Owns: `js/data/quiz-gaps.js`

Thêm **10 câu trắc nghiệm** vào `js/data/quiz-gaps.js`: **5 câu topic `dataeng`** (id `qz-dataeng-NNN` nối tiếp max hiện có) và **5 câu topic `scm`** (id `qz-scm-NNN` nối tiếp max hiện có). Đọc các câu hiện có để không trùng.

Góc dataeng: Parquet stats/predicate pushdown, partition & small files, Iceberg/Delta snapshot, Airflow backfill/sensor, data quality/SLA. Góc scm: safety stock/ROP, inventory turnover/days of inventory, order lifecycle, lot/FEFO, phân bổ nhiều kho. Câu dạng tình huống/tính toán ngắn, có số liệu.

Theo AGENTS.md mục 4 (Câu trắc nghiệm): dạng tình huống/đoạn code thật, không hỏi định nghĩa suông; khoảng 1/4 là `multi: true` (Chọn 2: 4–6 options không trùng, answer là mảng 2–3 index tăng dần, câu hỏi ghi rõ "(Chọn N)"); câu một đáp án có đúng 4 options không trùng, answer 0..3; đáp án đúng rải đều vị trí; `level` tuỳ chọn đặt ngay sau `topic` (mid/senior/lead); `explain` giải thích vì sao đáp án đúng **và vì sao từng phương án sai** là sai.

## Luật
- Đọc AGENTS.md trước (mục 4–6, 9, 10, 12, 16 tuỳ loại nội dung). **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ**; không lẫn chữ Trung/Nhật/Hàn.
- Trong nội dung đưa vào js/data: **không** dùng dấu huyền (backtick), **không** dùng chuỗi nội suy đô-la-mở-ngoặc của template literal; chỉ dùng markup AGENTS.md mục 5 (**đậm**, {{code}}, ###, bảng, ~~~java/sql/yaml/json/seq/flow).
- **Chỉ THÊM** nội dung mới vào đúng file Owns; không sửa mục đã có, không sửa file khác, không commit, không chạy git, không mở trình duyệt, không npm install.
- Trước khi viết: đọc nhanh nội dung hiện có của file/chủ đề để **không trùng ý** (qtool list/show, grep id + tiêu đề). Nếu ý được giao đã có, chọn góc gần nhất chưa có và ghi Notes.
- Kiến thức phải ĐÚNG: Java 17/21, Spring Boot 3.x và 4.x (ghi rõ phiên bản khi khác nhau), Hibernate 6/7, PostgreSQL 15+, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa API/flag/giá trị mặc định/số liệu; không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm chuẩn bị phỏng vấn Senior/Lead: giải thích từ gốc, từng bước, VÌ SAO, ví dụ cụ thể có số liệu khớp nhau.

## Nghiệm thu
`node --check js/data/quiz-gaps.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4715-auto-quiz-gaps-dataeng-scm.md` → `check-owned: OK`. KHÔNG commit.

Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi rõ id/nội dung đã thêm và các quyết định thay thế nếu có. KHÔNG commit.

## Notes
- Đã thêm 5 câu dataeng (`qz-dataeng-016`..`020`) và 5 câu scm (`qz-scm-006`..`010`) vào `js/data/quiz-gaps.js`; multi: `qz-dataeng-017`, `qz-scm-008`, `qz-scm-010`. `node --check` OK; `node scripts/validate.js` chỉ còn lỗi `index-light.js` đã cũ (không chạy build-light-index theo ràng buộc subagent).

