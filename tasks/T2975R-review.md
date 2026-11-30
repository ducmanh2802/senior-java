# T2975R — Fact-check nội dung mới của T2975

Status: DONE
Agent: opencode
Owns: `js/data/quiz-gaps.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T2975 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Không có lỗi kiến thức. Đã fact-check 10 mục mới (qz-behavioral-040…049): thuật ngữ và cơ chế đều đúng (CVSS/WAF/SAST-DAST/secret rotation; adapter/anti-corruption layer + contract test Pact + feature flag + observability; Kafka ops phức tạp hơn RabbitMQ; Strangler Fig + canary + bounded context + API gateway + fallback; decision matrix + time-boxed POC + ADR; critical-path test + MVP + tech-debt ticket; bus factor + pair programming). Không bịa API, không mặc định sai, không nói ngược cơ chế, không lẫn chữ nước ngoài, không lỗi markup (không backtick/`${`; câu multi có "(Chọn 2)" và answer là mảng 2 index tăng dần; answer đơn 0..3, đủ 4 options). Không sửa nội dung nào.

Lưu ý validate: `node scripts/validate.js` KHÔNG báo lỗi nào cho `js/data/quiz-gaps.js` (file sở hữu). Các lỗi còn lại đều thuộc file của task khác đang chạy song song (q-java.js lỗi cú pháp, lessons-*.js, bugs.js, path.js) và `index-light.js` cũ do dữ liệu toàn repo đang bị sửa đồng thời — theo luật 3 (chỉ sửa file sở hữu) không tự sửa; `build-light-index.js` thuộc integrator và sẽ chạy sau khi các task nội dung khác hoàn tất.
