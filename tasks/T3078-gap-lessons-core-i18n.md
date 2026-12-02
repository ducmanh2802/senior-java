# T3078 — 2 bài học (core) vào lessons-core.js

Status: DONE
Agent: kilo
Owns: `js/data/lessons-core.js`
After: T3043

Thêm **2 bài học mới** (track `core`, id/order nối tiếp bài cuối). **Đọc kỹ bài mẫu `lesson-collections-001`** (`node scripts/qtool.js show js/data/lessons-collections.js lesson-collections-001`) và các bài đã có trong file để không trùng.

Nguồn gap: docs/CONTENT-GAPS.md — track core chưa có bài nào về localization (một mảng của 1Z0-830).

Nội dung: (1) ResourceBundle fallback: tự cài chuỗi tìm khoá vi_VN → vi → locale mặc định → base từ Map giả (không đọc file), kèm MessageFormat thay tham số và chọn số ít/số nhiều. (2) Bug locale: toUpperCase với Locale tr, parse số '1.234,5' theo locale — bài tập viết hàm chuẩn hoá mã kỹ thuật bằng Locale.ROOT và parse số tiền theo locale chỉ định. **Test phải deterministic giữa JDK 17 và 21**: không so sánh chuỗi định dạng ngày/giờ/tiền tệ đầy đủ của CLDR (dữ liệu CLDR khác nhau giữa các JDK), chỉ kiểm giá trị số, ký hiệu lấy từ DecimalFormatSymbols hoặc pattern tự đặt.

Đã có, KHÔNG viết lại: lesson-core-001…014 (exception, generics, immutable, BigDecimal, String, equals/hashCode, record/sealed).

Mỗi bài theo AGENTS.md mục 12: goals, body ≥ 2500 ký tự (kết bằng "### Liên hệ phỏng vấn"), 1–2 bài tập **Java thuần** tự chấm (chỉ JDK chuẩn, Java 17, không class public ngoài Main), tests ≥ 3 case deterministic, reference pass 100%, starter biên dịch được và không pass hết; 2–4 câu check; related là id câu hỏi có thật.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và 12) và docs/CONTENT-GAPS.md (vì sao task này tồn tại).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21 (và 25 nếu task nói rõ), Spring Boot 3.x, Hibernate 6, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric, số JEP. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- **Đọc file để không trùng ý**: liệt kê id/câu hỏi đã có cùng chủ đề trước khi viết (các id gợi ý bên dưới là điểm bắt đầu, không phải danh sách đủ). Nếu một ý đã có thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/lessons-core.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` `node scripts/test-lessons.js` (reference pass hết, starter biên dịch được và không pass hết). KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes
- Đã thêm 2 bài học (track core, nối tiếp lesson-core-014):
  - `lesson-core-015` (order 15) — ResourceBundle fallback + MessageFormat: tự cài chuỗi lùi khoá vi_VN → vi → locale mặc định → base từ Map giả (không đọc file), MessageFormat thay tham số và choice số ít/nhiều. 1 bài tập (MiniBundle, 8 test deterministic), 4 câu check. related: core-019, core-062.
  - `lesson-core-016` (order 16) — Bug locale: toUpperCase(Locale.ROOT) tránh bẫy Thổ Nhĩ Kỳ (i→İ) và parse số tiền theo locale bằng NumberFormat + ParsePosition (kiểm đọc hết chuỗi). 1 bài tập (LocaleUtils, 7 test deterministic, chỉ so giá trị số, không so chuỗi định dạng CLDR), 4 câu check. related: core-019, core-062.
- Nghiệm thu: `node --check js/data/lessons-core.js` OK; `node scripts/test-lessons.js lesson-core-015` → reference 8/8, starter fail; `lesson-core-016` → reference 7/7, starter fail. `node scripts/validate.js lessons-core.js` → không có lỗi cho lessons-core.js.
- LƯU Ý (không thuộc task này): `node scripts/validate.js` (toàn bộ) hiện KHÔNG OK vì file của agent khác `js/data/q-concurrency-jvm.js` đang bị lỗi cú pháp tạm thời trong working tree (HEAD sạch) — làm thiếu toàn bộ câu `concurrency-*`, kéo theo lỗi ở bugs.js và lessons-collections/modern. `scripts/build-light-index.js` cũng crash vì file này; đã sinh lại `js/data/index-light.js` bằng script tạm bỏ qua file hỏng (đúng cách validate nạp) để index không stale. Khi agent kia sửa xong, integrator chạy lại `node scripts/build-light-index.js` + `node scripts/validate.js` là OK. Không sửa file của agent khác (luật 3 AGENTS.md).
Reviewed-by: kilo (T3078R)
