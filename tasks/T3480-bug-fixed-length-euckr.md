# T3480 — Bài sửa bug: parse bản tin fixed-length chữ Hàn theo byte (bugs.js)

Status: DONE
Agent: kilo
Owns: `js/data/bugs.js`

## Việc cần làm
Thêm **1 bài** `bug-NNN` (NNN = id lớn nhất lúc làm + 1), theo AGENTS.md mục 17 (mẫu `bug-001`). `domain: 'Sản xuất / Tích hợp hệ thống cũ'`, `level: 'mid'`, `severity: 'P2'`.
Bug: hệ thống bảo trì nhận bản tin fixed-length (độ dài trường tính bằng **byte**, mã hoá EUC-KR) từ HQ Hàn Quốc; code cũ decode cả bản ghi thành String rồi `substring` theo vị trí → sai khi có chữ Hàn (2 byte/ký tự); hàm ghi đệm (pad) theo số ký tự nên bản tin gửi đi dài quá; cắt chuỗi quá dài có thể cắt đôi một ký tự 2 byte.
- starter: class `FixedLengthCodec` (parse + format) đang lỗi, biên dịch được; Charset được **truyền vào** (không dùng Charset mặc định của máy, để test xác định trên mọi JDK).
- tests (≥ 4 case, xác định): bản ghi toàn ASCII (pass cả starter), tên tiếng Hàn làm lệch trường, format đủ đúng số byte, cắt chuỗi dài không làm vỡ ký tự. Dùng `Charset.forName("EUC-KR")`.
- reference: cắt theo `byte[]` rồi decode từng trường, pad/truncate theo byte, không cắt giữa ký tự.
- `fix` ≥ 800 ký tự: so sánh EUC-KR/MS949/UTF-8, liên hệ JEP 400, cách viết test encoding, liên hệ phỏng vấn.
Chạy `node scripts/test-bugs.js bug-NNN`: reference pass hết, starter không pass hết.

## Luật
- Đọc AGENTS.md trước (mục 4–6; lab mục 10; bug mục 17; algo mục 4 + 9).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ.** Thuật ngữ kỹ thuật giữ tiếng Anh. Không chèn chữ Hán/Nga/Ả Rập/Thái (validate báo lỗi "ký tự lạ").
- **Chỉ THÊM** vào file sở hữu (Edit chèn trước dòng `);` hoặc `];` cuối file; KHÔNG Write lại cả file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau.
- Không backtick, không `${` trong template literal; inline code dùng {{code}}, không lồng `{ }` trong {{…}} (code có ngoặc nhọn thì dùng ~~~java). Chạy `node --check <file>` sau mỗi lần ghi.
- Bối cảnh dùng **công ty hư cấu** (ví dụ "tập đoàn điện tử có HQ ở Hàn Quốc, nhà máy ở Bắc Ninh"); KHÔNG bịa quy trình/hệ thống nội bộ thật của Samsung hay công ty có thật.
- **Kiến thức phải ĐÚNG**; không bịa API/flag/CVE. Không chắc thì viết ít lại nhưng đúng. Viết bằng lời của bạn.
- KHÔNG chạy trình duyệt/smoke (AGENTS.md luật 9).

## Nghiệm thu
- `node scripts/build-light-index.js` rồi `node scripts/validate.js` → không có lỗi nào thuộc file của bạn.
- Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi các id đã thêm.

## Notes

- Đã thêm `bug-057` vào `js/data/bugs.js` (id lớn nhất trước đó là bug-056; tổng 57 bài, không trùng id; diff so với HEAD chỉ thêm khối bug-057 ở cuối file, 357 dòng). Lần chạy trước bị gián đoạn đã để lại bản nháp bug-057 nhưng reference fail 1/5 test, số liệu không nhất quán và validate báo ký tự lạ trong story/rootCause — đã viết lại toàn bộ khối này cho nhất quán (bản ghi mẫu: 110 byte, tên Hàn 6 âm tiết = 12 byte, chuỗi giải mã 104 ký tự, parse sai cho ra name kèm đuôi qty, qty nhận giá trị price).
- Nội dung: `FixedLengthCodec` parse/format bản tin fixed-length EUC-KR; starter lỗi ở cả hai chiều (substring theo chỉ số ký tự, đệm theo ký tự bằng String.format, không cắt trường quá dài); reference cắt `byte[]` theo offset rồi decode từng trường, format encode từng trường và cắt tại ranh giới ký tự bằng `CharsetDecoder` đặt REPORT, đệm 0x20 đúng byteLength; `Charset` truyền qua constructor. `fix` gồm so sánh EUC-KR/MS949/UTF-8, JEP 400, cách viết test encoding bằng oracle độc lập (không dùng format() để sinh đầu vào cho parse()) và liên hệ phỏng vấn. `related: ['scenario-213', 'scenario-214']`.
- Kiểm chứng: `node --check js/data/bugs.js` OK; `node scripts/test-bugs.js bug-057` → reference 5/5 PASS, starter 1/5 (chỉ pass ca toàn ASCII, đúng thiết kế). 5 test dùng oracle dựng byte trực tiếp từ đặc tả layout, không qua codec đang kiểm tra.
- `node scripts/build-light-index.js` và `node scripts/validate.js` chưa xanh toàn cục vì file của task khác đang lỗi trong worktree dùng chung: `q-java.js:18022` SyntaxError làm build-light-index dừng; `q-scenario.js` lỗi load trong sandbox của validate (kèm ký tự lạ ở dòng 14338). Hệ quả lan truyền: validate báo thiếu `scenario-213`/`scenario-214` trong related của bug-057 dù cả hai id đều có thật ở HEAD (`q-scenario.js:13587`, `:13676`) và trong file hiện tại. Không báo lỗi nào khác thuộc bug-057 (đã đưa ký tự Hangul ra khỏi story/rootCause/fix/hints vì validator cấm ký tự lạ trong văn xuôi; glyph chỉ còn trong artifact log và literal Java của tests/starter). Người tích hợp chạy lại `node scripts/build-light-index.js` rồi `node scripts/validate.js` sau khi hai file trên được sửa xong.

Reviewed-by: verify-only (code/UI task)
