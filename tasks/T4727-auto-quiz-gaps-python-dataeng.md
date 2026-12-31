# T4727 — 10 câu trắc nghiệm python & dataeng vào quiz-gaps.js

Status: DONE
Agent: kilo
Owns: `js/data/quiz-gaps.js`
After: T4715

Thêm **10 câu trắc nghiệm** vào `js/data/quiz-gaps.js`: **5 câu topic `python`** (id `qz-python-NNN` nối tiếp max hiện có) và **5 câu topic `dataeng`** (id `qz-dataeng-NNN` nối tiếp max hiện có, tính cả 5 câu T4715 vừa thêm). Đọc các câu hiện có và các câu vừa thêm để không trùng.

Góc python: GIL/asyncio, memory/GC/mutable default, packaging/venv, typing/pytest, Polars lazy/eager hoặc numpy/pandas dtype. Góc dataeng: Spark AQE/skew, Kafka Connect/CDC & schema evolution, Airflow backfill/SLA, lakehouse compaction/snapshot, data contract/data quality. Ưu tiên tình huống tính toán/đoạn code ngắn.

Theo AGENTS.md mục 4 (Câu trắc nghiệm): dạng tình huống/đoạn code thật, không hỏi định nghĩa suông; khoảng 1/4 là `multi: true` (Chọn 2: 4–6 options không trùng, answer là mảng 2–3 index tăng dần, câu hỏi ghi rõ "(Chọn N)"); câu một đáp án có đúng 4 options không trùng, answer 0..3; đáp án đúng rải đều vị trí; `level` tuỳ chọn đặt ngay sau `topic` (mid/senior/lead); `explain` giải thích vì sao đáp án đúng **và vì sao từng phương án sai** là sai.

## Luật
- Đọc AGENTS.md trước (mục 4–6, 9, 10, 12, 16 tuỳ loại nội dung). **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ**; không lẫn chữ Trung/Nhật/Hàn.
- Trong nội dung đưa vào js/data: **không** dùng dấu huyền (backtick), **không** dùng chuỗi nội suy đô-la-mở-ngoặc của template literal; chỉ dùng markup AGENTS.md mục 5 (**đậm**, {{code}}, ###, bảng, ~~~java/sql/yaml/json/seq/flow).
- **Chỉ THÊM** nội dung mới vào đúng file Owns; không sửa mục đã có, không sửa file khác, không commit, không chạy git, không mở trình duyệt, không npm install.
- Trước khi viết: đọc nhanh nội dung hiện có của file/chủ đề để **không trùng ý** (qtool list/show, grep id + tiêu đề). Nếu ý được giao đã có, chọn góc gần nhất chưa có và ghi Notes.
- Kiến thức phải ĐÚNG: Java 17/21, Spring Boot 3.x và 4.x (ghi rõ phiên bản khi khác nhau), Hibernate 6/7, PostgreSQL 15+, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa API/flag/giá trị mặc định/số liệu; không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm chuẩn bị phỏng vấn Senior/Lead: giải thích từ gốc, từng bước, VÌ SAO, ví dụ cụ thể có số liệu khớp nhau.

## Nghiệm thu
`node --check js/data/quiz-gaps.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4727-auto-quiz-gaps-python-dataeng.md` → `check-owned: OK`. KHÔNG commit.

Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi rõ id/nội dung đã thêm và các quyết định thay thế nếu có. KHÔNG commit.

## Notes
Added qz-python-029..033 (5) and qz-dataeng-016..020 (5). validate OK, check-owned OK.
Reviewed-by: opencode (T4727R)
