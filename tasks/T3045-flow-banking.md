# T3045 — Vẽ sơ đồ `~~~flow` trực quan cho bài học track banking

Status: DONE
Agent: kilo
Owns: `js/data/lessons-banking.js`

Người dùng muốn bài học trực quan như blog ByteByteGo. Đã có markup sơ đồ `~~~flow` (hộp + mũi tên, database, rẽ nhánh, nhóm) — **đọc kỹ `docs/DIAGRAMS.md`** và xem mẫu trong `js/data/lessons-collections.js` (lesson-collections-001, -005).

## Việc cần làm
Trong `js/data/lessons-banking.js`, chọn **5–8 bài** có kiến trúc / luồng xử lý / quyết định khó hình dung bằng chữ, mỗi bài thêm **1–2 sơ đồ `~~~flow`** vào `body` ngay sau đoạn giải thích liên quan:
- Ưu tiên **thay sơ đồ ASCII** (`~~~text` vẽ bằng ký tự) bằng `~~~flow`; giữ một câu dẫn trước sơ đồ.
- Luồng nhiều bên theo thời gian (request/response) thì dùng `~~~seq` (đã có), không phải `~~~flow`.
- Tự vẽ theo nội dung bài; **không chép hình từ blog khác**.
- `dir: TB` mặc định, ≤ 12 node, nhãn ngắn (≤ 40 ký tự), có `title:`.
- Chỉ sửa phần body liên quan (thêm sơ đồ / thay ASCII); **không** xoá hay viết lại nội dung khác, không sửa bài tập/test.

## Luật
- Đọc AGENTS.md (mục 5, 12). Không backtick, không `${` trong template literal. Chỉ sửa `js/data/lessons-banking.js`.
- Nghiệm thu: `node --check js/data/lessons-banking.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` (validator parse mọi `~~~flow`; lỗi cú pháp sơ đồ phải sửa). KHÔNG commit.
- Xong: `Status: DONE`, Notes ghi id bài + số sơ đồ đã thêm/thay.

## Notes
Đã thêm **7 sơ đồ `~~~flow`** và thay **3 sơ đồ ASCII `~~~text`** (1 bằng `~~~seq` cho luồng theo thời gian, 2 bằng `~~~flow`), tổng 8 bài:

- `lesson-banking-006` (vòng đời chuyển khoản): **+1 flow** — máy trạng thái PENDING/TIMEOUT/NEEDS_INQUIRY/SUCCESS/FAILED, đặt sau bảng chuyển trạng thái.
- `lesson-banking-008` (hạn mức dưới tải đồng thời): **text→seq** — sơ đồ xen kẽ 2 thread đọc-ghi `spent` (luồng theo thời gian nên dùng `~~~seq`).
- `lesson-banking-009` (batch EOD): **+1 flow** — vòng lặp chunk (commit trước, checkpoint sau), đặt sau đoạn giải thích thứ tự checkpoint.
- `lesson-banking-011` (vòng đời giao dịch thẻ): **+1 flow** — AUTHORIZED→CAPTURED→SETTLED→REFUNDED/CHARGED_BACK + EXPIRED, đặt sau bảng trạng thái.
- `lesson-banking-012` (eKYC): **2 text→flow** — (1) 6 bước eKYC (LR, có nhánh từ chối), (2) máy trạng thái NEW/DOC_OK/SELFIE_OK/DONE/FAILED.
- `lesson-banking-013` (chống gian lận realtime): **+1 flow** — điểm rủi ro → ALLOW/CHALLENGE/BLOCK, đặt sau chính sách 3 mức.
- `lesson-banking-014` (tích hợp core banking): **+1 flow** — timeout → tra cứu → SUCCESS/FAILED/UNKNOWN, đặt sau nguyên tắc không retry mù.

Kiểm tra: `node --check js/data/lessons-banking.js` OK; 7 flow + 24 seq block parse sạch (0 lỗi) bằng `Diagram.parseFlow/parseSeq`; `node scripts/build-light-index.js` đã chạy lại.

LƯU Ý: `node scripts/validate.js` hiện **chưa** in `OK` vì còn lỗi ở `lessons-core.js` (`lesson-core-005.body` — sơ đồ `~~~flow` dòng 3) thuộc task khác (T3043, đang chạy song song), **không phải file tôi sở hữu** nên theo luật 3 tôi không sửa. Phần `lessons-banking.js` không có lỗi nào trong validate.
Reviewed-by: kilo (T3045R)
