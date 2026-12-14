# T3682R — Fact-check nội dung mới của T3682

Status: DONE
Agent: opencode
Owns: `js/data/q-microservices.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3682 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

- Đã fact-check toàn bộ nội dung mới của T3682 trong `js/data/q-microservices.js` (8 câu thêm vào mục "Trả lời mẫu khi phỏng vấn" của microservices-013..020, đối chiếu với thân bài của từng câu).
- microservices-013: sửa 1 lỗi kỹ thuật — câu mới đặt "alert trước 30 ngày khi cert sắp hết hạn" mâu thuẫn với thân bài (cert workload ngắn hạn, vài giờ; Istio mặc định 24 giờ, tự rotate) nên ngưỡng 30 ngày vô nghĩa. Đã đổi thành "đặt alert khi cert chỉ còn một phần nhỏ thời gian sống" (ngưỡng tương đối theo TTL, đúng cho cả cert ngắn hạn lẫn dài hạn). Phần còn lại của câu (diễn tập rotation mỗi quý) giữ nguyên vì đúng và khớp Senior tip.
- microservices-014..020: không có lỗi kiến thức — các câu mới (Sunset/Deprecation header; giữ CQRS-lite khi chưa có nhu cầu audit thật; kiểm migration trên bản sao production + đo lock; đưa xóa code cũ vào Definition of Done; quét gitleaks trong CI + chặn actuator env; theo dõi rebalance rate sau deploy; theo dõi lag topic retry + alert số message DLT) đều đúng kỹ thuật và nhất quán với thân bài/tip của từng câu; không có API/flag bịa, không có ký tự nước ngoài lẫn vào, không có lỗi markup.
- Không sửa nội dung đã có ở HEAD, không thêm/xóa mục, không chỉnh văn phong.
- Kiểm tra: `node --check js/data/q-microservices.js` OK; `node scripts/validate.js` → OK ("OK — không có lỗi.", chỉ còn cảnh báo cũ về related/search-index và path của file khác); `node scripts/check-owned.js tasks/T3682R-review.md` → `check-owned: OK`. File này là câu hỏi tự luận, không phải bài học nên không áp dụng `test-lessons.js`.
