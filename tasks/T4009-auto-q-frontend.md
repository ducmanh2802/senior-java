# T4009 — 3 câu hỏi Senior Java (frontend) vào q-frontend.js

Status: DONE
Agent: kilo
Owns: `js/data/q-frontend.js`
After: T4002

Thêm **3 câu hỏi phỏng vấn mới** (topic: frontend) vào `js/data/q-frontend.js`. Id nối tiếp id lớn nhất của topic (`node scripts/qtool.js list js/data/q-frontend.js`); đọc danh sách để **không trùng ý**.

Chủ đề: quản lý state Vue (Pinia) vs props/emit khi app lớn, tối ưu bảng 10.000 dòng (virtual scroll, phân trang server), xử lý form phức tạp với validate đồng bộ cả client và server (Bean Validation trả lỗi theo field).

> Vòng 11 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

> **Đã bão hoà, KHÔNG viết thêm câu về:** circuit breaker, idempotency key (cơ bản), Semaphore, structured concurrency, Redis distributed lock, token bucket rate limit (ở mức giải thích; riêng bài live-coding cài đặt thì được), cache stampede, phân trang keyset/OFFSET, bật virtual threads (spring.threads.virtual.enabled, pinning cơ bản), 4 golden signals. Nếu ý được giao trùng các chủ đề này, chọn góc khác hẳn và ghi vào Notes.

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
`node --check js/data/q-frontend.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes

Đã thêm 3 câu hỏi frontend mới (id nối tiếp frontend-049):
- `frontend-050` (senior): Cross-store sync giữa Pinia stores (cart/checkout) + optimistic update + rollback khi server lỗi. Giao diện tối ưu UX, rollback snapshot state khi 500.
- `frontend-051` (senior): Virtual scroll accessibility — role="grid", aria-rowcount, aria-rowindex, tabIndex, điều hướng bàn phím Arrow/Home/End, aria-live="polite" cho loading. Test NVDA/axe.
- `frontend-052` (lead): Form multi-step 3 bước (bảo hiểm) với cross-step validation (birthDate -> fee -> paymentMethod). Bean Validation @Valid + @AssertTrue + business rule, server trả ProblemDetail RFC 9457 map field->message. ARIA error summary, aria-invalid, aria-describedby.

Tất cả tuân thủ AGENTS.md mục 4/6: Tóm tắt, cơ chế từng bước + VÌ SAO, code/~~~seq, trade-off, pitfall, Ví dụ đời thực có số liệu, Trả lời mẫu 150–220 từ, Senior tip, follow 2–3 câu. Không trùng chủ đề vòng trước. Validate: OK. check-owned: OK.
Reviewed-by: kilo (T4009R)
