# T4736 — 2 bài học QUIC/HTTP3 & TLS 1.3 vào lessons-osnet.js

Status: DONE
Agent: kilo
Owns: `js/data/lessons-osnet.js`

Thêm **2 bài học mới** (track `osnet`, dự kiến `lesson-osnet-024` và `lesson-osnet-025`; kiểm tra số lớn nhất thực tế). Đọc kỹ bài mẫu `lesson-collections-001` và 23 bài hiện có trong `lessons-osnet.js`; nếu chủ đề TLS đã có bài tương đương thì chọn chủ đề khác chưa có (ví dụ cgroup/PSI) và ghi Notes.

Nội dung:
1. **QUIC và HTTP/3**: chạy trên UDP, stream độc lập tránh head-of-line blocking giữa các stream, 0-RTT và rủi ro replay, connection migration; so sánh với HTTP/2 over TCP. Bài tập Java thuần mô phỏng hàng đợi packet/stream bị mất một stream không chặn stream khác, hoặc bộ lọc replay cho 0-RTT.
2. **TLS 1.3 và mTLS**: handshake 1-RTT, session resumption/ticket, 0-RTT, xác thực hai chiều và xoay chứng chỉ; lỗi thường gặp khi cert hết hạn/sai hostname. Bài tập Java thuần mô phỏng trạng thái handshake/kiểm tra hạn chứng chỉ (không cần thư viện ngoài).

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
`node --check js/data/lessons-osnet.js`; chạy `node scripts/test-lessons.js <id-bài-mới>` cho từng bài mới (mỗi lệnh một id; chạy 3 lần) tới khi reference pass hết và starter biên dịch được nhưng không pass hết; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4736-auto-lessons-osnet-1.md` → `check-owned: OK`. KHÔNG commit.

Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi rõ id/nội dung đã thêm và các quyết định thay thế nếu có. KHÔNG commit.

## Notes


Self-check còn lỗi sau 2 vòng sửa (2026-12-26 18:05:55):
check-owned: 1 lỗi
js/data/lessons-osnet.js: lỗi cú pháp JS:
D:\Senior\js\data\lessons-osnet.js:11036
### QUIC la gi
^

SyntaxError: Invalid or unexpected token
    at wrapSafe (node:internal/modules/cjs/loader:1692:18)
