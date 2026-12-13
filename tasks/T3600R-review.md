# T3600R — Fact-check nội dung mới của T3600

Status: DONE
Agent: opencode
Owns: `js/data/q-java.js`, `js/data/q-banking.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3600 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Fact-check toàn bộ nội dung mới của T3600 (chỉ `js/data/q-banking.js` có diff so với HEAD: thêm banking-157–162; `js/data/q-java.js` không có thay đổi). Đã sửa trực tiếp các lỗi kiến thức sau, không thêm/xoá mục, không chỉnh văn phong:

- **banking-157**: (1) mâu thuẫn mô tả hai đường A/B — vừa nói chỉ giữ một đường hoạt động vừa nói loại trùng khi cả hai cùng gửi; sửa thành hai cách nối chủ–dự hoặc song song. (2) snapshot không phải khôi phục "sau mỗi lần mất kết nối" mà chỉ khi lỗ hổng không lấp được. (3) tăng số phân vùng Kafka không "đổi thứ tự toàn cục" (Kafka không bảo đảm thứ tự toàn cục); hậu quả đúng là đổi phân vùng của một mã, mất bảo đảm thứ tự trong mã và gây rebalance. (4) sửa câu garbled "cảnh báo stale trong phía trên ngưỡng" → "khi vượt ngưỡng".
- **banking-158**: ví dụ "500 nến ngày ... chỉ đọc phân vùng tháng hiện tại và tháng trước" là không thể (500 phiên ≈ 2 năm); sửa thành chỉ đọc các phân vùng chứa khoảng cần lấy (≈2 năm phân vùng tháng).
- **banking-159**: (1) sơ đồ flow: mũi tên giá → chỉ mục ngược sai chiều; sửa thành giá → máy tính, người xem đăng ký → chỉ mục ngược → máy tính. (2) "lô 100 khi đặt lệnh" quá tuyệt đối; bổ sung ngoại lệ phiên lô lẻ/giao dịch thoả thuận (nhất quán với banking-157).
- **banking-160**: (1) lỗi trừ hold hai lần — công thức trừ hold trong khi "tiền mặt khả dụng" theo banking-085 đã trừ hold; sửa công thức, ví dụ số (80−15=65 khả dụng, kết quả sức mua 120 triệu giữ nguyên) và câu trả lời mẫu. (2) SQL chốt chặn chỉ kiểm tra `available_cash` nhưng chú thích nói kiểm tra toàn bộ sức mua; bổ sung chú thích rằng lệnh dùng ký quỹ/tiền chờ về phải áp điều kiện trên tổng các thành phần. (3) lập luận xoá cache trước/sau commit sai và gây hiểu lầm; sửa thành xoá trước commit khiến lần đọc sau nạp lại số cũ vào cache, cập nhật cache bằng số chưa commit nguy hiểm hơn khi rollback.
- **banking-161**: (1) định nghĩa GC pause nói Java "dừng toàn bộ" vài giây — sai với GC hiện đại (G1 có pha song song); sửa thành pha dừng tạm dừng luồng ứng dụng, pha song song không dừng toàn bộ. (2) cơ chế khoá ở PostgreSQL: job báo cáo đọc khoá không chặn SELECT (MVCC); sửa thành job giữ khoá ACCESS EXCLUSIVE bằng TRUNCATE trong giao dịch dài dựng lại bảng, xung đột thật với khoá đọc của bảng giá.
- **banking-162**: (1) "từ chối nạp trùng cùng phiên" tuyệt đối sẽ chặn cả file sửa đổi dùng lại phiên; sửa thành trùng = cùng định danh + cùng dấu băm, file sửa là phiên mới thay thế phiên cũ (khớp ví dụ khớp đến muộn nạp lại). (2) phương trình vị thế lưu ký thiếu biến động sự kiện doanh nghiệp/chuyển khoản; bổ sung các thành phần này.

Đã chạy `node scripts/build-light-index.js` (sinh lại index-light theo luật 6), `node scripts/validate.js` → `OK — không có lỗi.` (còn 3 cảnh báo có sẵn không thuộc file sở hữu: path.js thiếu 5 lesson-patterns, related/search index cũ), `node scripts/check-owned.js tasks/T3600R-review.md` → `check-owned: OK`. Không có bài học nào trong diff nên không chạy test-lessons.
