# T3031 — Vẽ sơ đồ `~~~flow` trực quan cho bài học track architecture

Status: DONE
Agent: kilo
Owns: `js/data/lessons-architecture.js`

Người dùng muốn bài học trực quan như blog ByteByteGo. Đã có markup sơ đồ `~~~flow` (hộp + mũi tên, database, rẽ nhánh, nhóm) — **đọc kỹ `docs/DIAGRAMS.md`** và xem mẫu trong `js/data/lessons-collections.js` (lesson-collections-001, -005).

## Việc cần làm
Trong `js/data/lessons-architecture.js`, chọn **5–8 bài** có kiến trúc / luồng xử lý / quyết định khó hình dung bằng chữ, mỗi bài thêm **1–2 sơ đồ `~~~flow`** vào `body` ngay sau đoạn giải thích liên quan:
- Ưu tiên **thay sơ đồ ASCII** (`~~~text` vẽ bằng ký tự) bằng `~~~flow`; giữ một câu dẫn trước sơ đồ.
- Luồng nhiều bên theo thời gian (request/response) thì dùng `~~~seq` (đã có), không phải `~~~flow`.
- Tự vẽ theo nội dung bài; **không chép hình từ blog khác**.
- `dir: TB` mặc định, ≤ 12 node, nhãn ngắn (≤ 40 ký tự), có `title:`.
- Chỉ sửa phần body liên quan (thêm sơ đồ / thay ASCII); **không** xoá hay viết lại nội dung khác, không sửa bài tập/test.

## Luật
- Đọc AGENTS.md (mục 5, 12). Không backtick, không `${` trong template literal. Chỉ sửa `js/data/lessons-architecture.js`.
- Nghiệm thu: `node --check js/data/lessons-architecture.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` (validator parse mọi `~~~flow`; lỗi cú pháp sơ đồ phải sửa). KHÔNG commit.
- Xong: `Status: DONE`, Notes ghi id bài + số sơ đồ đã thêm/thay.

## Notes

Đã thêm 6 sơ đồ `~~~flow` vào `body` của 6 bài (mỗi bài 1 sơ đồ, có câu dẫn trước; `dir: TB`/`LR` mặc định, ≤ 12 node, nhãn ≤ 40 ký tự, có `title:`):

- `lesson-architecture-001` (Parking Lot): thêm flow "Luồng một xe vào bãi đỗ" (rẽ nhánh hết chỗ) sau đoạn "Khi xe vào…".
- `lesson-architecture-002` (Elevator): thêm flow "Máy trạng thái thang máy" (vòng đời IDLE→MOVING→DOOR_OPEN) sau đoạn "trạng thái sở hữu luật chuyển".
- `lesson-architecture-004` (Vending Machine): thêm flow "Ba chốt kiểm tra trước khi nhả hàng" (hết hàng → thiếu tiền → trả được thừa) sau đoạn "Thứ tự kiểm tra quan trọng".
- `lesson-architecture-005` (Movie Ticket): thêm flow "Vòng đời một ghế" (F→H→B, cancel/hết hạn về F) sau đoạn "expiresAt…lazy sweep".
- `lesson-architecture-007` (Logging): thêm flow "Pipeline xử lý một record log" (filter chain → PiiMask → Timestamp → appender) sau đoạn "Format là Decorator".
- `lesson-architecture-009` (Consistent hashing): **thay** sơ đồ ASCII `~~~text` (vòng băm) bằng flow "Ánh xạ key về node trên vòng băm" (k1..k4 + N_A/N_B/N_C, có group + cuốn vòng).

Không đụng bài tập/test/check, không xoá nội dung khác (các sơ đồ class `~~~text` khác giữ nguyên).

Nghiệm thu:
- `node --check js/data/lessons-architecture.js` → OK.
- `node scripts/validate.js lessons-architecture.js` → **không có lỗi cho file này** (mọi `~~~flow` parse qua `Diagram.parseFlow`, body ≥ 2500 ký tự, fence cân bằng).
- `node scripts/build-light-index.js` và `node scripts/validate.js` (toàn bộ) hiện **bị chặn bởi lỗi cú pháp có sẵn ở `js/data/lessons-jpa.js:4977`** (file của task khác, không thuộc T3031) → `loadSources()` ném lỗi, `index-light.js` bị báo "cũ" do sandbox thiếu bài jpa. Index chỉ lưu `id/track/order/title/level/minutes` nên chỉnh sửa body của T3031 **không** làm đổi index. Đề nghị: task sở hữu `lessons-jpa.js` sửa lỗi cú pháp rồi chạy lại `node scripts/build-light-index.js`; khi đó validate toàn bộ sẽ OK.
Reviewed-by: kilo (T3031R)
