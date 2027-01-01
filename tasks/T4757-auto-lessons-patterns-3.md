# T4757 — 2 bài học Design Pattern (Builder, Visitor) vào lessons-patterns.js

Status: DONE
Agent: kilo
Owns: `js/data/lessons-patterns.js`
After: T4726

Thêm **2 bài học mới** (track `patterns`, dự kiến `lesson-patterns-020` và `lesson-patterns-021`; kiểm tra số lớn nhất thực tế, tính cả 2 bài T4726 vừa thêm). **Tiêu đề BẮT BUỘC bắt đầu bằng tên pattern GoF** (ví dụ "Builder: …", "Visitor: …") theo AGENTS.md mục 18. Đọc kỹ bài mẫu `lesson-collections-001` và toàn bộ bài hiện có để không trùng.

Nội dung:
1. **Builder**: dựng object nhiều tham số tuỳ chọn mà vẫn bất biến và hợp lệ (telescoping constructor → Builder), kiểm tra ràng buộc trong build(), so sánh với static factory, record + compact constructor (Java 16+), Lombok @Builder (chỉ nguyên lý, không dùng thư viện trong bài tập); pitfall: builder dùng lại giữa các lần build, thiếu kiểm tra trường bắt buộc. Bài tập Java thuần: builder cho lệnh chuyển tiền có trường bắt buộc/tuỳ chọn, build() ném IllegalStateException khi thiếu/sai, object tạo ra bất biến (danh sách bên trong là bản sao).
2. **Visitor**: thêm thao tác mới trên một cây đối tượng cố định (AST biểu thức, cây khuyến mãi, cây file) mà không sửa từng class; double dispatch; so sánh với sealed interface + switch pattern matching của Java 21 (chỉ dạy trong body/explain; bài tập phải biên dịch được với Java 17, dùng Visitor cổ điển). Bài tập Java thuần: cây biểu thức giá (số, cộng, nhân, giảm giá %) với 2 visitor: tính giá trị và in chuỗi, thêm visitor mới không sửa các node.

Mỗi bài theo AGENTS.md mục 12: id `lesson-<track>-NNN` nối tiếp, `order` nối tiếp, level mid/senior, minutes 20–35, goals 2–5; body ≥ 2500 ký tự có các mục `###` giải thích từ gốc kèm ví dụ và kết bằng "### Liên hệ phỏng vấn"; 1–2 bài tập **Java 17 thuần** (chỉ JDK chuẩn, không Spring/thư viện ngoài; không class public ngoài Main; import chuẩn được harness tự thêm theo mục 12), starter biên dịch được với phần chưa làm ném UnsupportedOperationException("TODO"), tests ≥ 3 case xác định in PASS/FAIL và RESULT passed/total, reference pass 100%, explain lỗi hay gặp, hints ≥ 1; check 2–4 câu; related là id câu hỏi có thật trong ngân hàng (tìm bằng qtool list).

## Luật
- Đọc AGENTS.md trước (mục 4–6, 9, 10, 12, 16 tuỳ loại nội dung). **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ**; không lẫn chữ Trung/Nhật/Hàn.
- Trong nội dung đưa vào js/data: **không** dùng dấu huyền (backtick), **không** dùng chuỗi nội suy đô-la-mở-ngoặc của template literal; chỉ dùng markup AGENTS.md mục 5 (**đậm**, {{code}}, ###, bảng, ~~~java/sql/yaml/json/seq/flow).
- **Chỉ THÊM** nội dung mới vào đúng file Owns; không sửa mục đã có, không sửa file khác, không commit, không chạy git, không mở trình duyệt, không npm install.
- Trước khi viết: đọc nhanh nội dung hiện có của file/chủ đề để **không trùng ý** (qtool list/show, grep id + tiêu đề). Nếu ý được giao đã có, chọn góc gần nhất chưa có và ghi Notes.
- Kiến thức phải ĐÚNG: Java 17/21, Spring Boot 3.x và 4.x (ghi rõ phiên bản khi khác nhau), Hibernate 6/7, PostgreSQL 15+, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa API/flag/giá trị mặc định/số liệu; không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm chuẩn bị phỏng vấn Senior/Lead: giải thích từ gốc, từng bước, VÌ SAO, ví dụ cụ thể có số liệu khớp nhau.
- Bài học: đọc kỹ mục 12 (starter phải biên dịch được; tests xác định; reference pass 100%; test-lessons chạy thật với JDK 17).

## Nghiệm thu
`node --check js/data/lessons-patterns.js`; chạy `node scripts/test-lessons.js <id-bài-mới>` cho từng bài mới (mỗi lệnh một id; chạy 3 lần) tới khi reference pass hết và starter biên dịch được nhưng không pass hết; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4757-auto-lessons-patterns-3.md` → `check-owned: OK`. KHÔNG commit.

Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi rõ id/nội dung đã thêm và các quyết định thay thế nếu có. KHÔNG commit.

## Notes
- Claude 31/12/2026: tạo task này để lấp chỗ trống Builder (bài Builder do T4679 viết ở track design bị mất khi verify fail; track patterns chưa có Builder).
Reviewed-by: opencode (T4757R)
