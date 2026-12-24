# T4584 — Sửa 6 câu spring nói sai về histogram bucket mặc định của Micrometer và @DefaultValue

Status: TODO
Owns: `js/data/q-spring-data.js`
After: T4578

## Bối cảnh
Reviewer của T4578 đã chạy thử trên Micrometer 1.17.2 / Spring Boot 4.1.2 và thấy lỗi có sẵn trong các câu cũ. Các câu này nằm ngoài phạm vi T4578 nên chưa sửa:
- **spring-151** (dòng "Histogram bucket mặc định không đủ") và **spring-157** (mục "Histogram bucket tùy chỉnh") ghi bucket mặc định của Micrometer là [0.005 … 10] giây. Thực ra đó là bucket mặc định của Prometheus client_java (0.005, 0.01, 0.025, 0.05, 0.075, 0.1, 0.25, 0.5, 0.75, 1, 2.5, 5, 7.5, 10). Với Timer bật `publishPercentileHistogram`, Micrometer lấy bucket từ bộ giá trị dựng sẵn (`PercentileHistogramBuckets`), lọc trong khoảng `minimumExpectedValue` (mặc định 1 ms) tới `maximumExpectedValue` (mặc định 30 s): khoảng 68 bucket, cộng `+Inf`.
- **spring-118** và **spring-121** gọi bucket mặc định của Micrometer là "tuyến tính mịn". Sai: các bucket dày ở giá trị nhỏ và thưa dần, không cách đều.
- **spring-154** viết bucket mặc định "nhảy 1s, 2s, 4s" quanh 200 ms. Sai với bộ bucket ở trên.
- **spring-169** viết "Không có annotation @DefaultValue trên @ConfigurationProperties". Sai: `org.springframework.boot.context.properties.bind.DefaultValue` có thật, dùng cho constructor binding (kể cả record). Reviewer đã biên dịch và chạy thử.

## Việc cần làm
1. Đọc từng id: `node scripts/qtool.js show js/data/q-spring-data.js spring-118 spring-121 spring-151 spring-154 spring-157 spring-169`. KHÔNG đọc cả file.
2. Sửa **đúng** các câu và đoạn sai ở trên cho khớp sự thật. Nếu đoạn đó dùng con số để suy luận (số series, độ chính xác percentile…), sửa luôn con số và lời giải thích phụ thuộc vào nó.
3. Nếu không chắc chi tiết nào, kiểm trên tài liệu chính thức (docs.micrometer.io, docs.spring.io) hoặc chạy thử, chứ đừng đoán. Không kiểm được thì viết ở mức nguyên lý.
4. Không viết lại phần đúng, không đổi id, không xoá mục. Số object trước và sau phải bằng nhau.

## Luật
- Chỉ sửa `js/data/q-spring-data.js`, chỉ các id trên; ghi bằng `node scripts/qtool.js apply`.
- Không backtick, không `${` trong template literal; tiếng Việt có dấu.
- KHÔNG git commit/push/stash/checkout/restore/reset/clean.

## Nghiệm thu
`node --check js/data/q-spring-data.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4584-fix-q-spring-micrometer-buckets.md` → `check-owned: OK`. KHÔNG commit.
Xong: `Status: DONE`. Notes: bảng `id | câu sai | đã sửa thành`, mỗi id một dòng.

## Notes
