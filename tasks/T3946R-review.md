# T3946R — Fact-check nội dung mới của T3946

Status: DONE
Agent: opencode
Owns: `js/data/sd-problems.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3946 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Lỗi đã sửa (chỉ nội dung mới thêm của T3946, ids sd-124, sd-125; nội dung ở HEAD không chạm):

sd-124 (fintech chấm điểm tín dụng):
- prompt: "bảo presentan" (từ không tồn tại / lạ) → "bảo đảm" (vay không cần tài sản đảm bảo).
- Requirements guide: "modèle" (dấu tiếng Pháp lạ) → "model".
- High-level design guide: "decisione" (từ Ý) → "quyết định".
- Estimation + section 9: "deduction" (sai thuật ngữ ML) → "inference" (2 chỗ).

sd-125 (ecommerce livestream):
- Estimation guide + bảng: "băng thông 200 GB/giây" sai đơn vị (100.000 x 2 Mbps = 200 Gbps ≈ 25 GB/s) → "200 Gbps (~25 GB/giây)" (2 chỗ).
- Estimation guide + bảng: chat "8.300 tin/giây" sai tính (10% x 100.000 x 5 / 60 ≈ 833) → "~833 tin/giây" (2 chỗ).
- Estimation guide + bảng + yêu cầu spike: "1.000 đơn/5 giây = 200 đơn/giây" sai tính (5% x 100.000 = 5.000 đơn / 5s = 1.000 đơn/giây) → "5.000 đơn/5 giây = 1.000 đơn/giây spike", spike ≈ 1.000 đơn/giây (3 chỗ).
- Lỗi cách viết/ràng cách: "vàgiải" → "và giải" (5 chỗ), "->giải" → "-> giải" (1 chỗ), "CANCELLED,giải" → "CANCELLED, giải" (2 chỗ).

Không chỉnh văn phong, độ dài, bố cục; không thêm/xoá mục; không sửa nội dung đã có ở HEAD.
node scripts/validate.js → OK. node scripts/build-light-index.js đã chạy. check-owned: OK.
