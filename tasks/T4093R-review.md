# T4093R — Fact-check nội dung mới của T4093

Status: DONE
Agent: opencode
Owns: `js/data/lessons-collections.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4093 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Lỗi đã sửa (theo id):
- lesson-collections-028:
  * body: xóa lời sai "entry trả về từ floorEntry/ceilingEntry/lowerEntry/higherEntry là ảnh chụp bất biến, gọi setValue ném UnsupportedOperationException". Sai với TreeMap: entry trả về là node trực tiếp trên cây, setValue cập nhật bản trong map gốc. Đổi thành: với TreeMap entry là node trực tiếp trên cây, không phải ảnh chup; goi setValue cap nhat gia tri trong map goc; luon kiem tra null truoc getKey/getValue de tranh NullPointerException.
  * related: xoa 'collections-079' (id không tồn tại trong js/data/q-java.js → validate lỗi "related không phải id câu hỏi có thật"). Còn lại: collections-006, collections-043.
- lesson-collections-029: không có lỗi kỹ thuật (fail-fast/modCount, iterator.remove, ConcurrentHashMap weakly consistent, ví dụ và test đều đúng).

Không điều chỉnh văn phong, độ dài, bố cục; không thêm/xoá mục; không sửa nội dung đã có tại HEAD.

Trạng thái kiểm tra:
- node --check js/data/lessons-collections.js: OK.
- node scripts/validate.js js/data/lessons-collections.js: không lỗi nào tên file này.
- Test Java bài học (tiêu chí scripts/test-lessons.js): reference 028#1 pass 5/5, 029#1 pass 7/7; starter compile được nhưng không pass hết. Chạy bằng harness tương đương do test-lessons.js không load được toàn bộ group lessons trong working tree này.
- Chặn bởi lỗi tiền tồn tại (không do task này, không được sửa theo AGENTS.md quy tắc 3/5): js/data/lessons-banking.js hỏng trong working tree (SyntaxError dòng 1101, OK tại HEAD) → build-light-index.js và test-lessons.js crashes khi nạp group lessons → node scripts/validate.js đầy đủ dừng ở lỗi "index-light.js: đã cũ so với dữ liệu" (không thể sinh lại index-light.js) và check-owned.js báo 2 lỗi test Java do cùng nguyên nhân loader. Có thể tự khôi phục khi lessons-banking.js được sửa bởi chủ nhân file.
