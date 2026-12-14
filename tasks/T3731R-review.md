# T3731R — Fact-check nội dung mới của T3731

Status: DONE
Agent: opencode
Owns: `js/data/q-spring-data.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3731 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

- `spring-092`: Không có lỗi kiến thức trong phần mới — khẳng định về `preStop` chạy và phải hoàn tất trước khi kubelet gửi SIGTERM, `terminationGracePeriodSeconds` phải bao gồm preStop + thời gian shutdown, và metric Hikari pending connections đều đúng.
- `spring-093`: Đã sửa câu nói readiness tự động check DB/cache/message broker. Mặc định nhóm readiness chỉ chứa `readinessState`, Boot không tự thêm indicator khác; DB chỉ được check khi đưa indicator `db` vào nhóm readiness trong cấu hình (đã ghi rõ điều kiện này, bỏ khẳng định cache/broker không có căn cứ — Boot 3 không có sẵn Kafka health indicator).
- `spring-094`: Đã sửa 2 lỗi cơ chế trong câu trả lời mẫu mới: (1) constructor binding chỉ fail-fast khi sai kiểu/conversion hỏng; giá trị thiếu bind thành null/0, chỉ bị chặn khi có `{{@Validated}}` kèm constraint (`{{@NotBlank}}`/`{{@Min}}`). (2) `{{@NestedConfigurationProperty}}` chỉ là hint cho configuration-processor sinh metadata, không tự validate; validate cascade xuống cấu hình con cần gắn `{{@Valid}}` vào trường con.
- Đã chạy `node scripts/build-light-index.js`, `node scripts/validate.js` → `OK — không có lỗi.`, `node scripts/check-owned.js tasks/T3731R-review.md` → `check-owned: OK`. Không sửa nội dung có sẵn ở HEAD, không thêm/xoá mục.
