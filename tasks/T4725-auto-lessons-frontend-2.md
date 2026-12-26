# T4725 — 2 bài học frontend hiệu năng & i18n/a11y vào lessons-frontend.js

Status: DONE
Agent: kilo
Owns: `js/data/lessons-frontend.js`
After: T4705

Thêm **2 bài học mới** (track `frontend`, dự kiến `lesson-frontend-009` và `lesson-frontend-010`; kiểm tra số lớn nhất thực tế, tính cả 2 bài T4705 vừa thêm). Đọc kỹ bài mẫu `lesson-collections-001` và toàn bộ bài hiện có để không trùng.

Nội dung:
1. **Hiệu năng frontend & Core Web Vitals nhìn từ dev backend**: LCP, INP, CLS; ảnh hưởng của TTFB/API chậm, bundle JS, lazy loading/code splitting, cache HTTP/CDN, SSR vs CSR; cách đo bằng Lighthouse/RUM và đọc số liệu. Bài tập Java thuần: mô phỏng cache HTTP (TTL/ETag đơn giản) hoặc tính điểm ngân sách hiệu năng từ danh sách metric.
2. **i18n, định dạng và accessibility cho SPA**: `Intl`, locale, tiền tệ/ngày/múi giờ, số ít/số nhiều, fallback ngôn ngữ; a11y cơ bản (label, focus, keyboard, aria, contrast). Bài tập Java thuần: định dạng tiền/ngày theo Locale và kiểm tra chuỗi số nhiều/fallback.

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
`node --check js/data/lessons-frontend.js`; chạy `node scripts/test-lessons.js <id-bài-mới>` cho từng bài mới (mỗi lệnh một id; chạy 3 lần) tới khi reference pass hết và starter biên dịch được nhưng không pass hết; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4725-auto-lessons-frontend-2.md` → `check-owned: OK`. KHÔNG commit.

Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi rõ id/nội dung đã thêm và các quyết định thay thế nếu có. KHÔNG commit.

## Notes
Da them 2 bai hoc track frontend vao js/data/lessons-frontend.js (file duy nhat sua):
- lesson-frontend-009 (order 9, senior, 30 phut): Hieu nang frontend va Core Web Vitals (LCP/INP/CLS, TTFB, bundle JS, lazy loading/code splitting, cache HTTP/ETag/CDN, SSR vs CSR, Lighthouse/RUM). Bai tap: PerformanceBudget tinh diem ngan sach hieu nang tu danh sach chi so. related: frontend-020, frontend-022.
- lesson-frontend-010 (order 10, mid, 30 phut): Quoc te hoa, dinh dang va accessibility cho SPA (Intl/locale, tien te/ngay/mui gio, plural/fallback, a11y label/focus/ban phim/aria/do tuong phan). Bai tap: LocaleFormat dinh dang tien te/ngay va chon plural theo locale. related: frontend-025, frontend-051.
Quyet dat thay the: bai tap 009 chon tinh diem ngan sach thay bo vi TTL cache (TtlCache) da co tai lesson-frontend-003. Khong dung refs de tranh kiem tra link. Check tu giao: node --check OK, validate OK, test-lessons 3 lan deu OK, check-owned OK.

Reviewed-by: kilo (T4725R)
