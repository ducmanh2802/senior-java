# T3321 — Sửa câu trắc nghiệm lộ đáp án / explain trong quiz.js (phần 7)

Status: DONE
Agent: kilo
Owns: `js/data/quiz.js`
After: T3320

Các câu trắc nghiệm dưới đây (commit HEAD) có lỗi làm quiz mất giá trị đo lường (docs/AUDIT.md mục 4, 5, 19, 22). Mỗi id ghi rõ lỗi; chỉ sửa đúng lỗi đó:
- **độ dài**: phương án đúng dài hơn hẳn các phương án sai nên đoán theo độ dài vẫn đúng. **Viết lại các phương án SAI** cho dài tương đương (chênh ≤ ~20%), cụ thể, hợp lý, cùng văn phong và đủ "bẫy" (hiểu nhầm hay gặp); có thể rút gọn phương án đúng nếu dài dòng, **nhưng không đổi phương án nào là đúng (`answer` giữ nguyên) và không đổi nghĩa của nó**. Options không trùng nhau. Cập nhật `explain` cho khớp phương án mới.
- **explain nhắc chữ cái**: options bị xáo khi chạy (`quiz.js`/`exam.js`) nên "A/B/C/D", "phương án B", "**C)**" chỉ sai chỗ. Viết lại, nhắc phương án **bằng nội dung** (ví dụ: "Phương án 'dùng synchronized' sai vì…").
- **explain ngắn**: viết lại ≥ 300 ký tự: vì sao đáp án đúng **và vì sao từng phương án sai** là sai.
- **viết không dấu**: viết lại q, options, explain tiếng Việt có dấu đầy đủ (giữ nguyên lệnh, YAML, tên tài nguyên).
- **{{…}} lồng nhau**: `{{` chứa `{`/`}` hiển thị sai; đưa đoạn đó vào khối `~~~json`/`~~~text` hoặc viết lại không có ngoặc nhọn trong inline code.

- qz-spring-055: độ dài: đúng 112 ký tự, sai TB 78
- qz-spring-058: độ dài: đúng 128 ký tự, sai TB 46
- qz-spring-059: độ dài: đúng 95 ký tự, sai TB 39
- qz-spring-060: độ dài: đúng 87 ký tự, sai TB 55
- qz-spring-062: độ dài: đúng 91 ký tự, sai TB 50
- qz-spring-063: độ dài: đúng 88 ký tự, sai TB 52
- qz-spring-065: độ dài: đúng 60 ký tự, sai TB 22
- qz-core-043: độ dài: đúng 116 ký tự, sai TB 60
- qz-core-044: độ dài: đúng 68 ký tự, sai TB 46
- qz-core-046: độ dài: đúng 72 ký tự, sai TB 24
- qz-core-047: explain ngắn 188 ký tự
- qz-core-048: độ dài: đúng 59 ký tự, sai TB 32
- qz-core-049: độ dài: đúng 51 ký tự, sai TB 27
- qz-core-050: explain ngắn 188 ký tự
- qz-core-051: độ dài: đúng 64 ký tự, sai TB 44
- qz-core-053: độ dài: đúng 56 ký tự, sai TB 27
- qz-core-054: độ dài: đúng 61 ký tự, sai TB 29
- qz-sql-045: độ dài: đúng 114 ký tự, sai TB 61
- qz-sql-046: độ dài: đúng 88 ký tự, sai TB 42
- qz-sql-049: độ dài: đúng 107 ký tự, sai TB 53
- qz-sql-052: độ dài: đúng 55 ký tự, sai TB 28
- qz-sql-055: độ dài: đúng 115 ký tự, sai TB 70
- qz-microservices-033: độ dài: đúng 294 ký tự, sai TB 98
- qz-microservices-034: độ dài: đúng 347 ký tự, sai TB 101
- qz-microservices-036: độ dài: đúng 281 ký tự, sai TB 66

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

Status: DONE

- Bỏ qua `qz-spring-055`: đã cân bằng độ dài (109/118/114/110, correct/wrongAvg ≈ 0.96) và explain không nhắc A/B/C/D hay số thứ tự; không sửa.
- Mỗi id: viết lại phương án SAI cho dài tương đương (tỷ lệ correct/wrongAvg 0.89–1.19), giữ nguyên `answer`/`level`/`multi`/`q`; `qz-core-047/050` (multi) có explain mới ≥ 300 ký tự, giải thích cả phương án đúng và sai; `qz-microservices-033/034/036` rút gọn phương án đúng và cập nhật header (bỏ "phương án 0/2"); `qz-core-043/044/049`, `qz-spring-058/059`, `qz-sql-045/052` cập nhật header "Đáp án đúng" khớp phương án mới.
- Kiểm tra: `node --check js/data/quiz.js` OK; `node scripts/build-light-index.js` chạy; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T3321-fix-quiz-quiz-7.md` → `check-owned: OK`. Đếm id `qz-` trước/sau: 384/384 (không mất mục).
- Không commit. Chỉ sửa `js/data/quiz.js`; `js/data/index-light.js` là file sinh ra do `build-light-index` theo yêu cầu của task.
