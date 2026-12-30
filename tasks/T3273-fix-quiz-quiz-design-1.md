# T3273 — Sửa câu trắc nghiệm lộ đáp án / explain trong quiz-design.js (phần 1)

Status: DONE
Agent: kilo
Owns: `js/data/quiz-design.js`
After: T3154

Các câu trắc nghiệm dưới đây (commit HEAD) có lỗi làm quiz mất giá trị đo lường (docs/AUDIT.md mục 4, 5, 19, 22). Mỗi id ghi rõ lỗi; chỉ sửa đúng lỗi đó:
- **độ dài**: phương án đúng dài hơn hẳn các phương án sai nên đoán theo độ dài vẫn đúng. **Viết lại các phương án SAI** cho dài tương đương (chênh ≤ ~20%), cụ thể, hợp lý, cùng văn phong và đủ "bẫy" (hiểu nhầm hay gặp); có thể rút gọn phương án đúng nếu dài dòng, **nhưng không đổi phương án nào là đúng (`answer` giữ nguyên) và không đổi nghĩa của nó**. Options không trùng nhau. Cập nhật `explain` cho khớp phương án mới.
- **explain nhắc chữ cái**: options bị xáo khi chạy (`quiz.js`/`exam.js`) nên "A/B/C/D", "phương án B", "**C)**" chỉ sai chỗ. Viết lại, nhắc phương án **bằng nội dung** (ví dụ: "Phương án 'dùng synchronized' sai vì…").
- **explain ngắn**: viết lại ≥ 300 ký tự: vì sao đáp án đúng **và vì sao từng phương án sai** là sai.
- **viết không dấu**: viết lại q, options, explain tiếng Việt có dấu đầy đủ (giữ nguyên lệnh, YAML, tên tài nguyên).
- **{{…}} lồng nhau**: `{{` chứa `{`/`}` hiển thị sai; đưa đoạn đó vào khối `~~~json`/`~~~text` hoặc viết lại không có ngoặc nhọn trong inline code.

- qz-design-007: độ dài: đúng 162 ký tự, sai TB 77
- qz-design-009: độ dài: đúng 153 ký tự, sai TB 82
- qz-design-010: độ dài: đúng 131 ký tự, sai TB 61
- qz-design-012: độ dài: đúng 176 ký tự, sai TB 107
- qz-design-013: độ dài: đúng 169 ký tự, sai TB 69
- qz-design-014: độ dài: đúng 243 ký tự, sai TB 71
- qz-design-015: độ dài: đúng 130 ký tự, sai TB 79
- qz-design-017: độ dài: đúng 180 ký tự, sai TB 87
- qz-design-018: độ dài: đúng 186 ký tự, sai TB 59
- qz-design-019: độ dài: đúng 130 ký tự, sai TB 78
- qz-architecture-007: độ dài: đúng 170 ký tự, sai TB 64
- qz-architecture-008: độ dài: đúng 212 ký tự, sai TB 73
- qz-architecture-009: độ dài: đúng 126 ký tự, sai TB 10
- qz-architecture-011: độ dài: đúng 169 ký tự, sai TB 77
- qz-architecture-012: độ dài: đúng 177 ký tự, sai TB 73
- qz-architecture-013: độ dài: đúng 222 ký tự, sai TB 97
- qz-architecture-014: độ dài: đúng 246 ký tự, sai TB 51
- qz-architecture-016: độ dài: đúng 175 ký tự, sai TB 58
- qz-architecture-017: độ dài: đúng 147 ký tự, sai TB 53
- qz-architecture-018: độ dài: đúng 194 ký tự, sai TB 55
- qz-architecture-020: độ dài: đúng 208 ký tự, sai TB 67
- qz-microservices-008: độ dài: đúng 186 ký tự, sai TB 36
- qz-microservices-009: độ dài: đúng 228 ký tự, sai TB 69
- qz-microservices-010: độ dài: đúng 203 ký tự, sai TB 58
- qz-microservices-012: độ dài: đúng 158 ký tự, sai TB 72

Không thêm field mới; câu `multi: true` giữ quy tắc "(Chọn N)" (AGENTS.md mục 4). Giữ nguyên `level` nếu đã có.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **Giữ nguyên ngôn ngữ của từng câu**: câu tiếng Anh (đề luyện chứng chỉ Claude/CKAD…) thì viết tiếng Anh; câu tiếng Việt **BẮT BUỘC có dấu đầy đủ**.
- **Chỉ sửa các id được liệt kê (không đổi id, không xoá mục)**; không sửa mục khác, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nên sửa bằng `node scripts/qtool.js show <file> <id>` rồi `node scripts/qtool.js apply <patch.qt>` (chèn mục / thay chính xác, có khoá file và tự kiểm tra chỉ id được phép thay đổi). File patch đặt trong `.tmp/`.
- Danh sách lấy từ commit HEAD lúc tạo task; id nào kiểm tra thấy đã đạt chuẩn (báo nhầm hoặc đã có người sửa) thì bỏ qua và ghi vào Notes.

## Nghiệm thu
`node --check js/data/quiz-design.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã sửa (và id bỏ qua vì báo nhầm, nếu có).

## Notes
- DONE 2026-12-30 (tiếp nối lần chạy trước). File đã có nội dung từ commit c731c99b (T3273 trước) với toàn bộ 25 id đã được sửa; lần này kiểm tra lại 25/25 và sửa tiếp các lỗi còn sót: distractor tự "phủ định" chính nó, typo và code record sai cú pháp.
- 25 id đều đạt chuẩn (16 id đã có từ commit c731c99b, 9 id sửa thêm trong lần này): design 007, 009, 010, 012, 013, 014, 015, 017, 018, 019; architecture 007, 008, 009, 011, 012, 013, 014, 016, 017, 018, 020; microservices 008, 009, 010, 012. Không id nào bỏ qua.
- Sửa trong lần này (chỉ trong 25 id trên, không đổi answer/topic/level/multi/field):
  - qz-design-009 options[1], options[3]: bỏ cụm "sai vì..." làm distractor tự phủ định; thành hiểu nhầm rõ ràng.
  - qz-design-013 options[0], options[2]: bỏ "sai vì..."; options[0] nhầm bit worker → 1.024, options[2] reset sequence + tái dùng timestamp cũ khi clock lùi (sai).
  - qz-architecture-007 options[1]: bỏ mâu thuẫn "không hỗ trợ DataSourceTransactionManager: cả hai đều hỗ trợ"; thành hiểu nhầm rõ.
  - qz-architecture-016 options[1]: sửa câu "nhưng...nhưng..." gãy.
  - qz-architecture-017 options[0]: bỏ "Singleton" lệch pattern và "nên nên", thành distractor "một class method dài 8 if" hợp lý.
  - qz-architecture-020 options[0]: bỏ câu tự phản đối, thành hiểu nhầm "synchronized đủ cho mọi lần đọc".
  - qz-microservices-009 options[1], [2], [3]: bỏ phương án "khẳng định sai rồi tự sửa"; thành hiểu nhầm rõ (transaction không chặn duplicate retry; acks=0 không phải mặc định; idempotence không cần in-flight=1).
  - qz-design-018 explain: sửa typo "vỘ"→"vứt", "LuônTheo"→"Luôn theo".
  - qz-architecture-012 explain: sửa code record sai cú pháp (block gán field final) sang compact constructor `Money { ... }`; đã compile/run bằng JDK 17 (1.230 + 2.345 VND → 3).
- Kiểm tra 25/25: options sai dài 0.80–1.17× phương án đúng; explain ≥ 1147 ký tự; không A/B/C/D trong explain (nhắc bằng nội dung); không backtick/`${`/CJK/ký tự lạ; options không trùng; answer/topic/level/multi/field giữ nguyên so với c731c99b.
- `node --check js/data/quiz-design.js` OK; `node scripts/build-light-index.js` OK; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T3273-fix-quiz-quiz-design-1.md` → `check-owned: OK (js/data/quiz-design.js)`.
- Không commit/branch, không kill process, không mở browser, không npm install.
- Lưu ý: validate có warning ngoài phạm vi (related-index/search-index cũ, 188 lesson không nằm trong PATH, assess thiếu câu lead) — không phải lỗi và không thuộc file này.
