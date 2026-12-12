# T3477 — 6 câu "bảo trì hệ thống Java cũ" (phần 2: quy trình, sự cố, đề xuất nâng cấp) vào q-scenario.js

Status: DONE
Agent: kilo
Owns: `js/data/q-scenario.js`
After: T3476

## Vì sao
Tiếp T3476: phỏng vấn vị trí maintain dự án cũ (khách/HQ Hàn Quốc) hỏi nhiều về cách làm việc với hệ thống không tài liệu, không test, không APM, và cách đề xuất nâng cấp có ROI.

## Việc cần làm
Thêm **6 câu mới, topic `scenario`** (1 `mid`, 4 `senior`, 1 `lead`), id nối tiếp id scenario lớn nhất lúc làm. Đúng 6 góc:
1. 30 ngày đầu nhận maintain hệ thống 10 năm tuổi, không tài liệu: chạy được local, lần 1 request end-to-end, đọc schema + lịch batch, hỏi người cũ, tự vẽ system map; ghi lại gì.
2. Nhận change request (CR) trên code không có test: ước lượng, phân tích ảnh hưởng, viết test chốt hành vi quanh đúng chỗ sửa (golden master cho batch/báo cáo), feature toggle, phối hợp QA, phát hành trong maintenance window có kế hoạch rollback.
3. Sự cố production trên hệ thống cũ không có APM: chỉ có log nhiều GB trên server (grep/awk theo thread/session id, thêm MDC tối thiểu), jstack/jcmd qua SSH, JMX; thêm quan sát tối thiểu mà không đổi kiến trúc.
4. Batch đêm (Quartz/cron + shell, Oracle) chạy quá khung giờ sau khi dữ liệu tăng 3 lần: điều tra (execution plan, commit từng dòng, N+1), sửa (chunk, batch insert, chạy lại an toàn/idempotent khi chết giữa chừng).
5. Chuyển WAS (WebLogic/JEUS/WebSphere, JNDI datasource, EJB, JTA/XA, session replication) sang Tomcat/Spring Boot: cái gì vỡ, làm theo bước nào, khi nào KHÔNG nên chuyển.
6. (lead) **Những nâng cấp đáng giá nhất** cho dự án bảo trì và cách thuyết phục PM/khách Hàn Quốc vốn ngại thay đổi: xếp hạng theo rủi ro/lợi ích (JDK runtime còn hỗ trợ bảo mật, vá thư viện CVE, build tái lập được + CI, log/monitoring, test chốt hành vi, SVN→Git), đo kết quả bằng số (MTTR, số lỗi hồi quy, thời gian release), báo cáo bằng tiếng Anh ngắn gọn.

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

## Notes

Added scenario-219..scenario-224 (6 questions) to js/data/q-scenario.js.
Reviewed-by: kilo (T3477R)
Integrator: lỗi verify đã sửa trong d443fc15.
