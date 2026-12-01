# T3044 — Vẽ sơ đồ `~~~flow` trực quan cho bài học track modern

Status: DONE
Agent: kilo
Owns: `js/data/lessons-modern.js`

Người dùng muốn bài học trực quan như blog ByteByteGo. Đã có markup sơ đồ `~~~flow` (hộp + mũi tên, database, rẽ nhánh, nhóm) — **đọc kỹ `docs/DIAGRAMS.md`** và xem mẫu trong `js/data/lessons-collections.js` (lesson-collections-001, -005).

## Việc cần làm
Trong `js/data/lessons-modern.js`, chọn **5–8 bài** có kiến trúc / luồng xử lý / quyết định khó hình dung bằng chữ, mỗi bài thêm **1–2 sơ đồ `~~~flow`** vào `body` ngay sau đoạn giải thích liên quan:
- Ưu tiên **thay sơ đồ ASCII** (`~~~text` vẽ bằng ký tự) bằng `~~~flow`; giữ một câu dẫn trước sơ đồ.
- Luồng nhiều bên theo thời gian (request/response) thì dùng `~~~seq` (đã có), không phải `~~~flow`.
- Tự vẽ theo nội dung bài; **không chép hình từ blog khác**.
- `dir: TB` mặc định, ≤ 12 node, nhãn ngắn (≤ 40 ký tự), có `title:`.
- Chỉ sửa phần body liên quan (thêm sơ đồ / thay ASCII); **không** xoá hay viết lại nội dung khác, không sửa bài tập/test.

## Luật
- Đọc AGENTS.md (mục 5, 12). Không backtick, không `${` trong template literal. Chỉ sửa `js/data/lessons-modern.js`.
- Nghiệm thu: `node --check js/data/lessons-modern.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` (validator parse mọi `~~~flow`; lỗi cú pháp sơ đồ phải sửa). KHÔNG commit.
- Xong: `Status: DONE`, Notes ghi id bài + số sơ đồ đã thêm/thay.

## Notes
- Đã thêm 8 sơ đồ `~~~flow` vào `body` của 7 bài (mỗi bài 1 sơ đồ, riêng lesson-modern-013 có 2), đặt ngay sau đoạn giải thích liên quan, kèm câu dẫn "Sơ đồ …":
  - lesson-modern-001: pipeline Stream lazy (terminal op kéo dữ liệu).
  - lesson-modern-005: cut-off ngân hàng, quy đổi giờ VN + cuối tuần → ngày giá trị.
  - lesson-modern-006: grouping hai cấp khách hàng → tháng → tổng tiền.
  - lesson-modern-008: quyết định dùng exception hay Result.
  - lesson-modern-010: switch pattern xử lý đủ nhánh Result (Ok + 4 loại lỗi).
  - lesson-modern-013: (1) teeing lồng gộp 3 chỉ số; (2) báo cáo nợ groupingBy + partitioningBy.
  - lesson-modern-016: quyết định combine (gộp mọi lỗi) hay flatMap (phụ thuộc, fail-fast).
- Không có khối `~~~text` ASCII nào trong file để thay; không đụng bài tập/test/explain, chỉ chèn sơ đồ vào body.
- `node --check js/data/lessons-modern.js` OK; `node scripts/build-light-index.js` đã chạy lại; `node scripts/validate.js` KHÔNG báo lỗi nào cho lessons-modern.js (8 sơ đồ parse hợp lệ).
- Lưu ý nghiệm thu: `validate.js` hiện còn LỖI ở file KHÁC do task khác sở hữu (lessons-security.js của T3040, lessons-devops.js của T3041 — nhãn >40 ký tự, 17 node, code fence chưa đóng). File của T3044 sạch hoàn toàn; validate sẽ OK khi các task kia sửa xong. KHÔNG commit.
Reviewed-by: kilo (T3044R)
