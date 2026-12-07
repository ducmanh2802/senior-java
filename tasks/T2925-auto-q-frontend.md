# T2925 — 3 câu hỏi Senior Java (frontend) vào q-frontend.js

Status: DONE
Agent: kilo
Owns: `js/data/q-frontend.js`
After: T2814

Thêm **3 câu hỏi phỏng vấn mới** (topic: frontend) vào `js/data/q-frontend.js`. Id nối tiếp id lớn nhất của topic (`node scripts/qtool.js list js/data/q-frontend.js`); đọc danh sách để **không trùng ý**.

Chủ đề: quản lý state Vue (Pinia) vs props/emit khi app lớn, tối ưu bảng 10.000 dòng (virtual scroll, phân trang server), xử lý form phức tạp với validate đồng bộ cả client và server (Bean Validation trả lỗi theo field).

> Vòng 5 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

Mỗi câu theo AGENTS.md mục 4 và 6: `**Tóm tắt:**` → cơ chế bên trong từng bước và VÌ SAO → code Java ngắn (≤ 30 dòng) có comment hoặc ~~~seq cho luồng nhiều bên → bảng trade-off / khi nào dùng → pitfall production → `### Ví dụ đời thực` có số liệu → `### Trả lời mẫu khi phỏng vấn` (150–220 từ) → `> Senior tip:`; `follow` 2–3 câu. Level: chủ yếu senior, 1 câu lead.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/q-frontend.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes
- Vòng 5: đã thêm 3 câu vào `js/data/q-frontend.js` (id nối tiếp, không trùng ý vòng trước):
  - `frontend-044` (lead): Pinia quy mô lớn (100+ component, micro-frontend) — TypeScript strict cho store, tránh circular dependency, test action bằng `setActivePinia`, SSR hydration state serializable.
  - `frontend-045` (senior): bảng 15.000×60, virtual scroll 2D (row + column), sticky header/row header, keyboard navigation, ARIA live region, WCAG 2.1 AA.
  - `frontend-046` (senior): form server-driven bằng JSON Schema (conditional if/then/else, dynamic enum, cross-field expression), validate client AJV + server Bean Validation, map lỗi ProblemDetail (JSON Pointer) về field, i18n.
- Lần chạy trước bị gián đoạn để lại lỗi cú pháp trong file: frontend-046 dùng backtick/`${` trong template literal, frontend-045 dùng `${...}` và backtick trong code block, frontend-042 inline code lồng `{ }`. Đã sửa: đổi inline code sang `{{...}}` (bỏ backtick), escape `\${`, tách inline code lồng ngoặc, rút `follow` của 046 về 3. Giữ nguyên toàn bộ nội dung tốt, không xoá mục nào (id 038–046 vẫn đủ).
- `node --check js/data/q-frontend.js` OK; `node scripts/build-light-index.js` OK; `node scripts/qtool.js list` chạy được.
- `node scripts/validate.js`: file của task (q-frontend.js) KHÔNG còn lỗi/cảnh báo. Validate toàn cục vẫn còn LỖI ở file KHÁC không thuộc task này (đang do agent khác sửa): `quiz-gaps.js` (qz-frontend-083/084 inline code lồng `{ }`) và `lessons-concurrency.js` (lesson-concurrency-035/036 body < 2500 ký tự). Không tự sửa vì ngoài quyền sở hữu (AGENTS.md mục 2.3).
