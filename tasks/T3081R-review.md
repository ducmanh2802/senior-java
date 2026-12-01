# T3081R — Fact-check nội dung mới của T3081

Status: DONE
Agent: opencode
Owns: `js/data/q-scenario.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3081 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Đã fact-check 4 câu mới (scenario-200..203). Nội dung kỹ thuật ĐÚNG, không sửa (ACL/anti-corruption layer, dedup theo đơn+kênh, ASN tolerance, Kafka vs RabbitMQ, event sourcing vs snapshot, safety stock, POS offline-first, wave picking/FIFO-FEFO/cycle count, coding standard/code review). Chỉ sửa lỗi chữ nước ngoài lẫn vào + typo:

- scenario-200: "không.accept" -> "không accept" (thừa dấu chấm); "tràn vào_core" -> "tràn vào core" (thừa gạch dưới); "uno đơn bị mất" -> "một đơn bị mất" (uno là tiếng Tây Ban Nha); "đối sản" -> "đối soát" (sai chính tả); "Rapor chênh lệch" -> "Báo cáo chênh lệch" (Rapor là tiếng nước ngoài).
- scenario-201: "không nhặt kĩật" -> "không nhặt kịp"; "không làm tai lệnh cũ" -> "không làm rối lệnh cũ"; "không practical" -> "không thực tế"; "commandes tồn kho" -> "lệnh tồn kho" (tiếng Pháp); "service đọt" -> "service đọc"; "Kafka respectively" -> "Kafka tương ứng"; "nhatch" -> "nhặt" (nhiều chỗ).
- scenario-202: "tùy Geschäft" -> "tùy trường hợp" (tiếng Đức); "cập nhật vàBroadcast lại" -> "cập nhật và phát lại sự kiện"; "particulièrement" -> "đặc biệt" (tiếng Pháp).
- scenario-203: "tránh nods" -> "tránh gật đầu"; "clase" -> "lớp" (tiếng Tây Ban Nha); "Không nods" -> "Không gật đầu"; "ít retrab" -> "ít làm lại"; "tôi không nods" -> "tôi không gật đầu".

Nghiệm thu: `node --check js/data/q-scenario.js` OK. `node scripts/validate.js` KHÔNG còn lỗi nào ở q-scenario.js; 2 lỗi còn lại thuộc `js/data/q-concurrency-jvm.js` (concurrency-109.refs url, concurrency-110.a inline code lồng ngoặc) — là file của task T3063 đang được agent khác sửa dở (working tree, chưa commit), KHÔNG thuộc quyền sở hữu của T3081R nên không tự sửa (AGENTS.md luật 3). Khi T3063 hoàn tất, validate sẽ OK toàn bộ.
