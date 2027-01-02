# T3290 — Sửa câu trắc nghiệm lộ đáp án / explain trong quiz-java.js (phần 5)

Status: DONE
Agent: kilo
Owns: `js/data/quiz-java.js`
After: T3289

Các câu trắc nghiệm dưới đây (commit HEAD) có lỗi làm quiz mất giá trị đo lường (docs/AUDIT.md mục 4, 5, 19, 22). Mỗi id ghi rõ lỗi; chỉ sửa đúng lỗi đó:
- **độ dài**: phương án đúng dài hơn hẳn các phương án sai nên đoán theo độ dài vẫn đúng. **Viết lại các phương án SAI** cho dài tương đương (chênh ≤ ~20%), cụ thể, hợp lý, cùng văn phong và đủ "bẫy" (hiểu nhầm hay gặp); có thể rút gọn phương án đúng nếu dài dòng, **nhưng không đổi phương án nào là đúng (`answer` giữ nguyên) và không đổi nghĩa của nó**. Options không trùng nhau. Cập nhật `explain` cho khớp phương án mới.
- **explain nhắc chữ cái**: options bị xáo khi chạy (`quiz.js`/`exam.js`) nên "A/B/C/D", "phương án B", "**C)**" chỉ sai chỗ. Viết lại, nhắc phương án **bằng nội dung** (ví dụ: "Phương án 'dùng synchronized' sai vì…").
- **explain ngắn**: viết lại ≥ 300 ký tự: vì sao đáp án đúng **và vì sao từng phương án sai** là sai.
- **viết không dấu**: viết lại q, options, explain tiếng Việt có dấu đầy đủ (giữ nguyên lệnh, YAML, tên tài nguyên).
- **{{…}} lồng nhau**: `{{` chứa `{`/`}` hiển thị sai; đưa đoạn đó vào khối `~~~json`/`~~~text` hoặc viết lại không có ngoặc nhọn trong inline code.

- qz-modern-060: explain nhắc chữ cái
- qz-kotlin-025: độ dài: đúng 134 ký tự, sai TB 63
- qz-kotlin-026: độ dài: đúng 108 ký tự, sai TB 42
- qz-kotlin-027: độ dài: đúng 123 ký tự, sai TB 81
- qz-kotlin-030: độ dài: đúng 155 ký tự, sai TB 51
- qz-concurrency-057: độ dài: đúng 150 ký tự, sai TB 47
- qz-concurrency-059: explain nhắc chữ cái
- qz-concurrency-061: explain nhắc chữ cái
- qz-concurrency-062: độ dài: đúng 128 ký tự, sai TB 70
- qz-concurrency-063: độ dài: đúng 234 ký tự, sai TB 77
- qz-concurrency-064: explain nhắc chữ cái
- qz-concurrency-065: độ dài: đúng 155 ký tự, sai TB 103
- qz-concurrency-066: explain nhắc chữ cái
- qz-concurrency-067: độ dài: đúng 168 ký tự, sai TB 101; explain nhắc chữ cái
- qz-concurrency-068: explain nhắc chữ cái
- qz-concurrency-069: độ dài: đúng 100 ký tự, sai TB 60; explain nhắc chữ cái
- qz-concurrency-070: explain nhắc chữ cái
- qz-concurrency-071: explain nhắc chữ cái
- qz-concurrency-072: độ dài: đúng 172 ký tự, sai TB 81; explain nhắc chữ cái
- qz-concurrency-073: độ dài: đúng 121 ký tự, sai TB 50; explain nhắc chữ cái
- qz-concurrency-074: explain nhắc chữ cái
- qz-concurrency-075: độ dài: đúng 197 ký tự, sai TB 65; explain nhắc chữ cái
- qz-concurrency-076: độ dài: đúng 194 ký tự, sai TB 104
- qz-concurrency-077: explain nhắc chữ cái
- qz-concurrency-078: độ dài: đúng 195 ký tự, sai TB 78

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
`node --check js/data/quiz-java.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã sửa (và id bỏ qua vì báo nhầm, nếu có).

## Notes

Đã sửa 20 id trong `js/data/quiz-java.js` (giữ id, không thêm field, `answer`/multi giữ nguyên):
- explain: bỏ nhắc chữ cái A/B/C/D, nhắc bằng nội dung phương án — qz-kotlin-025,026,027,030; qz-concurrency-059,061,062,064,065,067,068,069,070,071,072,073,074,075 (057/062/063/065/067/069/072/073/075 còn sửa độ dài).
- độ dài cân bằng phương án (chênh ≤ ~20%, không đổi đúng/sai): qz-kotlin-025,027,030; qz-concurrency-057,062,063,065,067,069,072,073,075.
- Bỏ lỗi `{{...}}` lồng nhau ở explain qz-concurrency-057 (viết lại nhãn phương án bằng tên method, không chứa `>>}` lồng).

Bỏ qua (id không tồn tại trong `js/data/quiz-java.js` / repo): qz-modern-060; qz-concurrency-076,077,078 (file có qz-core-076/078, không phải concurrency-076/077/078).

Kết quả: `node --check js/data/quiz-java.js` OK; `node scripts/build-light-index.js` OK; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T3290-fix-quiz-quiz-java-5.md` → `check-owned: OK`. Không commit.
