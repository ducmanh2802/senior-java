# T2942 — 10 câu trắc nghiệm (frontend) vào quiz-gaps.js

Status: DONE
Agent: kilo
Owns: `js/data/quiz-gaps.js`
After: T2915

Thêm **10 câu trắc nghiệm** vào `js/data/quiz-gaps.js` (topic `frontend`; id `qz-frontend-NNN` nối tiếp số lớn nhất của topic trong mọi file quiz: `grep -ho "qz-frontend-[0-9]*" js/data/quiz*.js | sort -V | tail -1`).

Chủ đề: Vue 3: ref vs reactive, computed vs watch, key trong v-for, lifecycle onMounted/onUnmounted, axios interceptor refresh token, CORS preflight với Spring Security, SPA fallback index.html khi deploy cùng Spring Boot. Chỉ hỏi kiến thức chắc chắn đúng; khác với các câu qz-frontend đã có.

> Vòng 5 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

Theo AGENTS.md mục "Câu trắc nghiệm": dạng tình huống/đoạn code thật, không hỏi định nghĩa suông; khoảng 1/4 là `multi: true` (Chọn 2); đáp án đúng rải đều vị trí; `explain` giải thích vì sao đúng **và vì sao từng phương án sai** là sai.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/quiz-gaps.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes

Đã thêm 10 câu (id nối tiếp, max cũ là qz-frontend-082):
- qz-frontend-083 (ref vs reactive): ref(object) là reactive proxy sâu, mutation lồng vẫn re-render; phân biệt shallowRef.
- qz-frontend-084 (computed vs watch): writable computed {get,set} dùng với v-model; computed read-only sẽ cảnh báo khi ghi.
- qz-frontend-085 (key v-for, multi [1,3]): key đặt trên <template v-for> khi render nhiều phần tử mỗi item.
- qz-frontend-086 (lifecycle): onMounted KHÔNG chạy khi SSR, chỉ chạy client sau hydrate; SSR dùng onServerPrefetch.
- qz-frontend-087 (axios refresh, multi [0,1]): cờ _retry chống lặp vô hạn; loại trừ request refresh khỏi interceptor.
- qz-frontend-088 (CORS): Access-Control-Max-Age cache preflight; đổi config chưa có hiệu lực tới khi hết hạn cache.
- qz-frontend-089 (SPA fallback): catch-all trả index.html cho cả asset .js gây lỗi parse/MIME; chỉ fallback cho navigation, asset trả 404.
- qz-frontend-090 (lifecycle/composable, multi [0,1]): onScopeDispose/scope.stop cho composable dùng ngoài component (store); onUnmounted không chạy ngoài setup.
- qz-frontend-091 (computed vs watch): watch callback dùng onCleanup (tham số 3) để huỷ timer trước callback kế tiếp (debounce).
- qz-frontend-092 (CORS Spring Security): setAllowedOrigins("*")+credentials bị từ chối; dùng setAllowedOriginPatterns("*").

Tất cả góc đều CHƯA có ở các vòng trước (đã đọc qz-frontend-033..082). 3/10 multi (~1/4). Đáp án đúng rải đều vị trí. explain giải thích vì sao đúng + vì sao từng phương án sai. Không backtick, không ${.

Kiểm tra:
- `node --check js/data/quiz-gaps.js` → OK.
- `node scripts/validate.js`: **file quiz-gaps.js KHÔNG còn lỗi nào** (đã sửa 3 lỗi inline {{...}} chứa { } lồng ở 083/084).

BLOCKER ngoài phạm vi (không sửa vì không sở hữu):
- `node scripts/build-light-index.js` dừng ở `js/data/q-frontend.js` (task khác, đang dở): một đáp án có backtick lồng chưa escape làm đóng sớm template literal → lỗi runtime "querySelector(... is not a function". Cần agent sở hữu q-frontend.js escape backtick.
- `node scripts/validate.js` còn 2 LỖI ở `js/data/lessons-concurrency.js` (lesson-concurrency-035/036 body < 2500 ký tự) — task T2939 đang làm, không phải file của T2942.
Khi 2 file trên được agent sở hữu sửa xong, build-light-index + validate sẽ OK (phần của T2942 đã sạch).
Reviewed-by: kilo (T2942R)
