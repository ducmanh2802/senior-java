# T3020 — Sơ đồ kiến trúc / flowchart `~~~flow` (SVG tự vẽ) cho bài học trực quan

Status: DONE
Agent: claude
Owns: `js/core/diagram.js`, `js/core/app.js`, `css/base.css`, `scripts/validate.js`, `AGENTS.md`, `docs/DIAGRAMS.md`, `js/data/lessons-collections.js`

Người dùng muốn nội dung lộ trình trực quan như blog ByteByteGo (Alex Xu). Không được chép hình của họ (bản quyền) → tự vẽ bằng markup sơ đồ.

## Notes
- 2026-12-01 (claude): thêm loại sơ đồ `~~~flow` (kiến trúc / flowchart / data-flow) vẽ SVG tự dàn trang.
  - `js/core/diagram.js`: `Diagram.parseFlow(text)` (ném Error có số dòng), `flowSvg(d)`, `flowFigure(d)`, `flowBlock(text)`. Layout xác định: DFS phá chu trình, longest-path rank, node ảo cho cạnh vượt tầng, 8 lượt barycenter giữ thứ tự ít giao cắt nhất, node cùng group liền nhau, đặt toạ độ bằng trung bình 2 lượt đẩy trái/phải; cạnh Bézier + nhãn trên pill; cạnh quay ngược vẽ cung bên ngoài.
  - Cú pháp: `title:`, `dir: TB|LR` (mặc định TB), `id[Hộp]`, `id((Tròn))`, `id[(DB)]`, `id{Quyết định}`, `a -> b: nhãn`, `-->` nét đứt, `<->`/`<-->`, chuỗi `a -> b -> c` (không nhãn), `group Tên: a, b`. 2–16 node, ≤ 32 cạnh, ≤ 4 group, nhãn ≤ 40 ký tự.
  - `js/core/app.js`: App.md gọi `Diagram.flowBlock` cho `~~~flow`. `scripts/validate.js`: parse mọi khối `~~~flow`. `css/base.css`: class `.fl-*` chỉ dùng biến màu. Tài liệu: AGENTS.md §5 + `docs/DIAGRAMS.md`.
  - `lessons-collections.js`: lesson-001 thêm flowchart put() và sơ đồ bucket list → cây; lesson-005 thay ASCII art min-heap bằng `~~~flow`.
  - Kiểm tra: node --check OK; script Node ngoài repo render 8 sơ đồ (LR, TB, group, decision, chu trình, 12 node, 3 khối trong bài học): SVG cân thẻ, không NaN/undefined, viewBox hợp lệ, không node/pill chồng nhau, không cạnh cắt qua node, không node lạ nằm trong group. validate: không có lỗi mới từ file của task này.
  - CHƯA chạy được `node scripts/build-light-index.js`: đang hỏng vì q-system-design.js / lessons-jpa.js (agent khác đang sửa dở). Integrator chạy lại sau khi các file đó lành.
  - Chưa xem trên trình duyệt (luật cấm) → integrator kiểm tra UI 360px + dark mode, file mẫu trong scratchpad của phiên.
