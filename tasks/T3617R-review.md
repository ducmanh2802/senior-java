# T3617R — Fact-check nội dung mới của T3617

Status: DONE
Agent: opencode
Owns: `js/data/q-frontend.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3617 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Đã sửa các lỗi kỹ thuật trong nội dung mới của T3617 (js/data/q-frontend.js), theo từng id:

1. **frontend-001** (Lỗi hay gặp, Ví dụ đời thực): bỏ số liệu vô căn cứ "vài trăm mili-giây"; khẳng định đúng cơ chế event loop theo mô hình "task -> microtask hết -> vẽ giao diện -> macrotask tiếp theo"; sửa cách diễn đạt setTimeout (setTimeout bị hẹn chạy như macrotask, không phải microtask).
2. **frontend-006** (Ví dụ đời thực): "cộng thêm 1 vào biến dem.ref" → "cộng thêm 1 vào dem.value" (ref dùng .value trong script).
3. **frontend-006** (Senior tip): bổ sung câu sai "Không thêm thuộc tính mới sau khi reactive đã được tạo" — Vue 3 dùng Proxy nên có thể thêm/xóa thuộc tính mới vào object reactive sau khi tạo và vẫn phản ứng được (khác Vue 2 cần Vue.set); thêm lưu ý tránh destructuring/spread vì làm mất Proxy.
4. **frontend-007** (Senior tip): khẳng định trộn Options API và Composition API trong cùng một component làm code khó đọc và khó bảo trì (không phải "thường xảy ra").
5. **frontend-009** (Lỗi hay gặp, Senior tip): sửa lỗi chính tả "bị động lạn" → "không cập nhật" / "không đồng bộ"; sửa v-model nhiều thuộc tính — mỗi `v-model:<tên>` ứng với prop `<tên>` và sự kiện `update:<tên>` (bỏ hiểu lầm "qua option model").
6. **frontend-010** (Bảng Pinia vs Vuex, hàng Action): Pinia action có thể gọi API bất đồng bộ và dùng this để thay đổi state; Vuex mutation đồng bộ, action có thể bất đồng bộ và commit mutation.

Các lỗi chính tả/kiểu đã gỡ: "nội place" → "cơ chế có sẵn trong JavaScript", "biến dem.ref" → "dem.value"; câu v-model nhiều thuộc tính được viết lại đúng cho Vue 3 (`v-model:ten` ↔ prop `ten` + sự kiện `update:ten`).

Không có thay đổi về cấu trúc/id/mục nào. `node --check js/data/q-frontend.js` và `node scripts/validate.js` → OK; `node scripts/build-light-index.js` chạy (index-light không đổi). `node scripts/check-owned.js tasks/T3617R-review.md` → check-owned: OK.

> Integrator (2026-12-14): frontend-009 Senior tip sau khi rà soát ghi "qua option model" — SAI: option {{model}} là API Vue 2, đã bị bỏ ở Vue 3. Sửa thành: mỗi {{v-model:ten}} ứng với prop {{ten}} và sự kiện {{update:ten}}; từ Vue 3.4 dùng {{defineModel('ten')}}. Đồng thời kiểm lại lý do T3617 xoá "modelModifiers": {{modelModifiers}} là prop CÓ THẬT ở Vue 3 (modifier tuỳ biến của v-model), không phải API bịa.
