# T3458 — 3 câu hỏi Senior Java (remote) vào q-remote.js

Status: DONE
Agent: kilo
Owns: `js/data/q-remote.js`
After: T3392

Thêm **3 câu hỏi phỏng vấn mới** (topic: remote) vào `js/data/q-remote.js`. Id nối tiếp id lớn nhất của topic (`node scripts/qtool.js list js/data/q-remote.js`); đọc danh sách để **không trùng ý**.

Chủ đề: làm remote cho công ty nước ngoài: viết design doc bất đồng bộ để team khác múi giờ review, báo cáo tiến độ khi bị chặn bởi team khác, xử lý sự cố production lúc 2 giờ sáng giờ Việt Nam khi on-call.

> Vòng 8 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

> **Không viết thêm** về các chủ đề đã có quá nhiều bài/câu: circuit breaker, idempotency key, Semaphore, structured concurrency, Redis distributed lock, token bucket rate limit, cache stampede. Nếu ý được giao trùng các chủ đề này, chọn góc khác hẳn và ghi vào Notes.

Mỗi câu theo AGENTS.md mục 4 và 6: `**Tóm tắt:**` → cơ chế bên trong từng bước và VÌ SAO → code Java ngắn (≤ 30 dòng) có comment hoặc ~~~seq cho luồng nhiều bên → bảng trade-off / khi nào dùng → pitfall production → `### Ví dụ đời thực` có số liệu → `### Trả lời mẫu khi phỏng vấn` (150–220 từ) → `> Senior tip:`; `follow` 2–3 câu. Level: chủ yếu senior, 1 câu lead.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x và 4.x (ghi rõ phiên bản khi khác nhau), Hibernate 6/7, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/q-remote.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes

- Đã thêm 3 câu (đếm id trước/sau: HEAD 72 → hiện tại 75, không mất câu cũ): `remote-073` (senior — ADR + consensus bất đồng bộ đa múi giờ, góc sâu hơn design doc async `remote-067`), `remote-074` (senior — dependency map chủ động trước khi bị chặn, góc sâu hơn báo cáo blocked `remote-068`), `remote-075` (lead — sự cố toàn vẹn dữ liệu lúc 2 giờ sáng khi hệ thống vẫn trả HTTP 200, khác on-call downtime `remote-069`). Mỗi câu đủ cấu trúc AGENTS.md mục 6: Tóm tắt → cơ chế từng bước + thuật ngữ giải thích lần đầu → ~~~seq/~~~flow/code Java có comment → bảng trade-off → pitfall → Ví dụ đời thực có số liệu → Trả lời mẫu (175/187/157 từ) → Senior tip; follow 3 câu/câu.
- File khi tiếp quản đã có bản nháp của chính 3 id này từ lần chạy bị gián đoạn nhưng hỏng cú pháp: thiếu dấu đóng template literal ở cả 3 câu, một đoạn "Trả lời mẫu + Senior tip" bị lặp trong `remote-073`, tiêu đề `###` thụt đầu dòng, `> Senior tip:` thụt đầu dòng (thiếu cờ T), và vài chữ lạ (tiếng Trung/tiếng Nga) + lỗi chính tả. Đã sửa toàn bộ, giữ nguyên ý tốt.
- Theo luật "không viết thêm về idempotency key": bản nháp `remote-075` lấy chống trùng bằng Redis/idempotency key làm trung tâm — đã chuyển góc sang đối soát (reconciliation) + unique constraint ở DB + thứ tự áp giảm giá trước khi thu tiền; `remote-073` cũng bỏ ví dụ "cơ chế idempotency" khỏi câu hỏi.
- Kiểm chứng phần thuộc task: `node --check js/data/q-remote.js` OK; `node scripts/qtool.js list js/data/q-remote.js` báo cả 3 câu đủ cờ RST; `node scripts/validate.js` không còn lỗi nào thuộc `q-remote.js`.
- Lưu ý cho integrator: validate toàn cục hiện chưa in "OK" và `node scripts/build-light-index.js` chưa chạy được vì file của agent khác trong cùng worktree đang hỏng cú pháp (`js/data/q-spring-data.js` — thiếu dấu đóng template literal quanh dòng 24708, kéo theo hàng loạt lỗi related ở lessons/bugs). Đây không phải file task này sở hữu nên không tự sửa (luật 3); integrator chạy lại `node scripts/build-light-index.js` rồi `node scripts/validate.js` sau khi owner của `q-spring-data.js` sửa xong. Chưa commit.
Reviewed-by: kilo (T3458R)
