# T3963R — Fact-check nội dung mới của T3963

Status: DONE
Agent: opencode
Owns: `js/data/q-remote.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3963 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Sửa trực tiếp các lỗi kỹ thuật trong nội dung mới T3963 (js/data/q-remote.js), theo từng id:
- remote-083: typo "khôngcư"/"lao độnghợp đồng" → "không cư"/"lao động hợp đồng"; sai số liệu BHXH nhà tuyển dụng 17.5% → 21.5% (tổng 32% cả hai bên).
- remote-084: "_visible_" → "hiển thị (visible)".
- remote-085: "It job" → "IT job" (2 chỗ); ref freecodecamp.org ... personal-brand (HTTP 404) → bỏ.
- remote-086: "ke toán" → "kế toán"; refs Deel/Remote.com/NativeTeams country VN (HTTP 404) → trang EOR chung (đã kiểm tra tồn tại).
- remote-087: "triệt khai" → "triển khai"; "trẻ hơn 1 lần/tuần" → "trừ 1 lần/tuần"; "manage'équipe" → "quản lý team"; "(cuối ngày EU)" → "(sáng EU)"; ref Automattic field-guide (HTTP 404) → bỏ.
- remote-054: khôi phục lại bản HEAD (bị xoá nhầm từ lần chạy trước, không trùng câu khác, validate OK).
- index-light.js: sinh lại bằng `node scripts/build-light-index.js`.

Nghiệm thu: `node --check js/data/q-remote.js` OK; `node scripts/validate.js` → OK; `node scripts/check-links.mjs q-remote.js` → 0 link hỏng; `node scripts/check-owned.js tasks/T3963R-review.md` → OK.
