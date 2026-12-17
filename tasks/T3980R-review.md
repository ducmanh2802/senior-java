# T3980R — Fact-check nội dung mới của T3980

Status: DONE
Agent: opencode
Owns: `js/data/q-frontend.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3980 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Đã review toàn bộ diff mới của T3980 trong `js/data/q-frontend.js` (6 hunch: frontend-021 TypeScript, frontend-022 Vite/Spring Boot deploy, frontend-023 Vitest, form validation rules, frontend-024 i18n, frontend-025 phạm vi state/Pinia).

Lỗi kỹ thuật đã sửa:
- frontend form validation (rules.step3.expiry): regex MM/YY bị bỏ thiếu dấu gạch chéo `/` (`/^(0[1-9]|1[0-2])[0-9]{2}$/` khớp "0123" thay vì "01/23`) → khôi phục `/^(0[1-9]|1[0-2])\/\d{2}$/`.

Các phần còn lại của diff (bổ sung chi tiết TypeScript generics/union/narrowing, Vite cache-busting/history fallback, Vitest mock/coverage, i18n plural CLDR/lazy load, provide/inject vs prop drilling) đã kiểm tra: đúng kỹ thuật (Java 17/21, Spring Boot 3.x, Vue 3), không có API/flag bịa, cơ chế không nói ngược, số liệu không vô căn cứ, không có lỗi markup, không có ký tự Hán/Nhật/Hàn lẫn vào. Không chỉnh văn phong, độ dài, bố cục, không thêm/xoá mục, không sửa nội dung đã có ở HEAD.

Không sửa các file khác (quy định sở hữu). Các lỗi còn lại của `validate.js` (q-remote.js, upwork related, index-light.js cũ) nằm ngoài file sở hữu, không do task này gây ra và không được touche.

node --check js/data/q-frontend.js: OK. node scripts/check-owned.js tasks/T3980R-review.md: check-owned: OK.
