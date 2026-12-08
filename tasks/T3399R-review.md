# T3399R — Fact-check nội dung mới của T3399

Status: DONE
Agent: opencode
Owns: `js/data/labs-review.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3399 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

lab-review-006:
- sua `include: ping` -> `include: livenessState` trong application.yml fix (deployment + ConfigMap), giai thong Probe, binh luan review va Senior tip. Ly do: `ping` khong la health indicator co san cua Spring Boot Actuator (khong co bean dinh nghia o truong hop nay) -> neu duoc include se bo qua/bao loi, khong dam bao duoc "liveness chi kiem tra process"; `livenessState` la indicator co san phan anh ApplicationAvailability, phu hop voi quy tac "liveness chi kiem tra process, KHONG goi DB" duoc ap dung nhat khu vuc repo (lessons-devops.js, q-devops.js, q-spring-data.js…).
- sua mo ta sai cua van de minor: readinessProbe goi /actuator/health/readiness (db,db-primary) khong phai goi liveness; startupProbe goi /actuator/health/liveness co kiem tra DB -> DB ch lam startup fail lien tuc, pod khong the ready. Sua o tom tat, hint 2, bang van de, binh luan review, rubric.

lab-review-007:
- sua tom tat: bo claim sai "@Transactional(readOnly=true) tren method ghi DB" — getRemainingTickets la phuong thuc doc, @Transactional(readOnly=true) dung; 5 blocker -> 4 blocker.
- sua phuong an 1 (khuyen nghi): them `ApplicationEventPublisher eventPublisher` + lop `TicketBookedEvent extends ApplicationEvent` + publish sau `saveAndFlush`, listener nhan `TicketBookedEvent`. Cu tru nguyen lien: @TransactionalEventListener(AFTER_COMMIT) o cu ban nhan kieu `Ticket` (domain object) nhung khong co su kien nao duoc publish -> listener khong bao chay -> Kafka khong bao duoc gui, sai voi y tinh "publish sau commit".
- sua hint 2: cot DB `remaining` -> `remaining_tickets` gop voi ma code va entity.
- sua hint 1: bo claim sai ve readOnly tren method ghi.

validate.js: `labs-review.js` khong gai sinh loi moi (node --check OK, grep loi labs-review = rong). Con lai (q-system-design.js, q-sql.js, path.js, index-light.js cu…) la loi co san tai HEAD, o nhieu file KHONG thuoc nhiem vu cua task (quy luat 3 AGENTS.md) -> khong duoc sua. `bash scripts/verify-staged.sh HEAD` -> OK (content-only).
