# T3478 — 10 câu trắc nghiệm "nâng cấp code Java cũ" vào quiz-java.js

Status: TODO
Agent: kilo
Owns: `js/data/quiz-java.js`

## Việc cần làm
Thêm **10 câu** (topic `core` hoặc `modern`, có `level`), id nối tiếp id lớn nhất của đúng prefix (`grep -o "qz-modern-[0-9]*" js/data/quiz-java.js | sort | tail -1`, tương tự `qz-core-`). 2–3 câu `multi: true` (Chọn 2). Đáp án đúng rải đều vị trí. `explain` nói vì sao đúng và vì sao TỪNG phương án sai. Các góc (mỗi góc ≤ 1 câu):
- JEP 400 (JDK 18): Charset mặc định UTF-8; `file.encoding=COMPAT`; `native.encoding`.
- API bị xoá khi lên 11/17: JAXB/JAX-WS (JEP 320, JDK 11), Nashorn (JEP 372, JDK 15); thay thế bằng dependency nào.
- Strong encapsulation (JEP 403, JDK 17): lỗi `InaccessibleObjectException`, `--add-opens`, dùng `jdeps --jdk-internals` để tìm.
- `javax.*` → `jakarta.*` khi lên Spring Boot 3 / Jakarta EE 9+.
- `SimpleDateFormat` static dùng chung nhiều thread; thay bằng `DateTimeFormatter`.
- `Integer` so sánh bằng `==` (cache -128..127) trong code cũ.
- `Vector`/`Hashtable`/`StringBuffer` vs lựa chọn hiện đại; khi nào thay là vô ích.
- `finalize()` deprecated for removal (JEP 421) và Security Manager (JEP 411): thay bằng gì.
- `new String(bytes)` / `getBytes()` không Charset khi xử lý chữ Hàn EUC-KR/MS949.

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

