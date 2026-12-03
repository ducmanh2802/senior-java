# T3189R — Fact-check nội dung mới của T3189

Status: DONE
Agent: opencode
Owns: `js/data/q-microservices.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3189 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- microservices-138: Sửa code DataLoader `newMappedDataLoader` — hàm batch load phải trả `CompletionStage<Map<K,V>>` chứ không phải `List`. Đã đổi thành `ids -> CompletableFuture.supplyAsync(() -> repo.findAllById(ids).stream().collect(Collectors.toMap(Product::getId, Function.identity())))`.
- microservices-139: Không có lỗi kỹ thuật.
- microservices-140: Không có lỗi kỹ thuật.
