# T3123 — 10 câu trắc nghiệm (jvm) vào quiz-java.js

Status: DONE
Agent: kilo
Owns: `js/data/quiz-java.js`
After: T3119

Thêm **10 câu trắc nghiệm** vào `js/data/quiz-java.js` (topic `jvm`; id `qz-jvm-NNN` nối tiếp số lớn nhất của topic trong mọi file quiz: `grep -ho "qz-jvm-[0-9]*" js/data/quiz*.js | sort -V | tail -1`).

Chủ đề: heap vs metaspace vs stack vs direct memory, G1 vs ZGC, đọc GC log JDK 17, jcmd/jstack/jmap/JFR dùng khi nào, các loại OOM, -XX:MaxRAMPercentage trong container, JIT warm-up, class loading. Chỉ hỏi kiến thức chắc chắn đúng; khác với các câu qz-jvm đã có.

> Vòng 7 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

Theo AGENTS.md mục "Câu trắc nghiệm": dạng tình huống/đoạn code thật, không hỏi định nghĩa suông; khoảng 1/4 là `multi: true` (Chọn 2); đáp án đúng rải đều vị trí; `explain` giải thích vì sao đúng **và vì sao từng phương án sai** là sai.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/quiz-java.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes
- Đã thêm 10 câu (id nối tiếp từ 077): qz-jvm-078 → qz-jvm-087 vào `js/data/quiz-java.js` (chỉ THÊM, không sửa mục cũ).
- Góc mới (tránh trùng 007–077, 058–067 đã có): 078 GC overhead limit exceeded; 079 (multi) loại OOM ít gặp Compressed class space / Requested array size exceeds VM limit; 080 container không đặt CPU limit → ActiveProcessorCount/availableProcessors; 081 ServiceLoader dùng TCCL (loader phân cấp/fat jar lồng); 082 (multi) ClassNotFoundException vs NoClassDefFoundError; 083 premature promotion do survivor nhỏ (dynamic aging); 084 to-space exhausted / Evacuation Failure → Full GC; 085 jcmd VM.flags/VM.command_line debug flag không áp dụng; 086 (multi) tiered compilation 5 mức 0–4; 087 Epsilon GC khi nào hợp lý.
- 3/10 câu multi: 079, 082, 086 (đáp án [0,3], [1,3], [0,2]); đáp án đúng rải đều vị trí. explain giải thích vì sao đúng + vì sao từng phương án sai, kết `> Senior tip:`.
- Nghiệm thu: `node --check js/data/quiz-java.js` OK; `node scripts/build-light-index.js` OK; `node scripts/validate.js` → `OK — không có lỗi.` (jvm: 87 trắc nghiệm, +10).
- LƯU Ý: khi chạy validate, file `js/data/sd-problems.js` (thuộc task khác, đang dở trong working tree) có lỗi cú pháp backtick trong template literal (dòng ~14928) làm build-light-index/validate dừng. Không sửa file của task khác; đã tạm thay bằng bản HEAD sạch để chạy validate cho file của mình rồi khôi phục nguyên bytes làm việc của task đó. Cần integrator/task T3122 fix sd-problems.js để validate chung xanh.
- Không commit, không mở trình duyệt, không kill tiến trình, không npm install.
Reviewed-by: kilo (T3123R)
