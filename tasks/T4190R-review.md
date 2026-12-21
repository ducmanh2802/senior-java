# T4190R — Fact-check nội dung mới của T4190

Status: DONE
Agent: kilo
Owns: `js/data/sd-problems.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4190 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Đã review nội dung mới của T4190 (`sd-144`, `sd-145` — 352 dòng mới so với HEAD). Chỉ sửa lỗi kỹ thuật/số liệu/ngôn ngữ, không thêm/xoá mục, không đổi bố cục.

- **sd-144** — sai số liệu: `10.000 × 365 × 5 × 2 KB` tính ra ~36,5 GB, không phải 36,5 TB. Đã sửa 3 chỗ: guide `Estimation`, rubric "Ước lượng đúng", và bảng `### Ước lượng` (~36,5 GB). Sửa `related: ['sd-102']` (form builder) → `['sd-124']` (đề chấm điểm tín dụng phù hợp).
- **sd-145** — xóa sai số liệu/ngữ: `≈ 432 triệu đơn/ngày (nếu chạy nhiều ngày)` → `≈ 432 triệu đơn/ngày` (phép tính 5.000 × 86.400 là theo ngày, không phải "nhiều ngày"). Sửa câu thiếu dấu hoàn toàn trong `### Kênh livestream và deal` ("Mỗi deal co mot phien ban…" → có dấu đầy đủ). Sửa thuật ngữ sai: "khóa vui vẻ (optimistic lock)" → "khóa lạc quan (optimistic lock)".
- Kiểm tra thêm: các phép tính còn lại (0,12 đơn/giây, 50 đơn/giây, 100 KB/giây, 500 MB Redis, 2,5 MB/giây, 50 MB giỏ, 432 triệu đơn/ngày) đều đúng; API/data model/schema khớp; không có backtick `${` hay ký tự Trung/Nhật/Hàn trong dòng mới (check-owned xác nhận).
- `node scripts/check-owned.js tasks/T4190R-review.md` → `check-owned: OK (js/data/sd-problems.js)`.
- `node scripts/validate.js`: không có lỗi nào ghi `js/data/sd-problems.js`; còn 5 lỗi pre-existing ở `lessons-jvm.js` / `lessons-jvm.js.org` (file không thuộc task này, do agent khác đang sửa) — không sửa vì không sở hữu. `index-light.js` đã rebuild bằng `node scripts/build-light-index.js` và hết cảnh báo "đã cũ".
- Không commit, không checkout/reset/stash, không kill process, không mở browser, không npm install.
