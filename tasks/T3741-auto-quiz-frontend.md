# T3741 — 10 câu trắc nghiệm (frontend) vào quiz-gaps.js

Status: DONE
Agent: kilo
Owns: `js/data/quiz-gaps.js`
After: T3706

Thêm **10 câu trắc nghiệm** vào `js/data/quiz-gaps.js` (topic `frontend`; id `qz-frontend-NNN` nối tiếp số lớn nhất của topic trong mọi file quiz: `grep -ho "qz-frontend-[0-9]*" js/data/quiz*.js | sort -V | tail -1`).

Chủ đề: Vue 3: ref vs reactive, computed vs watch, key trong v-for, lifecycle onMounted/onUnmounted, axios interceptor refresh token, CORS preflight với Spring Security, SPA fallback index.html khi deploy cùng Spring Boot. Chỉ hỏi kiến thức chắc chắn đúng; khác với các câu qz-frontend đã có.

> Vòng 9 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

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

- Đã thêm 10 câu `qz-frontend-143` → `qz-frontend-152` vào `js/data/quiz-gaps.js` (topic `frontend`; ids nối tiếp max cũ 142; 2 câu multi 144/147; đáp án rải đều). Vì vòng này các ý cơ bản (reactive gán lại object, computed side-effect, key=index, timer không clearInterval, refresh loop/queue, CORS wildcard/preflight 403, SPA fallback 404/API-404) đã có ở qz-frontend-133..142 và nhiều vòng trước, chọn góc sâu/chưa có: 143 Date trong reactive (markRaw/shallowRef), 144 ref unwrap lồng trong object thường vs reactive, 145 watchEffect chỉ theo dõi reactive được đọc ở lần chạy gần nhất (theo dõi động theo nhánh), 146 computed lazy chỉ tính khi được đọc, 147 key null trùng cho dòng chưa lưu server (khóa tạm UUID), 148 removeEventListener sai tham chiếu hàm, 149 header Authorization cố định lúc axios.create (stale token → request interceptor), 150 CORS chỉ chặn đọc response: preflight qua thì request đã xử lý, response thiếu header che lỗi thật và retry tạo đơn trùng, 151 SPA dưới context-path /portal với asset tuyệt đối (base build + router), 152 Vue 3 v-if ưu tiên hơn v-for trên cùng phần tử khi migrate từ Vue 2.
- Kiểm tra: `node --check js/data/quiz-gaps.js` OK; `node scripts/check-owned.js tasks/T3741-auto-quiz-frontend.md` → `check-owned: OK`. Lọc validate theo 10 id mới: không còn lỗi. `node scripts/build-light-index.js` và `node scripts/validate.js` toàn cục vẫn báo lỗi/index-light cũ do file ngoài phạm vi sở hữu đang hỏng sẵn trong worktree dùng chung (`js/data/q-devops.js` ReferenceError `actuator is not defined`, ký tự lạ và related trỏ sai ở lessons-devops/path) — không thuộc file task này sở hữu, không được tự sửa theo luật 3; integrator chạy lại build-light-index sau khi các lỗi đó được xử lý.
Reviewed-by: kilo (T3741R)
