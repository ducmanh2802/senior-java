# T4810 — security: 1 câu secret rotation + sửa nhận định spraying/stuffing

Status: TODO
Agent: kilo
Owns: `js/data/q-security.js`
After: T4747

Bối cảnh: T4747 hứa 3 câu nhưng sau review chỉ giữ `security-172` (security-173 bị bỏ vì trùng security-140). Ghi chú cũ "security-171 đã có" là sai: không có id security-171.

1. **Thêm 1 câu mới** (id tiếp theo sau id lớn nhất, xem `node scripts/qtool.js list js/data/q-security.js`): xoay vòng mật khẩu DB **không downtime** cho Spring Boot 3.x trên Kubernetes/AWS (AWS Secrets Manager rotation kiểu alternating users hoặc single user, HikariCP giữ connection cũ tới `maxLifetime`, refresh DataSource, cửa sổ hai mật khẩu cùng hợp lệ, lỗi production khi rotation chạy giữa giờ cao điểm). Trước khi viết, grep `Secrets Manager`, `rotation`, `xoay vòng` trong file; nếu đã có câu cùng góc thì chọn lỗi production khác và ghi rõ vào Notes. Level senior hoặc lead. Đúng chuẩn AGENTS.md §6.
2. **Sửa câu có dòng** `- **Correlation**: cùng username bị thử từ nhiều IP → password spraying; cùng IP thử nhiều username → credential stuffing.` (khoảng dòng 6489, mục "### 5. Phát hiện tấn công phân tán"). Nhận định này sai/ngược: password spraying = **ít mật khẩu phổ biến thử trên rất nhiều username** (mỗi tài khoản chỉ vài lần để né lockout); credential stuffing = **cặp username/password lộ từ vụ khác**, thử mỗi cặp ~1 lần, thường phân tán qua nhiều IP (botnet, proxy dân dụng). Cùng username bị nhiều IP thử là brute force phân tán vào một tài khoản. Viết lại dòng đó cho đúng (dấu hiệu nhận biết của từng loại), không đổi phần khác.

Nghiệm thu: `node scripts/qtool.js check js/data/q-security.js <id mới>`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4810-fix-q-security-gap.md` → `check-owned: OK`.

## Notes
