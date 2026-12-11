# T3476 — 6 câu "bảo trì hệ thống Java cũ" (phần 1: stack cũ + mã hoá Hàn Quốc) vào q-scenario.js

Status: DONE
Agent: kilo
Owns: `js/data/q-scenario.js`

## Vì sao
Người dùng chuẩn bị làm dev ở môi trường **maintain dự án cũ cho tập đoàn Hàn Quốc (kiểu Samsung)**. Ngân hàng câu hỏi gần như chưa có: EUC-KR/MS949 = 0 câu, SVN = 0, JEUS/WebLogic = 1, Struts = 5 nhắc, iBatis = 1.

## Việc cần làm
Thêm **6 câu mới, topic `scenario`** (2 `mid`, 3 `senior`, 1 `lead`), id nối tiếp id scenario lớn nhất (`node scripts/qtool.js list js/data/q-scenario.js`), câu hỏi dạng tình huống thật. Đúng 6 góc:
1. Chữ Hàn bị lỗi font (mojibake) trong file interface/DB với HQ: cách khoanh vùng tầng nào sai (đọc file, JDBC + `NLS_CHARACTERSET` Oracle KO16MSWIN949/AL32UTF8, HTTP Content-Type, JSP pageEncoding), đọc hexdump; EUC-KR vs MS949 (x-windows-949) vs UTF-8 (chữ Hàn 2 byte vs 3 byte).
2. Nâng JDK 8/11/17 lên 21 làm hỏng đọc/ghi file tiếng Hàn: JEP 400 (JDK 18, UTF-8 mặc định), `new FileReader(f)`/`getBytes()` không truyền Charset, `-Dfile.encoding=COMPAT` tạm thời, property `native.encoding`; sửa dứt điểm bằng Charset tường minh.
3. Bảo trì màn hình JSP + Struts (1.x/2.x) + iBatis/MyBatis: từ URL lần ra Action → service → SQL id trong XML; sửa an toàn; Struts 1 đã EOL (2013), Struts 2 CVE-2017-5638 (S2-045): giảm rủi ro khi chưa thể migrate.
4. SQL mapper cũ: iBatis 2 `#param#` vs `$param$`, MyBatis `#{}` vs `${}` (SQL injection), phân trang ROWNUM Oracle, log SQL thật; đổi tên/kiểu một cột đang dùng ở hàng chục mapper + PL/SQL: phân tích ảnh hưởng (grep, `ALL_DEPENDENCIES`, `ALL_SOURCE`, trigger).
5. Vá CVE trên stack không nâng cấp framework được: Log4j 1.x (EOL 2015; reload4j hoặc bridge `log4j-1.2-api`), commons-collections 3.2.1 → 3.2.2, Spring4Shell CVE-2022-22965 (điều kiện JDK 9+ + WAR trên Tomcat); quét bằng OWASP Dependency-Check; ưu tiên theo khả năng khai thác. (lead)
6. Chuyển SVN sang Git giữ lịch sử (`git svn clone --stdlayout --authors-file`), map trunk/branches/tags, file nhị phân lớn; quy trình nhánh hotfix cho dự án bảo trì (hotfix từ tag production, backport về nhánh chính).

Mỗi câu theo AGENTS.md mục 6: **Tóm tắt:**, ### cơ chế/cách làm từng bước (ví dụ code/SQL/bash ngắn ≤ 30 dòng có comment), ### Ví dụ đời thực (sự cố có số liệu: triệu chứng → điều tra → xử lý → kết quả), ### Trả lời mẫu khi phỏng vấn (150–220 từ), kết bằng > Senior tip:. 3000–5000 ký tự. `follow` 2–3 câu, `tags` có `legacy` và `maintenance`. Trước khi viết: `grep -il "<từ khoá>" js/data/q-*.js` để KHÔNG trùng ý câu đã có (đã có nhiều câu Java 8→21, Spring Boot 2→3, strangler fig, characterization test chung chung: chỉ viết góc mới bên dưới).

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

- Đã thêm 6 câu vào `js/data/q-scenario.js`, nối tiếp scenario-212 (đã đếm id trước/sau bằng `node scripts/qtool.js list`):
  - `scenario-213` (mid): mojibake tên linh kiện HQ — khoanh vùng theo tầng bằng hexdump, EUC-KR vs MS949 (x-windows-949) vs UTF-8, `NLS_CHARACTERSET` KO16MSWIN949/AL32UTF8, JSP `pageEncoding`.
  - `scenario-214` (mid): nâng JDK 17 → 21 hỏng đọc/ghi file tiếng Hàn — JEP 400, `FileReader`/`getBytes()` không charset, vá tạm `-Dfile.encoding=COMPAT`, sửa dứt điểm bằng Charset tường minh.
  - `scenario-215` (senior): lần theo URL → Struts mapping → Action → service → statement id (JSP/Struts/iBatis/MyBatis), sửa an toàn; giảm rủi ro Struts 1 hết vòng đời và Struts 2 CVE-2017-5638 (S2-045) khi chưa migrate.
  - `scenario-216` (senior): iBatis 2 `#param#`/`$param$` và MyBatis `#{}`/`${}` (SQL injection, whitelist), phân trang ROWNUM hai lớp, đổi tên cột bằng expand-contract + `ALL_SOURCE`/`ALL_DEPENDENCIES`.
  - `scenario-217` (lead): vá CVE không nâng framework — Log4j 1.x → reload4j hoặc cầu nối log4j-1.2-api (phân biệt rõ Log4Shell chỉ ảnh hưởng 2.x), commons-collections 3.2.1 → 3.2.2, Spring4Shell CVE-2022-22965 theo điều kiện JDK 9+ và WAR/Tomcat + `setDisallowedFields`; quét OWASP Dependency-Check, ưu tiên theo khả năng khai thác, trình bày lãnh đạo bằng ba con số.
  - `scenario-218` (senior): chuyển SVN → Git giữ lịch sử (`git svn clone --stdlayout --authors-file`), map trunk/branches/tags thành branch/tag thật, file nhị phân lớn và Git LFS, quy trình hotfix từ tag production + backport (cherry-pick) về nhánh chính.
- Mọi câu: context công ty hư cấu (tập đoàn điện tử HQ Hàn Quốc/nhà máy Bắc Ninh), `follow` 3 câu, `tags` đều có `legacy` và `maintenance`, không backtick/`${` trần, không ký tự Hán/Hangul trong nội dung. Đã grep kiểm tra trùng ý (EUC-KR/MS949/SVN không có trong ngân hàng; góc JEP 400 viết riêng cho file tiếng Hàn sau nâng JDK).
- Kiểm chứng: `node --check js/data/q-scenario.js` OK; qtool list hiển thị scenario-213..218 (2 mid, 3 senior, 1 lead). `node scripts/build-light-index.js` ở worktree chung hiện bị chặn bởi lỗi cú pháp có sẵn trong `js/data/q-java.js:18022` (file của task khác đang sửa dở; bản tại HEAD hợp lệ — đã kiểm bằng `git show HEAD:`), nên đã build `index-light.js` trong thư mục tạm với `q-java.js` lấy từ HEAD rồi chép file sinh ra về repo (đã chứa đủ 6 id mới); chạy validate toàn bộ trong thư mục tạm đó: không có lỗi nào thuộc `q-scenario.js`/`index-light.js` (chỉ còn lỗi WIP ở `lessons-jvm.js` của agent khác). Khi chủ sở hữu sửa xong q-java.js, integrator chạy lại `node scripts/build-light-index.js` rồi `node scripts/validate.js` để index-light khớp toàn bộ worktree.

Reviewed-by: kilo (T3476R)
