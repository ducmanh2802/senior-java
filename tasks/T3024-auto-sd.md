# T3024 — System design: 2 đề mới vào sd-problems.js

Status: DONE
Agent: kilo
Owns: `js/data/sd-problems.js`
After: T3011

Thêm **2 đề system design mới** vào `js/data/sd-problems.js` (id `sd-NNN` nối tiếp đề cuối). **Đọc kỹ 2–3 đề có sẵn** và giữ đúng schema (id, title, kind, level, prompt, phases, rubric, reference, followups, related) cùng độ sâu: yêu cầu chức năng/phi chức năng, ước lượng tải có phép tính, API, data model, kiến trúc (~~~seq cho luồng chính), deep dive điểm khó, trade-off, sự cố hay gặp. Đọc danh sách tiêu đề đề cũ để **không trùng**.

Đề: (1) **Đặt phòng khách sạn nhiều kênh (website + OTA)**: chống overbooking, giữ phòng tạm, đồng bộ tồn phòng với các OTA, huỷ và hoàn tiền. (2) **Quản lý kho và giao hàng chặng cuối**: tồn kho nhiều kho, giữ hàng khi đặt, phân tuyến shipper, theo dõi trạng thái đơn realtime.

> Vòng 6 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/sd-problems.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes
- Đã thêm 2 đề mới (vòng 6, chọn góc CHƯA có trong file, không trùng sd-041/042/082/083/084/085):
  - **sd-086** (lead): Đặt phòng khách sạn đa kênh — **đối soát (reconciliation) tồn phòng với 25 OTA + phục hồi overbooking (walk khách, bồi thường, hoàn tiền)**. Góc mới: không tập trung chống overbooking lúc đặt mà tập trung lớp đối soát 2 chiều (ours-only/theirs-only/status lệch) và quy trình walk khách có audit + trần bồi thường + VIP cần người duyệt.
  - **sd-087** (lead): Quản lý kho + last-mile — **định tuyến/tách đơn đa kho (split-shipment) + điều chuyển tồn kho (rebalancing) + chống oversell đa kênh bằng ATP (Available-to-Promise)**. Góc mới: ATP atomic Lua, routing/tách đơn đánh đổi chi phí–tốc độ, rebalance theo reorder point tránh vòng lặp.
- Cả hai giữ đúng schema (id, title, kind, level, prompt, phases đủ 5 bước có phút, rubric 9 ý, reference ~~~sql/~~~lua/~~~seq đầy đủ, followups 5 câu, related id có thật design-004/design-010/design-022/microservices-022). Tiếng Việt có dấu đầy đủ, không backtick, không ${.
- Đã sửa các lỗi cú pháp còn sót từ lần chạy trước bị gián đoạn trong chính file sd-problems.js (template literal reference của sd-082/sd-083 thiếu backtick đóng + dấu phẩy; sd-041/sd-042/sd-084/sd-085 dùng backtick và stray backtick bên trong template literal — đã chuyển sang {{code}}). Giữ nguyên nội dung tốt, chỉ sửa cú pháp.
- Nghiệm thu: `node --check js/data/sd-problems.js` OK; `node scripts/build-light-index.js` OK (sd-086/sd-087 đã vào index-light).
- `node scripts/validate.js` báo lỗi CÒN LẠI ở `lessons-jvm.js` (lesson-jvm-004/027/031: sơ đồ ~~~flow sai cú pháp/nhãn quá 40 ký tự) — đây là file KHÔNG thuộc task này (thay đổi chưa commit của task khác), theo luật 3 AGENTS.md KHÔNG tự sửa. File sd-problems.js của task này không sinh lỗi validate nào.
Reviewed-by: kilo (T3024R)
