# T3325 — Sửa câu trắc nghiệm lộ đáp án / explain trong quiz.js (phần 11)

Status: DONE
Agent: kilo
Owns: `js/data/quiz.js`
After: T3324

Các câu trắc nghiệm dưới đây (commit HEAD) có lỗi làm quiz mất giá trị đo lường (docs/AUDIT.md mục 4, 5, 19, 22). Mỗi id ghi rõ lỗi; chỉ sửa đúng lỗi đó:
- **độ dài**: phương án đúng dài hơn hẳn các phương án sai nên đoán theo độ dài vẫn đúng. **Viết lại các phương án SAI** cho dài tương đương (chênh ≤ ~20%), cụ thể, hợp lý, cùng văn phong và đủ "bẫy" (hiểu nhầm hay gặp); có thể rút gọn phương án đúng nếu dài dòng, **nhưng không đổi phương án nào là đúng (`answer` giữ nguyên) và không đổi nghĩa của nó**. Options không trùng nhau. Cập nhật `explain` cho khớp phương án mới.
- **explain nhắc chữ cái**: options bị xáo khi chạy (`quiz.js`/`exam.js`) nên "A/B/C/D", "phương án B", "**C)**" chỉ sai chỗ. Viết lại, nhắc phương án **bằng nội dung** (ví dụ: "Phương án 'dùng synchronized' sai vì…").
- **explain ngắn**: viết lại ≥ 300 ký tự: vì sao đáp án đúng **và vì sao từng phương án sai** là sai.
- **viết không dấu**: viết lại q, options, explain tiếng Việt có dấu đầy đủ (giữ nguyên lệnh, YAML, tên tài nguyên).
- **{{…}} lồng nhau**: `{{` chứa `{`/`}` hiển thị sai; đưa đoạn đó vào khối `~~~json`/`~~~text` hoặc viết lại không có ngoặc nhọn trong inline code.

- qz-db-920: độ dài: đúng 102 ký tự, sai TB 35
- qz-testing-021: độ dài: đúng 99 ký tự, sai TB 68
- qz-testing-022: độ dài: đúng 104 ký tự, sai TB 45
- qz-testing-024: độ dài: đúng 103 ký tự, sai TB 43
- qz-testing-027: độ dài: đúng 116 ký tự, sai TB 37
- qz-testing-028: độ dài: đúng 103 ký tự, sai TB 40
- qz-scenario-021: độ dài: đúng 45 ký tự, sai TB 28
- qz-scenario-023: độ dài: đúng 44 ký tự, sai TB 28
- qz-scenario-024: độ dài: đúng 61 ký tự, sai TB 21
- qz-scenario-026: độ dài: đúng 52 ký tự, sai TB 26
- qz-scenario-027: độ dài: đúng 57 ký tự, sai TB 18
- qz-scenario-028: độ dài: đúng 47 ký tự, sai TB 20
- qz-scenario-029: độ dài: đúng 87 ký tự, sai TB 17
- qz-scenario-030: độ dài: đúng 65 ký tự, sai TB 35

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
`node --check js/data/quiz.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã sửa (và id bỏ qua vì báo nhầm, nếu có).

## Notes

- Đã sửa cả 14 id (không bỏ qua id nào): qz-db-920, qz-testing-021, qz-testing-022, qz-testing-024, qz-testing-027, qz-testing-028, qz-scenario-021, qz-scenario-023, qz-scenario-024, qz-scenario-026, qz-scenario-027, qz-scenario-028, qz-scenario-029, qz-scenario-030. Áp dụng bằng `node scripts/qtool.js apply .tmp/T3325.qt` (chỉ `options`/`explain` của đúng các id này thay đổi; `answer`, `id`, `level`, `topic` giữ nguyên; tổng số mục quiz.js trước/sau đều 384, options không trùng).
- Độ dài sau sửa: mọi phương án sai nằm trong khoảng ~80%–118% độ dài phương án đúng (đáp án đúng rút gọn nếu dài dòng, không đổi nghĩa). `explain` cập nhật dòng mở đầu theo phương án đúng mới (nhóm db/testing) và mở rộng phần "Vì sao đúng" cho nhóm scenario (giải thích thuật ngữ lần đầu xuất hiện: p99/pod, lag/offset, heap/dominator tree, downstream/retry storm/circuit breaker, JFR/flame graph, stale/invalidation, RSS/off-heap/OOMKilled, chunk/checkpoint/idempotent); các phương án sai trong explain được nhắc bằng nội dung, không dùng chữ cái A/B/C/D. Mọi explain ≥ 900 ký tự.
- Kiểm tra: `node --check js/data/quiz.js` OK; `node scripts/qtool.js check js/data/quiz.js <14 id>` → OK. `node scripts/validate.js` toàn cục đang báo lỗi ở file KHÔNG thuộc task này (`lessons-microservices.js`, `lessons-osnet.js` hỏng cú pháp trong working tree của agent khác, kéo theo path/index-light cũ); `bash scripts/verify-staged.sh HEAD` → OK nên lỗi là có sẵn từ thay đổi chưa commit của người khác, không phải do task này. `build-light-index.js` cũng crash vì chính file hỏng trên (trước khi ghi), nên không chạy lại được; file index-light chỉ lưu (id, topic, level) của quiz — không đổi theo sửa này — nên không cần sinh lại vì task T3325.
Reviewed-by: kilo (T3325R)
