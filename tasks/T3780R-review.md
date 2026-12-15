# T3780R — Fact-check nội dung mới của T3780

Status: DONE
Agent: opencode
Owns: `js/data/q-java.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3780 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Lỗi đã sửa (theo từng id):
- collections-071: ví dụ code sẽ không biên dịch (ghi đè removeEldestEntry trên class không kế thừa LinkedHashMap) → hai class extends LinkedHashMap + constructor super(...); đệ quy vô hạn trong `Product get` gọi `get(sku)` → `super.get(sku)`; thêm record Product làm stub; sửa chữ "KHÔNH" → "KHÔNG".
- collections-072: topK() lấy min-heap theo thứ tự poll nhỏ-trước và dừng khi đủ k → trả kết quả sai (không phải top-K lớn nhất); đổi thành drain toàn bộ heap, lọc stale bằng BigDecimal.compareTo (equals nhạy với scale), sắp xếp giảm dần theo tổng tiền, tên SKU làm tie-breaker deterministic, lấy k đầu, trả lại valid vào heap.
- collections-073: không lỗi kỹ thuật.
