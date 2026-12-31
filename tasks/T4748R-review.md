# T4748R — Fact-check nội dung mới của T4748

Status: DONE
Agent: opencode
Owns: `js/data/q-devops.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4748 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

- Đã fact-check 3 câu mới của T4748 (`devops-314`, `devops-315`, `devops-316`) trong `js/data/q-devops.js`; không sửa nội dung cũ ở HEAD.
- `devops-314`: `kubectl rollout status --timeout=8m` ngắn hơn `progressDeadlineSeconds` mặc định 600 giây nên khi timeout sẽ không khớp thông điệp `ProgressDeadlineExceeded` (và trái với lỗi hay gặp "timeout phải lớn hơn progressDeadlineSeconds"). Sửa thành `--timeout=12m` ở bước 2 và sơ đồ `~~~seq` ("chờ tối đa 12 phút").
- `devops-315`: sửa mâu thuẫn nội bộ — traffic share lệch được vừa liệt kê là tín hiệu cứng/ROLLBACK vừa là HOLD. Bỏ khỏi danh sách tín hiệu cứng, bullet ROLLBACK và câu trả lời mẫu (giữ HOLD/điều tra như mục "Tách đúng metric" và bullet HOLD). Bổ sung điều kiện "vượt/vượt baseline cùng lúc có ý nghĩa thống kê" cho ROLLBACK/PROMOTE để khớp ví dụ bug 0,9%. Sửa số liệu ví dụ: 30 RPS synthetic → 20 RPS synthetic (canary nhận ~5% theo tỉ lệ chia traffic) để 18 phút ≈ 2.200 request (0,91%, 20 lỗi) khớp phép tính, và ghi rõ 0,91% thấp hơn ngưỡng 1% nhưng cao hơn baseline 0,2% có ý nghĩa thống kê.
- `devops-316`: sửa lỗi chính tả "cấn che" → "cần che", "nhạt cảm" → "nhạy cảm"; không thấy lỗi kiến thức/API nào khác.
- Kiểm tra: `node --check js/data/q-devops.js` OK; `node scripts/build-light-index.js` OK; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4748R-review.md` → `check-owned: OK`.
