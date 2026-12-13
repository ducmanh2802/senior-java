# T3591R — Fact-check nội dung mới của T3591

Status: DONE
Agent: opencode
Owns: `js/data/q-banking.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3591 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- banking-141: ví dụ nói checksum "khác" bản gửi lại mà vẫn gọi là trùng và bỏ qua — đổi thành "giống"; sửa số liệu không nhất quán nội bộ (3 trùng + 5 lệch nhỏ + 2 lệch lớn = 10 dòng bất thường, không phải 7; tỉ lệ khớp 99,998% → 99,9995%).
- banking-142: sửa nhãn sơ đồ flow "fthat" → "that bai".
- banking-143: cụm "cộng-trước-so-sau" nói ngược cơ chế Lua (script kiểm tra rồi mới INCRBY) → "kiểm tra và cộng dồn trong cùng một bước nguyên tử"; bổ sung chú thích ánh xạ ARGV[1..3] trong script.
- banking-144: ví dụ Nợ/Có bị ngược (ghi Nợ B vì tiền vào, Có A vì tiền ra) → ghi Nợ A (tiền ra), Có B (tiền vào), đúng quy ước của chính file này.
- banking-151: không có lỗi kỹ thuật.
- banking-152: code classify đòi đủ cả ba nguồn mới nhận AMOUNT_DIFF, DUPLICATE không bao giờ được trả và mọi trường hợp còn lại rơi vào TIMING — bỏ điều kiện `n != null`, ghi rõ trùng được phát hiện ở bước dựng chỉ mục theo ref và TIMING phải đối soát bổ sung trước khi kết luận; sửa typo "lenh" → "lệnh".
- banking-153: script Lua lệch chỉ số ARGV (limit đọc từ ARGV[3] vốn là TTL, `SET hold ... EX ARGV[4]` khi chỉ có 3 ARGV) và thiếu kiểm tra khóa giữ chỗ trước khi INCRBY nên request thử lại cộng trùng hạn mức — chốt lại ARGV[1]=tiền, ARGV[2]=mã lệnh, ARGV[3]=TTL, ARGV[4..]=hạn mức theo từng KEY; thêm kiểm tra EXISTS hold trả DUPLICATE trước khi cộng; phía Java truyền đủ limits và xử lý DUPLICATE (tiếp tục xuống core cùng mã lệnh, không cộng lại).
- banking-154: "thẩm quyền giảm dần theo số tiền" nói ngược → "tăng dần"; code chốt giải ngân có logic chết (exists mới return, không exists thì find...orElseThrow luôn ném nên không bao giờ giải ngân được) đồng thời check-then-act không nguyên tử — thay bằng claim nguyên tử (UPDATE ... WHERE status='APPROVED', chỉ lần chuyển đầu tiên mới gửi lệnh).
- banking-155: `kafka.send()` là bất đồng bộ (trả Future) nên phải chờ ack (`.get()`) rồi mới markSent như prose đã nói; dedup đánh dấu intent-trước-gửi rồi coi như đã gửi làm tiến trình chết giữa chừng thành mất thông báo (trái nguyên tắc at-least-once của chính bài) → chuyển trạng thái PENDING → SENT sau khi gửi thành công và sửa đoạn giải thích tương ứng; thay cụm vô nghĩa "hết pin chờ của nhà mạng SMS" bằng "thuê bao tắt máy kéo dài, số đã bị khóa".
- banking-156: không có lỗi kỹ thuật.
- Đã chạy `node scripts/build-light-index.js` (validate báo file này cũ sau khi sửa câu hỏi); `node scripts/validate.js` → OK (còn cảnh báo path/related-index/search-index cũ không phải lỗi); `node scripts/check-owned.js tasks/T3591R-review.md` → OK.
