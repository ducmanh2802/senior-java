# T3836R — Fact-check nội dung mới của T3836

Status: DONE
Agent: opencode
Owns: `js/data/q-devops.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3836 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Fact-check nội dung mới của T3836 trong `js/data/q-devops.js` (devops-284/285/286); chỉ sửa lỗi kiến thức/số liệu, không chỉnh văn phong hay thêm/xoá mục:

- **devops-284**: mốc thời gian cascade tự mâu thuẫn (Redis failover 12 giây ở giây 0 nhưng "giây 22 mới có master mới", tổng 503 28 giây không suy ra được từ periodSeconds 5/failureThreshold 2) — viết lại thành gỡ ở giây 5, Redis hồi phục giây 12, probe đạt quanh giây 15, hồi phục khoảng giây 18, tổng 503 khoảng 13 giây; cập nhật số request thất bại tương ứng (400/s × 13 ≈ 5.200, thay 11.200). Sửa typo "ingest 503" → "Ingress trả 503". Đã đối chiếu: tên indicator `localWarm` đúng quy tắc bỏ hậu tố `HealthIndicator` của Spring Boot; `successThreshold` >1 cho readiness và bắt buộc =1 cho liveness/startup đúng tài liệu Kubernetes.
- **devops-285**: (1) Gọi hiện tượng là nghịch lý Simpson là sai với số liệu đã cho (tỉ trọng Android 7.x ở canary/baseline gần như nhau nên không đảo ngược xu hướng, chỉ pha loãng) — sửa thành hiệu ứng pha loãng khi gộp, ghi rõ Simpson chỉ xảy ra khi tỉ trọng khác nhau. (2) Logic promote bị viết ngược ở Tóm tắt, đoạn quy tắc và bước 2 ("đạt cả ba điều kiện gồm vượt ngưỡng + xấu hơn 3 lần mới tăng tiếp") — tách rõ: đủ mẫu là điều kiện để kết luận, chỉ promote khi KHÔNG thỏa đồng thời hai điều kiện xấu, thỏa cả hai thì rollback (đồng bộ cả câu trả lời mẫu). (3) Nhãn phân đoạn: Ingress không tự ghi metric label; sửa thành Ingress chuẩn hoá header thành segment rồi truyền xuống app gắn nhãn (khớp đoạn Micrometer kế tiếp). (4) "lớp biên dịch request" → "tầng phân tích request đầu vào".
- **devops-286**: (1) Ví dụ code đặt mặc định `timeoutSeconds = 3` mâu thuẫn với quy tắc tự đặt (thiếu khóa phải chết lúc khởi động; mặc định 3 thì thiếu khóa vẫn qua `@Min(1)`) và với kết quả "xoá khóa làm Pod từ chối khởi động" ở ví dụ đời thực — bỏ khởi tạo mặc định. (2) Bước khởi động thử bằng values-prod dùng "ConfigMap và Secret tạo từ chính file values-prod" ở môi trường thấp là phản thực hành bảo mật — sửa thành secret giả cùng cấu trúc khóa, tuyệt đối không mang secret thật xuống môi trường thấp (kể cả trong câu trả lời mẫu); ví dụ lỗi mà schema tĩnh không thấy cũng sửa thành lỗi hợp nhất nguồn cấu hình ở runtime (ví dụ cũ "3,5" dạng chữ thực ra schema kiểu số cũng bắt được). (3) Cụm từ vô nghĩa/số liệu vô căn cứ: "khóa lạ màu mỡ" → "khóa lạ nằm ngoài nhóm cấu hình"; "client thân thiện thử lại làm lưu lượng nhân đôi" → bỏ hệ số nhân đôi vô căn cứ. Đã đối chiếu: `ignoreUnknownFields` mặc định `true` trong Spring Boot 3.x/4.x (đặt `false` mới từ chối khóa lạ trong prefix) — nội dung gốc đúng điểm này.

Kiểm tra: `node --check js/data/q-devops.js` OK; `node scripts/check-owned.js tasks/T3836R-review.md` → `check-owned: OK (js/data/q-devops.js)`; `bash scripts/verify-staged.sh HEAD` → `verify: OK` (HEAD sạch). `node scripts/validate.js` toàn cục hiện còn 2 lỗi ở `q-security.js` (security-149, file của agent khác đang sửa dở trong cùng worktree, không thuộc task này sở hữu nên không đụng vào) — không có lỗi nào thuộc `q-devops.js`.

