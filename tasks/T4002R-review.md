# T4002R — Fact-check nội dung mới của T4002

Status: DONE
Agent: opencode
Owns: `js/data/q-frontend.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4002 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Fact-check 6 id của T4002 trong `js/data/q-frontend.js`: frontend-041, 042, 043, 047, 048, 049.
Chỉ sửa lỗi kỹ thuật nằm trong nội dung mới (đầu `git diff HEAD`); không sửa nội dung HEAD, không thêm/xoá mục.

| id | lỗi | đã sửa |
|---|---|---|
| frontend-041 | Sample nói "không import ở top-level" (sai: `useAuthStore()` được gọi, import vẫn ở đầu file) và "bundle giảm 12%" (code-split giảm bundle khởi đầu, không phải tổng bundle) | "không gọi ở top-level"; "bundle khởi đầu giảm 12%" |
| frontend-042 | Không có lỗi kiến thức | Giữ nguyên |
| frontend-043 | Sample nói seq bỏ qua response cũ "khi người dùng đang sửa form", nhưng seq tăng mỗi submit, không mỗi lần sửa form | "khi người dùng submit lại" |
| frontend-047 | Sample nói "Store là singleton app nên tôi luôn có $reset()" — setup store không tự có `$reset()`, phải tự viết | "Mỗi store tôi đều có `$reset()` (tự viết cho setup store)..." |
| frontend-048 | Không có lỗi kiến thức (code `Page<DonHang>`/`content`/`totalElements` khớp; LIMIT/OFFSET, keyset, OFFSET chậm đều đúng) | Giữ nguyên |
| frontend-049 | Không có lỗi kiến thức mới trong nội dung mới (`@Valid` trên tham số DTO + `BindingResult`, seq/idempotency, code khớp mô tả) | Giữ nguyên |

Lưu ý: tip "Bean Validation chạy mọi entry point" và mục "Ví dụ đời thực ... Bundle size giảm 12%" là nội dung HEAD (không nằm trong diff), không sửa theo luật "không sửa nội dung đã có ở HEAD"; integrator có thể xem lại riêng nếu cần.

Kiểm tra:
- `node --check js/data/q-frontend.js` → OK
- `node scripts/qtool.js check js/data/q-frontend.js` → `check: OK for q-frontend.js`
- `node scripts/validate.js` → `OK — không có lỗi.`
- `node scripts/check-owned.js tasks/T4002R-review.md` → `check-owned: OK (js/data/q-frontend.js)`
- Không chạy `build-light-index.js`: chỉ sửa nội dung answer, không thêm/xoá id; `js/data/index-light.js` chỉ chứa id/topic/level.
