# T4540R — Fact-check nội dung mới của T4540

Status: DONE
Agent: opencode
Owns: `js/data/q-aws.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4540 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Đã review toàn bộ nội dung MỚI của T4540 trong `js/data/q-aws.js` (git diff HEAD): 5 dòng `> Senior tip:` mới được thêm vào cuối 5 câu trả lời mẫu (DynamoDB thanh toán aws-..., RDS vs EC2, ACM/api.shop.vn, CloudTrail/Config, CloudFront).

Không có lỗi kiến thức, markup, hoặc chữ nước ngoài trong 5 Senior tip mới. Tất cả đúng chuẩn AWS (Java 17/21, Spring Boot 3.x):
- DynamoDB: thiết kế bắt đầu từ truy vấn thực tế + tần suất, tách bảng riêng merchant lớn chỉ khi scatter-gather là bottleneck thực tế. ✓
- RDS vs EC2: chỉ cài PostgreSQL trên EC2 khi cần extension RDS không hỗ trợ; RDS Multi-AZ tự sao lưu/failover. ✓
- ACM: ACM công khai cho domain Internet, ACM riêng cho domain nội bộ, không lưu private key vào image/env, kiểm tra trạng thái "Issued". ✓
- CloudTrail: bật cho tất cả khu vực (và organization), gửi log lên S3 lưu lâu, xử lý NON_COMPLIANT. ✓
- CloudFront: chỉ cache nội dung tĩnh công khai, không cache API/trang cá nhân hóa, invalidation hoặc tên file kèm phiên bản. ✓

validate.js: `js/data/q-aws.js` không có lỗi (chạy `node scripts/validate.js q-aws.js`, `node --check` OK, `check-owned: OK`). Không thể chạy toàn bộ `validate.js` đến "OK — không có lỗi" do file `js/data/q-soft.js` (của agent khác, không thuộc quyền sở hữu của task này) có lỗi cú pháp trong working tree, khiến `build-light-index.js`/`index-light.js` không thể sinh lại — đây là lỗi tồn tại trước, không do thay đổi của task này (thay đổi chỉ thêm văn bản vào đáp án hiện có, không ảnh hưởng id/topic/level nên không làm cũ index-light).