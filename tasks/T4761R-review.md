# T4761R — Fact-check nội dung mới của T4761

Status: DONE
Agent: opencode
Owns: `js/data/q-aws.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4761 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Đã fact-check 3 câu mới của T4761 trong `js/data/q-aws.js`; không sửa nội dung ở HEAD, không thêm/xoá câu.

- aws-175: sửa "SDK retry/fallback" thành "retry cùng endpoint, không tự chuyển public"; sửa lý do AZ/route (endpoint một AZ vẫn qua VPC local route nhưng cross-AZ, không phải "route không có"); sửa số liệu ví dụ để khớp (500 task, ~4,3M request, ~21,6GB, NAT ~970 USD, endpoint ~238 USD, tiết kiệm ~730 USD); sửa Senior tip (không cần xóa route NAT, chỉ cần DNS/SG/policy đúng); sửa comment `nslookup` "public 52.x" thành "public IP".
- aws-176: thay "optimized writes ~30s" bằng Multi-AZ DB instance 60–120s so với Multi-AZ DB cluster <35s (phụ thuộc replica lag); sửa mô tả RDS Proxy (điều hướng sang DB mới, giữ connection idle, giảm ~66%, transaction đang chạy vẫn phải retry) thay vì "tự chuyển sang standby"; sửa ví dụ thời lượng cho khớp (direct ~75–130s, RDS Proxy ~25–40s); thay `-Dsun.net.inetaddr.ttl` bằng `-Dnetworkaddress.cache.ttl` và ghi rõ phải set trước lần resolve đầu.
- aws-177: chỉ làm mặc định "CPU/mem < 40% → giảm size" thành "ổn định < 40% và không spike → xem xét giảm size"; không có lỗi kiến thức khác.
Chạy `node scripts/validate.js` → OK, `node scripts/check-owned.js tasks/T4761R-review.md` → OK, `node --check js/data/q-aws.js` → pass. Không commit. Không phải bài học nên không chạy `test-lessons.js`.
