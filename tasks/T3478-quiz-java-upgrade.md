# T3478 — 10 câu trắc nghiệm "nâng cấp code Java cũ" vào quiz-java.js

Status: DONE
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
- Đã thêm 10 câu vào `js/data/quiz-java.js` (chỉ thêm, không sửa câu cũ; id nối tiếp qz-modern-084/qz-core-114):
  - `qz-modern-081` (senior): JEP 400 — charset mặc định UTF-8 từ JDK 18, `file.encoding=COMPAT`, `native.encoding`; bối cảnh tập đoàn điện tử hư cấu HQ Hàn Quốc/nhà máy Bắc Ninh, file EUC-KR thành rác.
  - `qz-modern-082` (senior, multi Chọn 2): JAXB/JAX-WS xoá JDK 11 (JEP 320) → dependency Jakarta; Nashorn xoá JDK 15 (JEP 372) → GraalJS/viết lại Java.
  - `qz-modern-083` (lead): strong encapsulation JEP 403 — `InaccessibleObjectException`, thứ tự xử lý nâng thư viện → `--add-opens` tạm → `jdeps --jdk-internals`.
  - `qz-modern-084` (mid): `javax.*` → `jakarta.*` khi lên Spring Boot 3 (Jakarta EE 9+, JDK 17).
  - `qz-modern-085` (senior, multi Chọn 2): `finalize()` (JEP 421) → try-with-resources/Cleaner; Security Manager (JEP 411/486) → cách ly tiến trình/container.
  - `qz-core-115` (mid): `SimpleDateFormat` static không thread-safe → `DateTimeFormatter` bất biến.
  - `qz-core-116` (mid): `Integer` so sánh bằng `==` ngoài cache -128..127 (ví dụ mã HTTP 200) → `equals`/`Objects.equals`.
  - `qz-core-117` (senior): `Vector`/`Hashtable`/`StringBuffer` synchronized từng method — thay bằng `ArrayList`/`HashMap`/`StringBuilder` khi object confined; caveat null của Hashtable và object chia sẻ nhiều luồng.
  - `qz-core-118` (senior): `new String(bytes)`/`getBytes()` không Charset với dữ liệu MS949/EUC-KR — truyền Charset tường minh hai chiều ở ranh giới legacy.
  - `qz-core-119` (mid, câu thứ 10): API nội bộ `sun.misc.BASE64Encoder` bị loại → `java.util.Base64` (`getMimeEncoder()` cho email).
- 2 câu multi (082, 085); đáp án đơn rải đều vị trí 0/1/2/3. `explain` nêu vì sao đúng và vì sao từng phương án sai, có ví dụ đời thực và Senior tip.
- Kiểm chứng: `node --check js/data/quiz-java.js` OK; kiểm tra schema độc lập cho cả 10 câu (id duy nhất, options không trùng, answer hợp lệ, explain ≥ 2100 ký tự) OK. `node scripts/build-light-index.js` + `node scripts/validate.js` → `OK — không có lỗi.` trong cây tạm (HEAD + quiz-java.js của task, theo đúng cơ chế `scripts/verify-staged.sh HEAD`) vì worktree dùng chung hiện có lỗi cú pháp sẵn ở `js/data/q-java.js:18022` (file của task khác, sửa từ 18:37, không thuộc quyền sở hữu của T3478) khiến validate trực tiếp trên worktree dừng sớm; không có cảnh báo/lỗi nào thuộc `quiz-java.js`. Đã dọn thư mục tạm.
- File sở hữu duy nhất được sửa: `js/data/quiz-java.js` (+326 dòng). `js/data/index-light.js` đã chứa 10 id mới từ lần build trước. Không commit.

Reviewed-by: kilo (T3478R)
