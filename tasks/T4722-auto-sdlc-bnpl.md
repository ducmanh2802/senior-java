# T4722 — 1 kịch bản SDLC mới (BNPL) vào sdlc.js

Status: DONE
Agent: kilo
Owns: `js/data/sdlc.js`

Thêm **1 kịch bản SDLC mới** vào `js/data/sdlc.js` (id `sdlc-NNN` nối tiếp số lớn nhất hiện có, hiện tới khoảng sdlc-013; đọc kỹ bài mẫu `sdlc-001` và các kịch bản hiện có để không trùng và nắm đúng cấu trúc).

Chủ đề: **Ví mua trước trả sau (BNPL) cho sàn thương mại điện tử** — trả góp 0% chia 3 kỳ cho đơn hàng, đối tác tài chính duyệt hạn mức, kỳ hạn/hoàn tiền/huỷ đơn và đối soát. Theo đúng AGENTS.md mục 16: context ≥ 300 ký tự; ĐÚNG 8 giai đoạn theo thứ tự requirement → analysis → design → dev → review → test → deploy → bugfix; mỗi giai đoạn có role, story, artifacts giống thật (tuỳ chọn) nhất quán số liệu/tên service với các bước trước, task, answer ≥ 1200 ký tự mở đầu **Tóm tắt:** và kết bằng > Senior tip:, pitfalls tuỳ chọn; các bước phải nối nhau, bug ở bước bugfix phải bắt nguồn từ quyết định/giả định ở bước trước; interview.story và ≥ 4 questions với answer ≥ 200 ký tự.

Đọc kỹ cấu trúc object hiện có trong file và bài mẫu gần nhất trước khi thêm; giữ đúng tập field, không thêm field lạ. Nội dung phải nhất quán số liệu giữa các phần, có trade-off và phương án dự phòng.

## Luật
- Đọc AGENTS.md trước (mục 4–6, 9, 10, 12, 16 tuỳ loại nội dung). **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ**; không lẫn chữ Trung/Nhật/Hàn.
- Trong nội dung đưa vào js/data: **không** dùng dấu huyền (backtick), **không** dùng chuỗi nội suy đô-la-mở-ngoặc của template literal; chỉ dùng markup AGENTS.md mục 5 (**đậm**, {{code}}, ###, bảng, ~~~java/sql/yaml/json/seq/flow).
- **Chỉ THÊM** nội dung mới vào đúng file Owns; không sửa mục đã có, không sửa file khác, không commit, không chạy git, không mở trình duyệt, không npm install.
- Trước khi viết: đọc nhanh nội dung hiện có của file/chủ đề để **không trùng ý** (qtool list/show, grep id + tiêu đề). Nếu ý được giao đã có, chọn góc gần nhất chưa có và ghi Notes.
- Kiến thức phải ĐÚNG: Java 17/21, Spring Boot 3.x và 4.x (ghi rõ phiên bản khi khác nhau), Hibernate 6/7, PostgreSQL 15+, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa API/flag/giá trị mặc định/số liệu; không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm chuẩn bị phỏng vấn Senior/Lead: giải thích từ gốc, từng bước, VÌ SAO, ví dụ cụ thể có số liệu khớp nhau.
- SDLC: đọc kỹ mục 16; đúng 8 giai đoạn theo thứ tự, dữ liệu nhất quán xuyên suốt.

## Nghiệm thu
`node --check js/data/sdlc.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4722-auto-sdlc-bnpl.md` → `check-owned: OK`. KHÔNG commit.

Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi rõ id/nội dung đã thêm và các quyết định thay thế nếu có. KHÔNG commit.

## Notes

## Notes
Đã thêm kịch bản sdlc-014 (BNPL) vào js/data/sdlc.js.
Reviewed-by: verify-only (code/UI task)
