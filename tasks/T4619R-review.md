# T4619R — Fact-check nội dung mới của T4619

Status: DONE
Agent: opencode
Owns: `js/data/q-english.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4619 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Reviewed new content in js/data/q-english.js (english-359, english-360, english-361, english-362, added by T4619 auto-q-english).

Kiến thức: KHÔNG có lỗi — các câu đúng kỹ thuật theo chuẩn Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x:
- english-359 (HashMap): bucket/hash, (n-1)&hash, treeify ngưỡng 8 / min capacity 64 / untreeify 6, load factor 0.75 resize, tối ưu rehash Java 8 (cùng bucket hoặc +oldCap), hợp đồng hashCode/equals, nguy hiểm key mutable, so sánh HashMap/CHM/LinkedHashMap/TreeMap — đúng.
- english-360 (architecture): câu trả lời mẫu hệ thống thanh toán, không đánh sai API/flag/phiên bản.
- english-361 (sự cố deploy): rollback trước khi điều tra, feature flag, canary/blue-green, migration backward-compatible, post-mortem không đổ lỗi — đúng.
- english-362 (hiệu năng): async-profiler/JFR, N+1 Hibernate, EntityGraph, index bao phủ, keyset pagination, cache TTL/staleness — đúng.

validate.js: file q-english.js sạch (không lỗi nào báo về file này). Chạy validate toàn bộ không đến OK do nguyên nhân KHÔNG liên quan đến file này và nằm ngoài quyền sở hữu (theo AGENTS.md §3 không được sửa file khác):
- q-java.js: lỗi cú pháp 'Unexpected identifier 'tắt'' (file của task khác).
- lessons-banking.js: lỗi cú pháp 'Unexpected identifier 'Double'' (file của task khác).
- index-light.js / related-index.js / search-index.js: đã cũ so với dữ liệu (tệp sinh tự động; build-light-index.js bị crash bởi lỗi cú pháp q-java.js nên không tái sinh được).
Các lỗi trên thuộc về tác giả các file gốc; không thể khôi phục validate OK mà không sửa file ngoài quyền sở hữu, nên không động vào.

Không chỉnh văn phong, độ dài, bố cục và không thêm nội dung (theo yêu cầu task).
