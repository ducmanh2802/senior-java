# T3081 — 4 câu tình huống Supply Chain / Retail / WMS cho Tech Lead & Backend

Status: DONE
Agent: kilo
Owns: `js/data/q-scenario.js`


JD Tech Lead / Backend (12/2026, upto 3.600$) yêu cầu kinh nghiệm dự án Supply Chain, Retail hoặc WMS; microservices, Kafka/RabbitMQ, tích hợp hệ thống doanh nghiệp. Ngân hàng đã có đề SD "Quản lý kho và giao hàng chặng cuối" (giữ hàng, nhiều kho) — đọc `js/data/sd-problems.js` và các câu có chữ kho/inventory trong js/data/q-*.js để **không trùng ý**.

Thêm **4 câu** vào `js/data/q-scenario.js` (topic `scenario`, id nối tiếp `scenario-NNN` lớn nhất):
1. (senior) Tích hợp ERP/đối tác trong chuỗi cung ứng: nhận đơn và ASN (Advance Shipping Notice) từ nhiều nhà cung cấp qua file/EDI/API, dữ liệu bẩn và trùng, đối soát số lượng nhận thực tế vs ASN, idempotency, anti-corruption layer, retry/DLQ.
2. (senior) Kafka hay RabbitMQ cho hệ thống WMS: lệnh nhặt hàng (pick task) cần phân phối cho thiết bị cầm tay theo khu vực với ưu tiên và TTL vs luồng sự kiện tồn kho cần replay/audit — khi nào chọn cái nào, dùng cả hai thế nào; ordering theo SKU/location.
3. (lead) Đồng bộ tồn kho giữa POS cửa hàng, website và kho trung tâm (omnichannel retail): nguồn sự thật, event sourcing vs snapshot, độ trễ chấp nhận được, safety stock để tránh bán vượt, xử lý cửa hàng mất mạng (offline-first POS) rồi đồng bộ lại.
4. (lead) Vai trò Tech Lead trong dự án WMS cho khách nước ngoài: chuyển yêu cầu nghiệp vụ (wave picking, FIFO/FEFO theo hạn dùng, cycle count) thành thiết kế; đặt coding standard và review; trao đổi tiếng Anh với khách khi yêu cầu mơ hồ — kèm mẫu câu tiếng Anh ngắn trong phần trả lời mẫu.
Mỗi câu theo AGENTS.md mục 6 (`~~~seq` hoặc `~~~flow` cho luồng nhiều bên — xem docs/DIAGRAMS.md; `### Ví dụ đời thực` có số liệu; `### Trả lời mẫu khi phỏng vấn`; `> Senior tip:`; `follow` 2–3 câu). Thuật ngữ nghiệp vụ kho phải đúng (ASN, GRN, SKU, FEFO, wave/batch/zone picking, cycle count).

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `;` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/q-scenario.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes

Đã thêm 4 câu vào js/data/q-scenario.js: scenario-200 (senior, ERP/ASN tích hợp + ACL + DLQ), scenario-201 (senior, Kafka vs RabbitMQ WMS), scenario-202 (lead, omnichannel tồn kho POS/website/kho trung tâm), scenario-203 (lead, Tech Lead WMS khách nước ngoài: wave/FIFO-FEFO/cycle count + coding standard + giao tiếp tiếng Anh). validate.js OK, index-light.js đã rebuild.
Reviewed-by: kilo (T3081R)
