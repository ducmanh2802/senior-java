# T3005 — 10 câu trắc nghiệm (frontend) vào quiz-gaps.js

Status: DONE
Agent: kilo
Owns: `js/data/quiz-gaps.js`
After: T2975

Thêm **10 câu trắc nghiệm** vào `js/data/quiz-gaps.js` (topic `frontend`; id `qz-frontend-NNN` nối tiếp số lớn nhất của topic trong mọi file quiz: `grep -ho "qz-frontend-[0-9]*" js/data/quiz*.js | sort -V | tail -1`).

Chủ đề: Vue 3: ref vs reactive, computed vs watch, key trong v-for, lifecycle onMounted/onUnmounted, axios interceptor refresh token, CORS preflight với Spring Security, SPA fallback index.html khi deploy cùng Spring Boot. Chỉ hỏi kiến thức chắc chắn đúng; khác với các câu qz-frontend đã có.

> Vòng 6 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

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
Đã THÊM 10 câu vào `js/data/quiz-gaps.js` (topic `frontend`), id nối tiếp từ lớn nhất trước đó (102):
- qz-frontend-103: Vue 3 — sửa prop trực tiếp (readonly) vs emit("update:count"); v-model trên prop.
- qz-frontend-104 (multi, Chọn 2): computed có cache theo dependency; computed chỉ đổi khi kết quả khác, watch chạy theo nguồn.
- qz-frontend-105: toRef(user,'id') / getter giữ liên kết reactive khi truyền thuộc tính vào composable (tránh truyền giá trị chụp).
- qz-frontend-106: Spring SPA fallback — pattern "path không dấu chấm" vẫn khớp /api/orders; loại trừ /api/** hoặc chỉ fallback cho navigation (Accept: text/html).
- qz-frontend-107 (multi, Chọn 2): Promise.all (song song, fail-fast) vs Promise.allSettled (chờ tất cả, biết từng kết quả).
- qz-frontend-108: v-for :key=index vs :key=item.id — state component con bị lệch khi xoá item giữa danh sách.
- qz-frontend-109: CORS có credentials — thiếu Allow-Credentials hoặc Allow-Origin không khớp (thường do reverse proxy).
- qz-frontend-110 (multi, Chọn 2): cache header production — asset hash immutable dài hạn, index.html no-cache.
- qz-frontend-111: props là readonly về kiến trúc — con tự sửa dữ liệu không sở hữu; phải emit để cha cập nhật.
- qz-frontend-112: Suspense + async setup — onMounted chạy khi component thật thay thế fallback (sau khi setup resolve).

Góc đã chọn khác các câu frontend đã có (đọc cả quiz.js 001–032 và quiz-gaps.js 033–102): tập trung vào readonly props/emit, toRef, allSettled, key=index với state, CORS credentials qua proxy, cache immutable/no-cache, Suspense timing — chưa có ở vòng trước.

Kiểm tra:
- `node --check js/data/quiz-gaps.js` → OK.
- `node scripts/build-light-index.js` → đã ghi lại index-light.js (521 KB).
- `node scripts/validate.js` → KHÔNG còn lỗi nào thuộc frontend/quiz-gaps (frontend: 100 trắc nghiệm, 0 lỗi).
- LỖI còn lại đều THUỘC FILE KHÁC (không sở hữu): `lessons-modern.js` (lesson-modern-018/019/020/021/023 — tiêu đề thụt dòng, ký tự lạ "晋升", body < 2500 ký tự). Đây là file của task khác; theo AGENTS.md mục 2.3 không tự sửa. Khi task đó hoàn tất, `node scripts/validate.js` sẽ OK toàn cục.
- Không commit (theo luật). Không sửa file ngoài `js/data/quiz-gaps.js` và file task này.
Reviewed-by: kilo (T3005R)
