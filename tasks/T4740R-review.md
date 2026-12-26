# T4740R — Fact-check nội dung mới của T4740

Status: DONE
Agent: opencode
Owns: `js/data/labs-review.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4740 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

- Đã review phần mới của `js/data/labs-review.js` so với HEAD: `lab-review-034` (payout/TechPay: retry idempotent, 422, timeout, log, đối soát) và `lab-review-035` (UserProfileCache: HashMap/check-then-act, thiếu TTL/invalidate, CME, snapshot mutable).
- `lab-review-034`: không có lỗi kiến thức. Đã đối chiếu artifact: PAY-7781/PAY-7782 cùng PO-55120/24.500.000 VND; PO-55121 3 lần 422; 12.400/86 duplicateSuspect/42 permanentReject; timestamp timeout/retry khớp; API/flag Spring Retry, SimpleClientHttpRequestFactory, RestClient đúng.
- `lab-review-035`: không có lỗi kiến thức; sửa 1 lỗi trích dẫn trong bảng severity: `PR-8802.md:13` (dòng Why) → `PR-8802.md:10,17` (hai dòng nêu unit test 1 thread). Kiểm tra lại: code/log/số liệu khớp (900k entry/pod, 1.8GB/2GB, 180k duplicate load, 38.000 vs ~12.000 query/phút, timestamp CME/stale/restart).
- Không có ký tự Trung/Nhật/Hàn hoặc ký tự nước ngoài lẫn; không backtick/`${` trong template literal; `node --check` pass.
- Chạy `node scripts/check-owned.js tasks/T4740R-review.md` → `check-owned: OK`.
- Chạy `node scripts/validate.js` → `OK — không có lỗi.` (chỉ còn warning path.js/assess/related-index/search-index, không phải lỗi). Validator báo `index-light.js` stale nên đã chạy `node scripts/build-light-index.js` để regenerate file sinh ra (không sửa tay).
- Không git commit/push, không branch, không kill tiến trình, không mở trình duyệt, không npm install.
