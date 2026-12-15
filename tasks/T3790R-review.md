# T3790R — Fact-check nội dung mới của T3790

Status: DONE
Agent: opencode
Owns: `js/data/q-system-design.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3790 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Đã fact-check toàn bộ nội dung MỚI của T3790 trong `js/data/q-system-design.js` (đối chiếu `git diff HEAD`). Chỉ sửa lỗi kiến thức, không chỉnh văn phong/nội dung HEAD. `node scripts/validate.js` → `OK — không có lỗi.`

| id | Lỗi trong phần mới | Đã sửa |
|---|---|---|
| design-041 | Câu mới nói policy "chỉ truyền vào số tiền và phí vận chuyển thay vì cả đơn hàng", ngược chữ ký trong code mẫu cùng đáp án (`DiscountPolicy.apply(base, Order)`, `ShippingPolicy.shipping(Order)` đều nhận `Order`) | Viết lại đúng code mẫu: mỗi policy chỉ dựa vào số tiền cơ sở và dữ liệu của đơn hàng được truyền vào, không tự gọi DB/dịch vụ ngoài |
| design-042 | Không có lỗi kiến thức trong phần mới (giữ chữ ký public khi tách lớp, chạy lại test bất biến là nguyên lý đúng) | Không sửa |
| design-049 | Không có lỗi (chỉ bổ sung dấu tiếng Việt và chữ "không" trong follow, khớp thiết kế fallback/dedupe ở thân đáp án) | Không sửa |
| design-050 | Không có lỗi (429 kèm `Retry-After` = thời gian chờ tối thiểu và ngưỡng theo từng API key là cơ chế chuẩn) | Không sửa |
| design-051 | `releaseExpired()` cộng `incrementAvailable` vô điều kiện TRƯỚC `markReleasedIfHold`, dù comment khẳng định "chỉ cộng kho khi booking vẫn còn HOLD": booking đã thanh toán song song vẫn bị cộng kho (vé ma → oversell), hai lần chạy job trùng cũng cộng hai lần; `ReleaseEvent` cũng phát vô điều kiện | Đảo thứ tự: chuyển trạng thái có điều kiện (`... WHERE status='HOLD'`) trước, chỉ khi trả > 0 dòng mới `incrementAvailable` + ghi outbox |
| design-052 | Không có lỗi (tách đường tạo/redirect, mã hết hạn trả 404 nhất quán là đúng) | Không sửa |
| design-043 | T3790 không thay đổi id này; nội dung hiện tại không có lỗi mới | Không sửa |
| design-044 | Không có lỗi (lưu ý cần extension `btree_gist` để GiST hỗ trợ toán tử `=` cho `resource_id` kiểu int/bigint/uuid trên PostgreSQL là đúng; trả 409 kèm thông tin slot hợp lý) | Không sửa |
| design-045 | Không có lỗi (giới hạn số lỗi chi tiết lưu mỗi job, cảnh báo theo thời gian chạy của job là hợp lý) | Không sửa |
| design-046 | T3790 không thay đổi id này; không có lỗi mới | Không sửa |
