# T4126 — 10 câu trắc nghiệm (frontend) vào quiz-gaps.js

Status: DONE
Agent: kilo
Owns: `js/data/quiz-gaps.js`
After: T4092

Thêm **10 câu trắc nghiệm** vào `js/data/quiz-gaps.js` (topic `frontend`; id `qz-frontend-NNN` nối tiếp số lớn nhất của topic trong mọi file quiz: `grep -ho "qz-frontend-[0-9]*" js/data/quiz*.js | sort -V | tail -1`).

Chủ đề: Vue 3: ref vs reactive, computed vs watch, key trong v-for, lifecycle onMounted/onUnmounted, axios interceptor refresh token, CORS preflight với Spring Security, SPA fallback index.html khi deploy cùng Spring Boot. Chỉ hỏi kiến thức chắc chắn đúng; khác với các câu qz-frontend đã có.

> Vòng 12 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

> **Đã bão hoà, KHÔNG viết thêm câu về:** circuit breaker, idempotency key (cơ bản), Semaphore, structured concurrency, Redis distributed lock, token bucket rate limit (ở mức giải thích; riêng bài live-coding cài đặt thì được), cache stampede, phân trang keyset/OFFSET, bật virtual threads (spring.threads.virtual.enabled, pinning cơ bản), 4 golden signals. Nếu ý được giao trùng các chủ đề này, chọn góc khác hẳn và ghi vào Notes.

Theo AGENTS.md mục "Câu trắc nghiệm": dạng tình huống/đoạn code thật, không hỏi định nghĩa suông; khoảng 1/4 là `multi: true` (Chọn 2); đáp án đúng rải đều vị trí; `explain` giải thích vì sao đúng **và vì sao từng phương án sai** là sai.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x và 4.x (ghi rõ phiên bản khi khác nhau), Hibernate 6/7, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/quiz-gaps.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes

Đã thêm 10 câu trắc nghiệm topic `frontend` vào `js/data/quiz-gaps.js`, id nối tiếp `qz-frontend-173` đến `qz-frontend-182` (số lớn nhất trước là `qz-frontend-172`):
- qz-frontend-173 (mid): ref vs reactive — gán lại toàn bộ biến reactive mất reactivity, ref giữ qua .value.
- qz-frontend-174 (mid): computed vs watch — gọi API khi ref đổi phải dùng watch, không dùng computed.
- qz-frontend-175 (mid, multi): watch deep/immediate và đặc tính computed (Chọn 2).
- qz-frontend-176 (mid): key trong v-for — dùng chỉ số làm key gây sai state khi sắp xếp/lọc.
- qz-frontend-177 (mid): onMounted/onUnmounted — tự gỡ listener, clearInterval, abort axios khi unmount.
- qz-frontend-178 (senior): axios interceptor trên instance mặc định rò rỉ token sang CDN/domain khác; dùng axios.create instance riêng.
- qz-frontend-179 (senior): CORS preflight — Content-Type: application/json không phải simple request, kích hoạt OPTIONS.
- qz-frontend-180 (senior): CORS preflight trả về — credentials cấm wildcard origin, allow-headers phải liệt kê đầy đủ.
- qz-frontend-181 (senior): SPA fallback cùng Spring Boot — index.html không cache lâu, asset hash cache lâu, loại trừ /api/** khỏi fallback.
- qz-frontend-182 (lead, multi): Vue auto-dọn effect/watcher; listener, timer, axios phải tự dọn trong onUnmounted (Chọn 2).

2 câu multi (Chọn 2), đáp án đơn rải đều các vị trí. explain giải thích đúng và tại sao từng phương án sai, kết thúc bằng Senior tip. Không trùng câu cũ (đã đọc qz-frontend-158…172, chọn góc khác: reassignment reactive, watch deep/immediate, v-for key index, onUnmounted cleanup, axios instance scope, preflight trigger, SPA cache).
validate.js OK; check-owned OK.
Reviewed-by: kilo (T4126R)
