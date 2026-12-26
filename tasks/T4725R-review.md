# T4725R — Fact-check nội dung mới của T4725

Status: DONE
Agent: opencode
Owns: `js/data/lessons-frontend.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4725 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Da review 2 bai hoc moi (lesson-frontend-009 order 9 senior, lesson-frontend-010 order 10 mid) trong js/data/lessons-frontend.js (file duy nhat sua).
Loi sua (theo id):
- lesson-frontend-009 (body, muc Cache HTTP/ETag/CDN): sua tu "cabecera Cache-Control: max-age=3600" (tu Tay Ban Nha luan vao noi dung tieng Viet) thanh "header {{Cache-Control}}: max-age=3600". Con noi dung (LCP/INP/CLS nguong, TTFB, ETag/If-None-Match/304, CDN+Brotli+hash, SSR vs CSR, Next.js Server Component, Lighthouse lab vs RUM field, p75; Intl/locale, plural one/other/6 dang tieng Arab, a11y label/focus/ARIA, do tuong phan 4,5:1/3:1, ~~~flow hop le) da kiem tra: dung ky thuat, khong backtick, khong ${, markup hop luo (~~~flow da chay Diagram.parseFlow).
- lesson-frontend-010: khong co loi ky thuat.
Kiem tra: node --check lessons-frontend.js OK; validate.js khong bao loi lien quan den lessons-frontend.js / lesson-frontend-009 / lesson-frontend-010 (cac LỖI con lai o validate.js thuoc q-dataeng.js, q-autotest.js cu - khong cung file, khong sua); test-lessons.js lesson-frontend-009 (9/9) va lesson-frontend-010 (10/10) chay 3 lan deu OK; check-owned.js tasks/T4725R-review.md -> check-owned: OK.
Lưu ý: build-light-index.js khong chay duoc do loi cu syntax cu q-autotest.js:3376 (backtick trong template literal, file khong cung minh, khong sua theo luat 3 AGENTS.md) nen index-light.js con trang thai "da cu" - dieu kien cu truoc, khong do thay doi cu minh.
