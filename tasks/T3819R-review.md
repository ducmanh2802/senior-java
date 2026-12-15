# T3819R — Fact-check nội dung mới của T3819

Status: DONE
Agent: opencode
Owns: `js/data/q-frontend.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3819 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

- Lỗi markup (AGENTS.md muc 5): code fence không được phép (js, vue, html) chuẩn hoá sang text cho các câu: frontend-023, 024, 025, 030, 031, 032, 033, 047, 048, 049 (~26 chỗ).
- Khong tim thay loi kien thuc (API/flag bịa, mac dinh sai, co mechanisme nguoc, so lieu vo can cu) trong 44 cau cua file. Tat ca cau da doc, xem xet liem.
- Quan sat (khong can thiep): frontend-047 trung noi dung voi frontend-027 (vi tri dat state); khong xoá vi quyen "khong them/xoa mục" va ngoai pham vi review kien thuc.
- node scripts/validate.js: khong con loi thuoc q-frontend.js. Con lai (quiz-spring.js loi cu phap, index-light.js/path.js/related-index.js/search-index.js cu) la cu file khac/do integrator quan ly, da co truoc, khong sua.
- node --check js/data/q-frontend.js: OK.
