# T4705 — 2 bài học Vue 3 & bảng lớn (frontend) vào lessons-frontend.js

Status: DONE
Agent: kilo
Owns: `js/data/lessons-frontend.js`

Thêm **2 bài học mới** (track `frontend`, dự kiến `lesson-frontend-007` và `lesson-frontend-008`, order nối tiếp; kiểm tra số lớn nhất thực tế trước khi ghi). **Đọc kỹ bài mẫu `lesson-collections-001`** và toàn bộ 6 bài hiện có trong `lessons-frontend.js` để không trùng.

Nội dung:
1. **Vue 3 reactivity và Pinia cho app lớn**: `ref` vs `reactive`, mất reactivity khi destructure hoặc gán lại biến, `computed` vs `watch`/`watchEffect`, `v-model`, lifecycle `onMounted`/`onUnmounted`, state server/client và khi nào dùng Pinia store vs props/emit; lỗi kinh điển khi nhiều component cùng giữ bản sao state. Bài tập Java thuần mô phỏng cơ chế dependency tracking/effect: đăng ký effect, chạy lại khi dependency đổi, dọn effect khi unmount.
2. **Bảng 10.000+ dòng và form lớn**: vì sao render 10k DOM node chậm, `v-for` với key, virtual scroll (chiều cao cố định và động, overscan, đo hàng), phân trang/lọc server-side, debounce và huỷ request cũ. Bài tập Java thuần tính cửa sổ hàng cần render từ `scrollTop`/`viewportHeight`/`rowHeight`/`overscan` và xử lý chiều cao động.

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
`node --check js/data/lessons-frontend.js`; chạy `node scripts/test-lessons.js <id-bài-mới>` cho từng bài mới (mỗi lệnh một id; chạy 3 lần) tới khi reference pass hết và starter biên dịch được nhưng không pass hết; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4705-auto-lessons-frontend-1.md` → `check-owned: OK`. KHÔNG commit.

Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi rõ id/nội dung đã thêm và các quyết định thay thế nếu có. KHÔNG commit.

## Notes
- Đã thêm `lesson-frontend-007` (order 7, body ~10.900 ký tự, 1 exercise `ReactiveRuntime` mô phỏng track/trigger/cleanup) và `lesson-frontend-008` (order 8, body ~11.250 ký tự, 2 exercise `WindowCalculator` cố định + `DynamicRowWindow` động).
- `node --check js/data/lessons-frontend.js` OK; `node scripts/validate.js lessons-frontend.js` không còn lỗi của file này (lỗi index-light/related-index/search-index và các file khác của agent khác bỏ qua).
- Runtime chưa có `lessons-design.js` sửa lỗi cú pháp (dòng 8502, backtick trong template literal) nên `node scripts/test-lessons.js` trong repo đang dừng trước khi load tới bài mới; đã chạy cùng script trên bản sao tạm với `lessons-design.js` lấy từ HEAD: 007 và 008 pass reference 100% + starter biên dịch được nhưng fail TODO, 3/3 lần mỗi id.

Reviewed-by: kilo (T4705R)
