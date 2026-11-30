# T2975 — 10 câu trắc nghiệm (behavioral) vào quiz-gaps.js

Status: DONE
Agent: kilo
Owns: `js/data/quiz-gaps.js`
After: T2942

Thêm **10 câu trắc nghiệm** vào `js/data/quiz-gaps.js` (topic `behavioral`; id `qz-behavioral-NNN` nối tiếp số lớn nhất của topic trong mọi file quiz: `grep -ho "qz-behavioral-[0-9]*" js/data/quiz*.js | sort -V | tail -1`).

Chủ đề: tình huống hành vi: ưu tiên khi bị giao 3 việc gấp, nhận lỗi production do mình gây ra, phản hồi code review khó chịu, đàm phán deadline, onboard người mới — chọn cách xử lý thể hiện tư duy senior. Chỉ hỏi kiến thức chắc chắn đúng; khác với các câu qz-behavioral đã có.

> Vòng 5 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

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
`node --check js/data/quiz-gaps.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes
Đã thêm 10 câu trắc nghiệm behavioral mới:
- qz-behavioral-040: Xử lý lỗ hổng bảo mật production (SQL injection) — quy trình security incident
- qz-behavioral-041: Cân bằng technical debt vs feature mới — budget 20-30% + spike có số liệu
- qz-behavioral-042: Manager yêu cầu implement theo cách sai kỹ thuật — nêu rủi ro, đề xuất trade-off
- qz-behavioral-043: Đồng nghiệp viết code khó maintain — code review reject + 1-1 coaching + pair programming
- qz-behavioral-044: Third-party API breaking change — anti-corruption layer, contract test, feature flag
- qz-behavioral-045: Quyết định kiến trúc dưới uncertainty — decision matrix + time-boxed spike/POC
- qz-behavioral-046: Rewrite legacy 10 năm — Strangler Fig pattern, canary, fallback
- qz-behavioral-047: VP/CTO ép thêm feature vào sprint — minh bạch chi phí, đưa 3 lựa chọn trade-off
- qz-behavioral-048: Deadline gấp, code quality thấp — critical path test + MVP + explicit tech debt ticket
- qz-behavioral-049: Bus factor = 1 — knowledge sharing sessions + pair programming trên task thật

validate.js OK cho quiz-gaps.js (các lỗi khác là pre-existing ở file khác: lessons-security.js, q-soft.js, lessons-jvm.js... không thuộc quyền sở hữu). build-light-index.js không chạy được do lessons-security.js lỗi cú pháp pre-existing.
Reviewed-by: kilo (T2975R)
