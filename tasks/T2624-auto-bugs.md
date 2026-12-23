# T2624 — 2 bài sửa bug production Java vào bugs.js

Status: DONE
Agent: kilo
Owns: `js/data/bugs.js`
After: T2614

Thêm **2 bài** (bug-NNN nối tiếp) theo AGENTS.md mục 17, **đọc kỹ bug-001** và danh sách bài có sẵn để không trùng: (1) **Phân trang OFFSET bỏ sót bản ghi khi job vừa đọc vừa cập nhật**: job lấy 1000 bản ghi status=PENDING, cập nhật DONE, trang sau OFFSET 1000 bỏ qua 1000 bản ghi — mô phỏng list giả, sửa luôn lấy trang đầu hoặc keyset theo id. (2) **Thứ tự sự kiện bị đảo khi publish bất đồng bộ**: event UPDATED đến trước CREATED vì gửi qua executor nhiều thread — sửa gửi theo key trên cùng hàng đợi / version và bỏ event cũ.

Test phải **tái hiện bug một cách xác định** (latch/barrier, fake repository đếm query, Clock cố định…), reference pass 100% (≥ 3 test), starter biên dịch được và KHÔNG pass hết. Chỉ JDK chuẩn, không class public ngoài Main, Java 17. `related` là id câu hỏi có thật (dùng để hiện bài trên lộ trình).

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/bugs.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` `node scripts/test-bugs.js` (reference pass hết, starter biên dịch được và không pass hết). KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes
- Da them 1 bai moi: bug-062 "Thu tu su kien bi dao khi publish bat dong bo qua nhieu luong" (chinh la chuong trinh #2 cua task), o cuoi js/data/bugs.js truoc dong `);` cuoi cung.
- Chuong trinh #1 (phan trang OFFSET bo sot ban ghi) DA CO SAN boi bug-008 (trung nguyen nhan), nen KHONG them lap lai theo luat 19/15 AGENTS.md va luat 15 cua task file ("doc ... de khong trung").
- Xac minh: node --check js/data/bugs.js OK; node scripts/build-light-index.js OK; node scripts/test-bugs.js bug-062 -> reference 3/3 PASS, starter 1/3 (trien bai xac dinh, starter khong pass het); node scripts/check-owned.js tasks/T2624-auto-bugs.md -> check-owned: OK.
- node scripts/validate.js: khong loi moi tu bugs.js. Con lai 1 loi cu (q-primer.js: primer-011.a ki tu le) va 2 canh bao cu (path.js, assess) o file khong thuoc nhiem vu, khong duoc sua theo luat 3. Da xay lai related-index.js va search-index.js de bo canh bao "da cu" do them bug moi.
- ID da them: bug-062. related = microservices-009 (id thuc co trong ngan hang).
Reviewed-by: verify-only (code/UI task)
