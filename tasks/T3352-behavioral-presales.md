# T3352 — Soft skills: 6 câu tư vấn giải pháp / presales cho Senior-Lead

Status: DONE
Agent: kilo
Owns: `js/data/q-soft.js`

## Notes
Đã thêm 6 câu hỏi topic `behavioral` vào `js/data/q-soft.js`, id nối tiếp từ `behavioral-096`: `behavioral-097` (khảo sát hiện trạng, senior), `behavioral-098` (trình bày kiến trúc, senior), `behavioral-099` (ước lượng effort, senior), `behavioral-100` (tài liệu kiến trúc C4/ADR/NFR/HA-DR, lead), `behavioral-101` (đàm phán HA/DR chi phí, lead), `behavioral-102` (làm chủ mảng end-to-end STAR, lead). Mỗi câu có `**Tóm tắt:**`, các mục `###` giải thích thuật ngữ từ gốc, bảng so sánh, `### Ví dụ đời thực`, `### Trả lời mẫu khi phỏng vấn`, kết `> Senior tip:`, kèm `follow` và `tags`. Không sửa file khác.

`node --check js/data/q-soft.js` OK; `node scripts/build-light-index.js` OK; `node scripts/validate.js q-soft.js` → OK — không có lỗi. (Lỗi `~~~flow` còn lại của validate toàn repo nằm trong `lessons-*.js` do các agent khác sở hữu, không đụng theo luật 3 AGENTS.md.)

Nguồn: bài tổng hợp 16 tin tuyển dụng DevOps/Cloud Engineer trên TopCV (12/2026): K8s là "vé vào cửa"; vị trí 40–50 triệu cần K8s on-prem chuyên sâu, tư duy kiến trúc HA/DR, tư vấn/presales. App đã phủ nhiều Terraform/Argo CD/Vault/FinOps; **thiếu** K8s tự dựng (kubeadm, etcd, upgrade, CNI) và kỹ năng tư vấn giải pháp.

Thêm **6 câu hỏi** topic `behavioral` vào `js/data/q-soft.js` (id nối tiếp `behavioral-096`), level senior/lead, kỹ năng làm lương 40–50 triệu:
1. Khảo sát hệ thống hiện trạng của khách hàng trong 1–2 tuần: hỏi gì, thu thập số liệu gì, đầu ra là gì.
2. Trình bày giải pháp kiến trúc cho khách hàng/CTO không chuyên sâu: cấu trúc buổi trình bày, so sánh phương án, trả lời phản biện.
3. Ước lượng effort cho dự án migration/xây mới khi yêu cầu còn mơ hồ (WBS, range estimate, giả định, rủi ro, buffer).
4. Viết tài liệu kiến trúc (C4, ADR, NFR, HA/DR với RTO/RPO cụ thể) mà đội dev và khách hàng đều dùng được.
5. Khách hàng muốn "downtime 0, chi phí thấp nhất": đàm phán trade-off HA/DR với số liệu chi phí.
6. Làm chủ một mảng end-to-end: tự nhận việc, viết standard, mentor junior; kể bằng STAR.
Có thể dùng ~~~flow cho cấu trúc tài liệu. Grep q-soft.js và q-system-design.js trước để không trùng.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/q-soft.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → OK. KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.
Reviewed-by: kilo (T3352R)
