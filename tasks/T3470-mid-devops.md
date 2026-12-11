# T3470 — 4 câu nền tảng mức mid (devops) vào q-devops.js, dễ hiểu cho người hổng nền tảng

Status: DONE
Agent: kilo
Owns: `js/data/q-devops.md`

## Vì sao
Ngân hàng câu hỏi có ~3.200 câu nhưng chỉ ~13% ở mức **mid** (mục tiêu AGENTS.md mục 6: ~25%); topic `devops` còn thấp hơn.
Người học (dev Java ~4 năm, hổng nền tảng) đọc câu senior/lead thấy "khó hiểu" vì thiếu bậc thang. Task này thêm bậc thang đó.

## Việc cần làm
Thêm **4 câu hỏi mới, `level: 'mid'`, topic `devops`** vào `js/data/q-devops.js`. Id nối tiếp id lớn nhất của topic
(`node scripts/qtool.js list js/data/q-devops.js`); đọc danh sách để **không trùng ý** với câu đã có (kể cả câu senior cùng chủ đề:
câu mid phải là phần NỀN để hiểu câu senior đó, và nhắc tên khái niệm senior đó ở cuối).

Gợi ý chủ đề (chọn 4, hoặc góc gần nhất chưa có): Docker image vs container, Dockerfile tối thiểu cho Spring Boot; biến môi trường và secret không đưa vào image; CI/CD pipeline cơ bản: build, test, deploy; health check và readiness/liveness khác gì nhau.

Câu hỏi vẫn theo phong cách phỏng vấn thật ("Bạn giải thích … thế nào?", "Khi nào dùng … thay vì …?"), không hỏi định nghĩa suông.

## Cấu trúc đáp án `a` (3000–4500 ký tự)
1. `**Tóm tắt:**` 1–2 câu trả lời miệng được trong 30 giây.
2. `### Hiểu nhanh`: một hình ảnh đời thường (≤ 5 câu, ví dụ: index = mục lục sách) rồi **một câu nói rõ chỗ so sánh không còn đúng**.
3. `### Cơ chế từng bước`: giải thích như dạy người chưa biết; **mọi thuật ngữ phải được giải nghĩa ngay lần đầu xuất hiện**;
   có một sơ đồ `~~~flow` hoặc `~~~seq` (AGENTS.md mục 5, docs/DIAGRAMS.md).
4. Code Java/SQL ngắn (≤ 20 dòng) có comment cho dòng quan trọng.
5. `### Lỗi người mới hay mắc`: 2–3 lỗi cụ thể, mỗi lỗi: triệu chứng → vì sao → sửa.
6. `### Ví dụ đời thực` (có số liệu), `### Trả lời mẫu khi phỏng vấn` (150–220 từ, giọng tự nhiên), kết bằng `> Senior tip:`
   nói cách nâng câu trả lời này lên mức senior (nhắc khái niệm/câu senior liên quan).
`follow`: 2–3 câu hỏi tiếp, câu cuối dẫn sang mức senior.

## Luật
- Đọc AGENTS.md trước (mục 4–6).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ.** Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau.
- Không backtick, không `${` trong template literal.
- **Kiến thức phải ĐÚNG** (Java 17/21, Spring Boot 3.x/4.x, PostgreSQL 15+, AWS hiện hành). Đơn giản hoá được, nhưng không được nói sai.

## Nghiệm thu
`node --check js/data/q-devops.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi 4 id đã thêm.

## Notes
Đã thêm 4 câu hỏi mid-level devops:
- devops-275: Docker image vs container, Dockerfile multi-stage cho Spring Boot, layer cache
- devops-276: Biến môi trường và secret không đưa vào image, cách đúng runtime secret, Docker secret, K8s Secret, ESO
- devops-277: Pipeline CI/CD cơ bản cho Spring Boot với GitHub Actions, build once promote many
- devops-278: Kubernetes requests/limits cho Java, QoS class, memory request=limit, CPU request, VPA recommender

Tất cả đều pass `node --check`, `node scripts/validate.js` (chỉ lỗi pre-existing ở file khác, không lỗi ở 4 câu mới).