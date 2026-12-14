# T3718R — Fact-check nội dung mới của T3718

Status: DONE
Agent: opencode
Owns: `js/data/q-banking.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3718 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Fact-check nội dung MỚI của T3718 trong `js/data/q-banking.js` (banking-166, banking-167, banking-168). Chỉ sửa lỗi kiến thức/số học, không đổi văn phong hay thêm/xoá mục. Đã chạy `node --check`, `node scripts/validate.js` → OK (còn cảnh báo sẵn có: path.js thiếu 13 bài học ngoài PATH, related-index/search-index cũ — ngoài phạm vi file sở hữu), `node scripts/check-owned.js tasks/T3718R-review.md` → OK.

- **banking-166**: (1) Bỏ khẳng định sàng lọc giao dịch trong nước "thường bất đồng bộ" — lệnh tức thời không đảo ngược được phải sàng lọc TRƯỚC khi thả lệnh (kể cả trong nước nhờ danh sách lập chỉ mục trong bộ nhớ); rà soát bất đồng bộ chỉ là lớp bổ sung khi danh sách đổi. (2) Sửa bảng ngưỡng: trùng ngày sinh KHÔNG còn được xếp "chặn ngay bất kể điểm tên" và bỏ câu tuyệt đối "giấy tờ thì không trùng" — chỉ số giấy tờ cùng loại/cùng nước cấp mới là định danh rất mạnh (giữ lệnh, phát cảnh báo ưu tiên cao, Compliance xác định true match); ngày sinh trùng một mình chỉ là yếu tố tăng điểm khi tên đã khớp gần. Đồng bộ đoạn trọng số và câu follow tương ứng. (3) Ví dụ mờ NGUYEN VAN ANH vs Nguyễn Văn Ánh bỏ chữ "một chữ cái" (bỏ dấu xong hai chuỗi giống hệt). (4) "Cảnh báo giả giảm từ 312 xuống 74" → "số cảnh báo giảm" vì 312 là tổng cảnh báo (296 giả).
- **banking-167**: (1) Sửa mâu thuẫn lịch ngày làm việc: cuối tuần/ngày nghỉ không "đẩy T+1 thành T+2" (thứ Sáu → T+1 là thứ Hai theo ngày làm việc); T+2 chỉ dành cho luồng cần hai ngày làm việc. Áp dụng cả ở mục chu kỳ và phần trả lời mẫu. (2) Sửa cửa kiểm tổng: "tổng nợ bằng tổng có" không áp cho file đối tác (tổng hai chiều thường không bằng nhau, phần chênh là số ròng) — chuyển thành kiểm tổng từng chiều (gửi đi/nhận về) khớp khai báo, code đổi `declaredTotal()` + ép debit=credit thành `declaredDebitTotal()/declaredCreditTotal()`; tính cân bằng Nợ=Có chỉ áp cho bút toán sổ cái đã sinh.
- **banking-168**: (1) Ví dụ điểm lệch sửa số tiền đối tác bị lặp vô nghĩa "10.000.000 ... thành 1.000.000" thành 1.000.000. (2) Sửa số dòng/lô sai gấp đôi: 48 triệu dòng ÷ 64 lô = ~750.000 DÒNG/lô (~375.000 cặp), không phải 750.000 cặp — sửa ở cả 3 chỗ (mục chia lô, ví dụ đời thực, trả lời mẫu). (3) Sửa bộ nhớ hợp nhất: quét hợp nhất tốn thời gian tuyến tính và bộ nhớ thêm hằng số (hai con trỏ + đệm), không phải "bộ nhớ tuyến tính theo số dòng đang so"; phần tốn bộ nhớ/đĩa là giai đoạn sắp xếp. (4) Code CRC32: `bucketOf` trước đây chỉ băm accountRef, thiếu đối tác + ngày nghiệp vụ như văn bản mô tả — bổ sung hai tham số vào khoá băm, bỏ record PartitionKey thừa.
