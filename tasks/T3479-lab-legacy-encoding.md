# T3479 — Debug lab: nâng JDK làm hỏng file interface tiếng Hàn (labs-incident.js)

Status: DONE
Agent: kilo
Owns: `js/data/labs-incident.js`
After: T3475

## Việc cần làm
Thêm **1 lab** `lab-incident-NNN` (NNN = id lớn nhất lúc làm + 1), `level: 'senior'`, theo AGENTS.md mục 10 (mẫu: các lab incident đã có).
Kịch bản (công ty hư cấu): job Java nhận file fixed-length từ HQ Hàn Quốc (MS949) mỗi đêm; sau khi nâng server từ JDK 11 lên JDK 21 tên khách hàng tiếng Hàn thành "�", 4% bản ghi bị lệch trường, đối soát lệch.
Artifacts (≥ 4, tự nhất quán: cùng tên file, cùng byte offset, cùng timestamp):
- `xxd` hexdump vài dòng file (chữ Hàn 2 byte MS949), log job (WARN/ERROR có thời gian), output `java -XshowSettings:properties -version` trước/sau (`file.encoding`, `native.encoding`, `sun.jnu.encoding`), đoạn code cũ dùng `new FileReader(file)` + `substring` theo vị trí ký tự, diff cấu hình deploy (JDK 11 → 21).
Answer: nguyên nhân gốc JEP 400 (JDK 18 đổi Charset mặc định sang UTF-8) + parse fixed-length theo ký tự thay vì byte; dẫn chứng trích dòng artifact; sửa ngắn hạn (`-Dfile.encoding=COMPAT`), dài hạn (Charset tường minh, cắt trường theo byte, test với dữ liệu tiếng Hàn); phòng ngừa (checklist nâng JDK, test hồi quy encoding). `rubric` ≥ 4 ý, `hints` ≥ 2 tăng dần, `tags` có `legacy`, `encoding`.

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
Thêm lab-incident-063 (hoàn thiện từ lần chạy trước bị gián đoạn: thêm artifact diff cấu hình JDK 11 → 21, questions, hints, answer, rubric, tags).

Reviewed-by: kilo (T3479R)
