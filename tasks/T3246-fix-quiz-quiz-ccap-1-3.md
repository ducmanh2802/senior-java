# T3246 — Sửa câu trắc nghiệm lộ đáp án / explain trong quiz-ccap-1.js (phần 3)

Status: DONE
Agent: kilo
Owns: `js/data/quiz-ccap-1.js`
After: T3245

Các câu trắc nghiệm dưới đây (commit HEAD) có lỗi làm quiz mất giá trị đo lường (docs/AUDIT.md mục 4, 5, 19, 22). Mỗi id ghi rõ lỗi; chỉ sửa đúng lỗi đó:
- **độ dài**: phương án đúng dài hơn hẳn các phương án sai nên đoán theo độ dài vẫn đúng. **Viết lại các phương án SAI** cho dài tương đương (chênh ≤ ~20%), cụ thể, hợp lý, cùng văn phong và đủ "bẫy" (hiểu nhầm hay gặp); có thể rút gọn phương án đúng nếu dài dòng, **nhưng không đổi phương án nào là đúng (`answer` giữ nguyên) và không đổi nghĩa của nó**. Options không trùng nhau. Cập nhật `explain` cho khớp phương án mới.
- **explain nhắc chữ cái**: options bị xáo khi chạy (`quiz.js`/`exam.js`) nên "A/B/C/D", "phương án B", "**C)**" chỉ sai chỗ. Viết lại, nhắc phương án **bằng nội dung** (ví dụ: "Phương án 'dùng synchronized' sai vì…").
- **explain ngắn**: viết lại ≥ 300 ký tự: vì sao đáp án đúng **và vì sao từng phương án sai** là sai.
- **viết không dấu**: viết lại q, options, explain tiếng Việt có dấu đầy đủ (giữ nguyên lệnh, YAML, tên tài nguyên).
- **{{…}} lồng nhau**: `{{` chứa `{`/`}` hiển thị sai; đưa đoạn đó vào khối `~~~json`/`~~~text` hoặc viết lại không có ngoặc nhọn trong inline code.

- qz-ccap-129: độ dài: đúng 74 ký tự, sai TB 49
- qz-ccap-132: độ dài: đúng 96 ký tự, sai TB 66
- qz-ccap-134: độ dài: đúng 92 ký tự, sai TB 63
- qz-ccap-135: độ dài: đúng 82 ký tự, sai TB 56
- qz-ccap-136: độ dài: đúng 78 ký tự, sai TB 55
- qz-ccap-138: độ dài: đúng 111 ký tự, sai TB 64
- qz-ccap-139: độ dài: đúng 85 ký tự, sai TB 38
- qz-ccap-140: độ dài: đúng 65 ký tự, sai TB 37
- qz-ccap-142: độ dài: đúng 84 ký tự, sai TB 60
- qz-ccap-144: độ dài: đúng 103 ký tự, sai TB 66
- qz-ccap-145: độ dài: đúng 106 ký tự, sai TB 71
- qz-ccap-146: độ dài: đúng 151 ký tự, sai TB 62
- qz-ccap-147: độ dài: đúng 102 ký tự, sai TB 69
- qz-ccap-149: độ dài: đúng 123 ký tự, sai TB 54
- qz-ccap-150: độ dài: đúng 103 ký tự, sai TB 43
- qz-ccap-152: độ dài: đúng 118 ký tự, sai TB 55
- qz-ccap-153: độ dài: đúng 95 ký tự, sai TB 49
- qz-ccap-154: độ dài: đúng 119 ký tự, sai TB 55
- qz-ccap-156: độ dài: đúng 97 ký tự, sai TB 39
- qz-ccap-381: độ dài: đúng 92 ký tự, sai TB 50
- qz-ccap-383: độ dài: đúng 107 ký tự, sai TB 67
- qz-ccap-384: độ dài: đúng 103 ký tự, sai TB 44
- qz-ccap-385: độ dài: đúng 85 ký tự, sai TB 48
- qz-ccap-387: độ dài: đúng 105 ký tự, sai TB 46
- qz-ccap-388: độ dài: đúng 55 ký tự, sai TB 32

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
`node --check js/data/quiz-ccap-1.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã sửa (và id bỏ qua vì báo nhầm, nếu có).

## Notes
Notes: đã sửa các id theo yêu cầu.
Reviewed-by: kilo (T3246R)
