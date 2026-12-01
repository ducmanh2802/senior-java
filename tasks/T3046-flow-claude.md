# T3046 — Vẽ sơ đồ `~~~flow` trực quan cho bài học track claude

Status: DONE
Agent: kilo
Owns: `js/data/lessons-claude.js`

Người dùng muốn bài học trực quan như blog ByteByteGo. Đã có markup sơ đồ `~~~flow` (hộp + mũi tên, database, rẽ nhánh, nhóm) — **đọc kỹ `docs/DIAGRAMS.md`** và xem mẫu trong `js/data/lessons-collections.js` (lesson-collections-001, -005).

## Việc cần làm
Trong `js/data/lessons-claude.js`, chọn **5–8 bài** có kiến trúc / luồng xử lý / quyết định khó hình dung bằng chữ, mỗi bài thêm **1–2 sơ đồ `~~~flow`** vào `body` ngay sau đoạn giải thích liên quan:
- Ưu tiên **thay sơ đồ ASCII** (`~~~text` vẽ bằng ký tự) bằng `~~~flow`; giữ một câu dẫn trước sơ đồ.
- Luồng nhiều bên theo thời gian (request/response) thì dùng `~~~seq` (đã có), không phải `~~~flow`.
- Tự vẽ theo nội dung bài; **không chép hình từ blog khác**.
- `dir: TB` mặc định, ≤ 12 node, nhãn ngắn (≤ 40 ký tự), có `title:`.
- Chỉ sửa phần body liên quan (thêm sơ đồ / thay ASCII); **không** xoá hay viết lại nội dung khác, không sửa bài tập/test.

## Luật
- Đọc AGENTS.md (mục 5, 12). Không backtick, không `${` trong template literal. Chỉ sửa `js/data/lessons-claude.js`.
- Nghiệm thu: `node --check js/data/lessons-claude.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` (validator parse mọi `~~~flow`; lỗi cú pháp sơ đồ phải sửa). KHÔNG commit.
- Xong: `Status: DONE`, Notes ghi id bài + số sơ đồ đã thêm/thay.

## Notes

Đã thêm **7 sơ đồ `~~~flow`** vào 6 bài (mỗi bài 1 sơ đồ, riêng bài 003 có 2), đặt ngay sau đoạn giải thích liên quan, kèm một câu dẫn trước mỗi sơ đồ. Không xoá/viết lại nội dung khác, không sửa bài tập/test.

- `lesson-claude-001`: 1 flow — cây quyết định vòng lặp agent rẽ nhánh theo `stop_reason` (end_turn / tool_use / pause_turn / max_tokens + trần max_steps).
- `lesson-claude-002`: 1 flow — cây quyết định retry (retryable? → retry-after? → backoff+jitter → ngân sách → ngủ/bỏ cuộc).
- `lesson-claude-003`: 2 flow — (a) cắt lịch sử theo đơn vị, không tách cặp tool_use/tool_result; (b) prompt caching: prefix tools→system→messages + breakpoint cache_control, khớp cache thì đọc 0.1x / không thì ghi 1.25x.
- `lesson-claude-006`: 1 flow — vòng lặp plan → delegate → aggregate, xử lý task_result lỗi và điểm dừng khi hàng đợi trống.
- `lesson-claude-007`: 1 flow — gate xác nhận trước side effect (DENY / RUN / WAIT) + idempotency key.
- `lesson-claude-008`: 1 flow — kiến trúc MCP host–client–server, 2 transport stdio (cục bộ) và streamable HTTP (từ xa), có group.

Nghiệm thu file sở hữu: `node --check js/data/lessons-claude.js` → OK. `node scripts/validate.js` báo **0 lỗi** cho `lessons-claude.js` (không có lỗi cú pháp/`~~~flow`/backtick/`{{ }}` nào ở file này).

LƯU Ý (không thuộc quyền sở hữu, không tự sửa theo luật 3): `node scripts/validate.js` chưa in `OK — không có lỗi.` vì một file của task khác đang lỗi cú pháp — `js/data/q-concurrency-jvm.js` (dòng ~15412: có backtick lạ quanh chữ `private` làm vỡ template literal). File này do agent khác đang sửa dở; nó cũng khiến `scripts/build-light-index.js` dừng và `js/data/index-light.js` bị coi là cũ. Khi file kia được sửa, chạy lại `node scripts/build-light-index.js` rồi `node scripts/validate.js` sẽ ra OK. Không có đề xuất sửa file core/view nào khác.
Reviewed-by: kilo (T3046R)
