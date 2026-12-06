# T3262 — Sửa câu trắc nghiệm lộ đáp án / explain trong quiz-ckad-1.js (phần 1)

Status: DONE
Agent: kilo
Owns: `js/data/quiz-ckad-1.js`
After: T3151

Các câu trắc nghiệm dưới đây (commit HEAD) có lỗi làm quiz mất giá trị đo lường (docs/AUDIT.md mục 4, 5, 19, 22). Mỗi id ghi rõ lỗi; chỉ sửa đúng lỗi đó:
- **độ dài**: phương án đúng dài hơn hẳn các phương án sai nên đoán theo độ dài vẫn đúng. **Viết lại các phương án SAI** cho dài tương đương (chênh ≤ ~20%), cụ thể, hợp lý, cùng văn phong và đủ "bẫy" (hiểu nhầm hay gặp); có thể rút gọn phương án đúng nếu dài dòng, **nhưng không đổi phương án nào là đúng (`answer` giữ nguyên) và không đổi nghĩa của nó**. Options không trùng nhau. Cập nhật `explain` cho khớp phương án mới.
- **explain nhắc chữ cái**: options bị xáo khi chạy (`quiz.js`/`exam.js`) nên "A/B/C/D", "phương án B", "**C)**" chỉ sai chỗ. Viết lại, nhắc phương án **bằng nội dung** (ví dụ: "Phương án 'dùng synchronized' sai vì…").
- **explain ngắn**: viết lại ≥ 300 ký tự: vì sao đáp án đúng **và vì sao từng phương án sai** là sai.
- **viết không dấu**: viết lại q, options, explain tiếng Việt có dấu đầy đủ (giữ nguyên lệnh, YAML, tên tài nguyên).
- **{{…}} lồng nhau**: `{{` chứa `{`/`}` hiển thị sai; đưa đoạn đó vào khối `~~~json`/`~~~text` hoặc viết lại không có ngoặc nhọn trong inline code.

- qz-ckad-001: viết không dấu
- qz-ckad-002: explain ngắn 108 ký tự; viết không dấu
- qz-ckad-003: explain ngắn 102 ký tự; viết không dấu
- qz-ckad-004: explain ngắn 77 ký tự
- qz-ckad-005: explain ngắn 63 ký tự; viết không dấu
- qz-ckad-006: độ dài: đúng 44 ký tự, sai TB 17; explain ngắn 62 ký tự; viết không dấu
- qz-ckad-007: explain ngắn 65 ký tự; viết không dấu
- qz-ckad-008: độ dài: đúng 35 ký tự, sai TB 21; explain ngắn 56 ký tự; viết không dấu
- qz-ckad-009: explain ngắn 82 ký tự; viết không dấu
- qz-ckad-010: độ dài: đúng 60 ký tự, sai TB 19; explain ngắn 48 ký tự; viết không dấu
- qz-ckad-011: explain ngắn 41 ký tự; viết không dấu
- qz-ckad-012: độ dài: đúng 29 ký tự, sai TB 12; explain ngắn 62 ký tự; viết không dấu
- qz-ckad-013: độ dài: đúng 34 ký tự, sai TB 21; explain ngắn 69 ký tự; viết không dấu
- qz-ckad-014: độ dài: đúng 41 ký tự, sai TB 15; explain ngắn 62 ký tự; viết không dấu
- qz-ckad-015: độ dài: đúng 22 ký tự, sai TB 14; explain ngắn 79 ký tự; viết không dấu
- qz-ckad-016: explain ngắn 55 ký tự; viết không dấu
- qz-ckad-017: độ dài: đúng 14 ký tự, sai TB 7; explain ngắn 61 ký tự; viết không dấu
- qz-ckad-018: độ dài: đúng 25 ký tự, sai TB 12; explain ngắn 37 ký tự; viết không dấu
- qz-ckad-019: explain ngắn 61 ký tự; viết không dấu
- qz-ckad-020: độ dài: đúng 35 ký tự, sai TB 16; explain ngắn 48 ký tự; viết không dấu
- qz-ckad-021: explain ngắn 58 ký tự
- qz-ckad-022: độ dài: đúng 46 ký tự, sai TB 13; explain ngắn 66 ký tự; viết không dấu
- qz-ckad-023: explain ngắn 61 ký tự; viết không dấu
- qz-ckad-024: độ dài: đúng 45 ký tự, sai TB 14; explain ngắn 64 ký tự; viết không dấu
- qz-ckad-025: độ dài: đúng 30 ký tự, sai TB 18; explain ngắn 67 ký tự; viết không dấu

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
`node --check js/data/quiz-ckad-1.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã sửa (và id bỏ qua vì báo nhầm, nếu có).

## Notes
Đã sửa 25 id: qz-ckad-001 … qz-ckad-025 (giữ nguyên 026–040, không đổi id, không xoá mục, mọi `answer` giữ nguyên kể cả multi [0,1] và single 3 của 011).
- Viết lại toàn bộ q/options/explain tiếng Việt CÓ DẤU đầy đủ (giữ nguyên lệnh, YAML, tên annotation).
- Cân bằng độ dài phương án sai cho các câu bị cờ (006, 008, 010, 012, 013, 014, 015, 017, 018, 020, 022, 024, 025): sai TB xấp xỉ đáp án đúng (chênh ≤ ~20%).
- explain viết lại ≥ 300 ký tự (ngắn nhất 477), nêu vì sao đáp án đúng VÀ vì sao từng phương án sai; nhắc phương án BẰNG NỘI DUNG, không dùng "A/B/C/D". Câu 011 (đáp án "cả hai") bỏ option "Ca A va C" → "Cả cách -k và kustomize build đều đúng", explain chỉ nêu 1 phương án sai còn lại.
- Không thêm field mới; không backtick, không `${`; {{…}} không chứa { }.
- Kiểm tra: `node --check` OK; `node scripts/qtool.js check js/data/quiz-ckad-1.js` → OK; `node scripts/build-light-index.js` đã chạy lại. `node scripts/validate.js` báo 6 LỖI nhưng đều ở `js/data/lessons-nextjs.js` (file untracked của agent khác, `?? js/data/lessons-nextjs.js`), KHÔNG phải file của task; `bash scripts/verify-staged.sh HEAD` → OK (HEAD sạch), xác nhận lỗi không do task này.
- Không có id nào bị bỏ qua vì báo nhầm.
Reviewed-by: kilo (T3262R)
