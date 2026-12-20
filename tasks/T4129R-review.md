# T4129R — Fact-check nội dung mới của T4129

Status: DONE
Agent: opencode
Owns: `js/data/q-security.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4129 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Fact-check nội dung mới T4129 trong `js/data/q-security.js` (diff HEAD: 5 hunk, KHÔNG thêm/xoá question object). Kiểm từng id:

- **security-007 §7**: xoá dòng `### Trả lời mẫu khi phỏng vấn` trùng + đoạn trả lời rút gọn; còn 1 header `### 7.` + đáp án dài + `> Senior tip:`. Không lỗi kiến thức/markup.
- **security-148 §8**: như trên (xoá header trùng + đoạn rút gọn). Không lỗi.
- **security-149 §8**: như trên. Không lỗi.
- **security-151**: thêm đoạn plain "Luôn đăng ký ít nhất 2 passkey (điện thoại + máy tính) và mã khôi phục... hai lớp cùng cần, không thay thế lẫn nhau." — đúng kỹ thuật (FIDO2/WebAuthn passkey + RBA), không số liệu/API bịa, không backtick/`${`/ký tự nước ngoài. Không lỗi.
- **security-152**: thêm đoạn plain "Correlation ID xuyên suốt từ API Gateway... detector chết âm thầm nguy hiểm hơn không có detector." — đúng, khớp nội dung section. Không lỗi.

KẾT: **không có lỗi** trong nội dung mới.

Kiểm chứng: `node --check js/data/q-security.js` OK; `node scripts/check-owned.js tasks/T4129R-review.md` → OK; security topic 0 lỗi validate; đoạn mới không có backtick/`${`/ký tự Trung/Nhật/Hàn/Khmer. Không có question object mới trong diff nên không cần rebuild index-light.

LƯU Ý validate full-repo hiện KHÔNG green chỉ do `js/data/lessons-jvm.js` (lesson-jvm-052: `{{` khớp/không khớp, ký tự Hàn "이유는", nested braces). File này KHÔNG thuộc task tôi (T4173-auto-lessons-jvm, thay đổi uncommitted). `bash scripts/verify-staged.sh HEAD` → OK (content-only): lỗi đó không có ở HEAD, không do file tôi. Theo luật 3 tôi không sửa file khác. Đề xuất integrator/agent T4173 xử lý lesson-jvm-052 rồi chạy lại validate.

> Integrator: review này bao gồm cả nội dung mới của T4141 (cùng file, cùng diff HEAD).
