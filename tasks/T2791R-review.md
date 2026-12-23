# T2791R — Fact-check nội dung mới của T2791

Status: DONE
Agent: opencode
Owns: `js/data/lessons-architecture.js`

Fact-check toàn bộ nội dung mới trong diff vs HEAD: lesson-architecture-017 (Hexagonal thanh toán idempotent qua port xuất + adapter giả), 018 (event sourcing nhiều tài khoản, global sequence, balanceAsOf, optimistic concurrency), 019 (Hexagonal: domain ném exception nghiệp vụ, inbound adapter ánh xạ mã HTTP 201/400/404/409, OCP đổi adapter không sửa domain), 020 (event sourcing upcasting sự kiện cũ fee=0 + snapshot mỗi N sự kiện).

Không tìm thấy lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), không lỗi markup (`~~~flow`/`~~~java`/`~~~text` hợp lệ, không backtick, không `${`), không ký tự Trung/Nhật/Hàn trong phần mới. Các `related` trỏ đến id câu hỏi thật (architecture-001/016/027, core-001, design-016). Không chỉnh văn phong/độ dài/bố cục, không thêm/xoá mục, không sửa nội dung HEAD.

Chạy thành công:
- `node --check js/data/lessons-architecture.js` → OK
- `node scripts/build-light-index.js` → OK
- `node scripts/validate.js` → `OK — không có lỗi.`
- `node scripts/test-lessons.js`: 017 = 9/9, 018 = 8/8, 019 = 6/6, 020 = 6/6 (reference pass 100%; starter biên dịch được và không pass hết)
- `node scripts/check-owned.js tasks/T2791R-review.md` → `check-owned: OK`
- Không git commit.

## Notes
- lesson-architecture-017: không lỗi. Idempotency key do client gửi trong header, domain validate trước mới kiểm tra khóa, không trừ hai lần khi retry.
- lesson-architecture-018: không lỗi. Ghi sự kiện chỉ khi version khớp; balanceAsOf dừng replay ở globalSeq đã chọn; snapshot lưu balance tại seq.
- lesson-architecture-019: không lỗi. Domain chỉ ném exception, controller (adapter) mới ánh xạ thành mã HTTP; đổi repository adapter không sửa code domain.
- lesson-architecture-020: không lỗi. Upcaster bổ sung `fee=0` cho WITHDRAWAL cũ; replay bắt đầu từ snapshot, chỉ xử lý sự kiện mới hơn.
