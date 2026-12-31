# T4726 — 2 bài học Design Pattern (Decorator, Template Method) vào lessons-patterns.js

Status: DONE
Agent: kilo
Owns: `js/data/lessons-patterns.js`
After: T4706

Thêm **2 bài học mới** (track `patterns`, dự kiến `lesson-patterns-018` và `lesson-patterns-019`; kiểm tra số lớn nhất thực tế, tính cả 2 bài T4706 vừa thêm). **Tiêu đề BẮT BUỘC bắt đầu bằng tên pattern GoF** (ví dụ "Decorator: …", "Template Method: …") theo AGENTS.md mục 18. Đọc kỹ bài mẫu `lesson-collections-001` và toàn bộ bài hiện có để không trùng.

Nội dung:
1. **Decorator**: thêm hành vi (phí, log, retry, nén) bằng cách bọc đối tượng cùng interface thay vì kế thừa bùng nổ; thứ tự wrapper quan trọng; phân biệt với Proxy. Bài tập Java thuần: pipeline tính giá/thanh toán xếp nhiều decorator và kiểm tra thứ tự áp dụng.
2. **Template Method**: lớp cha cố định khung thuật toán, lớp con override các bước hook; so sánh với Strategy/composition, khi nào tránh kế thừa sâu. Bài tập Java thuần: khung xử lý báo cáo (validate → xử lý → ghi log) với các bước biến đổi.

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
`node --check js/data/lessons-patterns.js`; chạy `node scripts/test-lessons.js <id-bài-mới>` cho từng bài mới (mỗi lệnh một id; chạy 3 lần) tới khi reference pass hết và starter biên dịch được nhưng không pass hết; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4726-auto-lessons-patterns-2.md` → `check-owned: OK`. KHÔNG commit.

Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi rõ id/nội dung đã thêm và các quyết định thay thế nếu có. KHÔNG commit.

## Notes
- Đã thêm `lesson-patterns-018` (Decorator, level mid, 25 phút) và `lesson-patterns-019` (Template Method, level senior, 30 phút) vào `js/data/lessons-patterns.js`, nối tiếp 016/017 của T4706.
- 018: body giải thích từ gốc (interface, composition, delegation), bùng nổ kế thừa 2^n, lời gọi vào/ra trong chuỗi wrapper, ví dụ thứ tự bọc cho ra 11.000 đ vs 7.500 đ, bảng phân biệt Decorator/Proxy/Adapter/Chain of Responsibility, JDK/Spring (java.io.FilterInputStream, Collections wrappers, HttpServletRequestWrapper, TransactionAwareCacheDecorator), bẫy production và ví dụ PayNhanh hụt 42.000.000 đ. Bài tập Java 17: `PaymentFee`, `BaseFee`, `FeeDecorator`, `PercentDiscount`, `FeeCap`, 8 test xác định (làm tròn nửa lên bằng số nguyên, thứ tự bọc, null, khoảng discountBps). Check 4 câu. Related: patterns-013, patterns-030, patterns-007, patterns-024.
- 019: body giải thích abstract class/template method/abstract step/hook/Hollywood principle/fragile base class, vì sao `run` nên final (kể cả lưu ý CGLIB không proxy method final nên không đặt `@Transactional` trên đó), bảng Template Method vs Strategy, kết hợp với JdbcTemplate callback, JDK/Spring (HttpServlet.service, AbstractApplicationContext.refresh, JdbcTemplate, InputStream.read), bẫy production và ví dụ TradeLua lộ dữ liệu 7.400 dòng. Bài tập Java 17: `ReportPipeline` với `run` final gọi `validate` (hook) → `process` (abstract) → `log` (hook), `CsvReportPipeline`, 7 test xác định (thứ tự bước, validate mặc định, override gọi super, reflection kiểm tra final). Check 4 câu. Related: patterns-014, patterns-031, patterns-008, patterns-007.
- Quyết định: giữ đúng tiêu đề bắt đầu bằng tên pattern GoF; không sửa header comment của file (giữ nguyên phần cũ để diff chỉ thêm); không dùng refs video để tránh ID chưa kiểm chứng, chỉ dùng 2 doc URL mỗi bài (refactoring.guru + JDK/Spring javadoc chính thức).
- Đã chạy `node --check js/data/lessons-patterns.js`, `node scripts/test-lessons.js lesson-patterns-018` và `lesson-patterns-019` (mỗi lệnh 3 lần, reference pass 100%, starter biên dịch được và không pass hết), `node scripts/build-light-index.js`, `node scripts/validate.js` → `OK — không có lỗi.`, `node scripts/check-owned.js tasks/T4726-auto-lessons-patterns-2.md` → `check-owned: OK`. Không commit; không chạy git.

- Reviewed-by: claude (adversarial review subagent + integrator check), 2026-12-31: approve sau khi sửa. 018: try-with-resources khai báo từng lớp (GZIPInputStream đọc header trong constructor, ném thì FileInputStream rò rỉ); thêm test đếm mỗi decorator gọi next đúng 1 lần (9/9); vẽ lại flow implements/extends; sửa ví dụ double 11_500 * 0.011. 019: ghi chú CGLIB đúng theo Spring Boot 2/3/4 (proxy-target-class=true), final method trên proxy; bước che PII thành private trong run() final; test validate ném thì process/log không chạy (7/7). Đáp án check rải lại 2,1,3,0 và 0,2,3,1. test-lessons 3 lần đều pass.
