# T3480 — Bài sửa bug: parse bản tin fixed-length chữ Hàn theo byte (bugs.js)

Status: TODO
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

