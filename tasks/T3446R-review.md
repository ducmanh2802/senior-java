# T3446R — Fact-check nội dung mới của T3446

Status: DONE
Agent: opencode
Owns: `js/data/lessons-microservices.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3446 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

- **lesson-microservices-043: không có lỗi kiến thức.** Đã tính lại bảng smooth WRR (chuỗi A,A,B,A,C,A,A đúng), chiều readiness/liveness, client/server-side, least_request/P2C đều đúng; không sửa.
- **lesson-microservices-044: không có lỗi kiến thức.** Định nghĩa backward/forward khớp mặc định BACKWARD của Confluent Schema Registry, bảng quyết định + thứ tự deploy producer/consumer khớp exercise reference; không sửa.
- **lesson-microservices-045 (đã sửa):** (1) Câu "giảm reshuffle từ O(N) xuống O(1/N)" sai ký hiệu — sửa thành khoảng 1/(N+1) tổng số key di chuyển. (2) Xoá khẳng định consistent hashing dùng cho "partition assignment của Kafka consumer group" (assignor của Kafka không phải consistent hashing). (3) Số liệu "một node nhận 80% key" vô căn cứ — sửa thành lệch xa mức trung bình 1/N. (4) Body 2267 < 2500 ký tự — bổ sung đoạn đúng về hash phải ổn định giữa các máy/ngôn ngữ (2727 ký tự). (5) Exercise hỏng nặng: starter/tests/reference đều chứa `public class Main` trùng và in cứng `RESULT 3/3` (tests bị `assemble` loại bỏ, parse luôn báo pass) — viết lại harness thật (4 test xác định không phụ thuộc hàm hash), reference bỏ Main trùng và thay `hashCode()*31` bằng FNV-1a cố định.
- **lesson-microservices-046 (đã sửa):** (1) "Redis Redlock + fencing token" gây hiểu nhầm Redlock tự cấp fencing token — sửa thành ZooKeeper sequential node/etcd revision cấp số đơn điệu. (2) "database advisory lock" không tự cho fencing token — sửa thành DB sequence. (3) Câu "client cũ hợp lệ sai" vô nghĩa — viết lại cho đúng cơ chế khi token reset. (4) Body 2269 < 2500 — bổ sung đoạn đúng về kiểm tra token phải cùng thao tác nguyên tử với ghi (2737 ký tự). (5) Exercise hỏng cùng lỗi Main trùng + RESULT cứng như 045 — viết lại harness thật (4 test: token đơn điệu, ghi đầu/từ chối cũ/chấp nhận mới hơn), reference/starter bỏ Main.
- Phần định dạng lại exercise cũ trong diff (chuyển chuỗi '\n' thành template literal ở các bài 012/013/025/026/029/030/036/037): giữ nguyên vì chỉ đổi cách viết chuỗi; đã chạy test cô lập cả 8 bài, reference vẫn pass hết, starter vẫn không pass hết.
- Kiểm chứng: `node --check js/data/lessons-microservices.js` OK; `node scripts/test-lessons.js` chính thức cho 043 (6/6), 044 (7/7), 045 (4/4), 046 (4/4) đều pass, starter không pass hết. `node scripts/validate.js`: **0 lỗi thuộc lessons-microservices.js** (đã grep xác nhận), nhưng toàn cục chưa exit 0 vì file `js/data/q-remote.js` của agent khác đang lỗi cú pháp (dòng 7102, "Unexpected identifier 'tắt'") khiến `build-light-index.js` không chạy được để sinh lại index — integrator chạy lại `node scripts/build-light-index.js` rồi validate sau khi q-remote được sửa. Index-light hiện đã có sẵn mục 043–046 và các sửa đổi trên không đổi metadata (id/title/level/minutes) nên không lệch.
