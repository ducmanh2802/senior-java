# T3043R — Fact-check nội dung mới của T3043

Status: DONE
Agent: opencode
Owns: `js/data/lessons-core.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3043 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Lỗi đã sửa trong `js/data/lessons-core.js` (nội dung mới của T3043):
- `### Các hàm còn lại, và phiên bản Java có chúng:, và phiên bản Java có chúng:` → heading bị lặp tail ", và phiên bản Java có chúng:"; sửa lại giữ một lần.
- Đoạn "Không dùng phép trừ để so số nguyên...bao nhiêu." bị lặp trực tiếp sau bản đầu trong phần Comparable/OrderKey; xóa đoạn lặp, giữ một bản.
- 5 khối `~~~flow` mới (snapshot defensive copy, StringBuilder grow, retry transient+cấp trần, Optional map/flatMap, HashMap vs TreeMap tra cứu) đã kiểm tra theo docs/DIAGRAMS.md: node 2–16, nhãn ≤40 ký tự, không chứa ký tự đóng, edges ≤32, không tự trỏ — hợp lệ.
- Nội dung kỹ thuật (defensive copy constructor/getter, List.copyOf, StringBuilder buffer gấp đôi, retryOn Predicate + getSuppressed, Optional.map null → empty, flatMap tránh Optional lồng, hashCode/equals vs compareTo, Integer.compare tránh tràn) đã xem xét: đúng, không cần sửa.
- Không chỉnh văn phong/độ dài/bố cục, không thêm/xoá mục, không sửa nội dung đã có ở HEAD.
node scripts/build-light-index.js → OK; node scripts/validate.js → OK — không có lỗi.; node scripts/test-lessons.js → 545/545 bài tập OK; node --check lessons-core.js → SYNTAX_OK.
