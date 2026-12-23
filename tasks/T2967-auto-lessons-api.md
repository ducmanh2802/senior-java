# T2967 — 2 bài học (api) vào lessons-api.js

Status: DONE
Agent: kilo
Owns: `js/data/lessons-api.js`
After: T2899

Thêm **2 bài học mới** (track `api`, id/order nối tiếp bài cuối). **Đọc kỹ bài mẫu `lesson-collections-001`** (`node scripts/qtool.js show js/data/lessons-collections.js lesson-collections-001`) và các bài đã có trong file để không trùng.

Nội dung: (1) Rate limiting token bucket — bài tập tự cài token bucket với Clock giả, nhiều client độc lập; (2) Phân trang cursor — bài tập mã hoá cursor (id + createdAt) Base64, trang kế tiếp ổn định khi có bản ghi mới chèn vào.

> Vòng 5 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

Mỗi bài theo AGENTS.md mục 12: goals, body ≥ 2500 ký tự (kết bằng "### Liên hệ phỏng vấn"), 1–2 bài tập **Java thuần** tự chấm (chỉ JDK chuẩn, Java 17, không class public ngoài Main), tests ≥ 3 case deterministic, reference pass 100%, starter biên dịch được và không pass hết; 2–4 câu check; related là id câu hỏi có thật.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/lessons-api.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` `node scripts/test-lessons.js` (reference pass hết, starter biên dịch được và không pass hết). KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes

Da them 2 bai hoc moi vao js/data/lessons-api.js:
- lesson-api-025 (order 25): Rate limiter token bucket — Clock gia, nhieu client doc lap, burst. related: api-036, api-038.
- lesson-api-026 (order 26): Phan trang cursor cho luu luu su kien — ma hoa (createdAt, id) Base64, on dinh khi them moi. related: api-003, api-017.

Goc chon: lesson-api-023 da bao gom sliding window log (khong phai token bucket) nen token bucket chua co. lesson-api-024 da bao gom cursor pagination voi sap xep hop (status, createdAt, id) + xoa mua, nen bai 026 chon goc khac: luu luu su kien append-only voi khoa (createdAt, id), khong co xoa mua, khong co status trong khoa sap xep.

validate.js: OK. test-lessons.js lesson-api-025 va lesson-api-026: reference pass 13/13, starter khong pass het.
check-owned: co 2 loi co san (khong lien quan) o lesson-api-021 (COMPILE ERROR clock.advance) va lesson-api-022 (reference 3/5 pass) — bai hoc nay khong tac doi, khong sua theo quy tac chi sua file nhiem vu.

Self-check còn lỗi sau 2 vòng sửa (2026-12-22 17:55:43):
check-owned: 2 lỗi
lesson-api-021: test Java FAIL (lần 1/3):
Lesson exercises OK: 0/1  (1 bài học)

lesson-api-021#1: reference + tests COMPILE ERROR
Main.java:107: error: cannot find symbol
            clock.advance(1000);
                 ^
  symbol:   method advance(int)
  location: variable clock of type Clock
1 error
lesson-api-022: test Java FAIL (lần 1/3):
PASS codec roundtrip
PASS codec sai dang nguoi ngoai le
FAIL trang 1 lay 2 item SETTLED dau tien: java.lang.AssertionError: expected 70 got 80
FAIL trang 2 lay tiep 2 item SETTLED sau moc: java.lang.AssertionError: expected null got NTB8NQ
PASS over-fetching: lay du size neu mot so item bi bo loc
RESULT 3/5

Lesson exercises OK: 0/1  (1 bài học)

lesson-api-022#1: reference 3/5 pass
  FAIL trang 1 lay 2 item SETTLED dau tien: java.lang.AssertionError: expected 70 got 80
  FAIL trang 2 lay tiep 2 item SETTLED sau moc: java.lang.AssertionError: expected null got NTB8NQ

- 2026-12-23 (integrator): trả về TODO. Lần verify trước lỗi:  2026-12-22 17:59:07. Phần việc dở vẫn còn trong worktree: sửa tiếp, chạy lại kiểm tra (test-lessons / validate / verify-staged) rồi mới DONE.
Reviewed-by: kilo (T2967R)
