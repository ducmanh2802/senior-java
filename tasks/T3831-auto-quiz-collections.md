# T3831 — 10 câu trắc nghiệm (collections) vào quiz-java.js

Status: DONE
Agent: kilo
Owns: `js/data/quiz-java.js`
After: T3823

Thêm **10 câu trắc nghiệm** vào `js/data/quiz-java.js` (topic `collections`; id `qz-collections-NNN` nối tiếp số lớn nhất của topic trong mọi file quiz: `grep -ho "qz-collections-[0-9]*" js/data/quiz*.js | sort -V | tail -1`).

Chủ đề: HashMap (resize, treeify, key mutable), ConcurrentHashMap (computeIfAbsent, không cho null), ArrayList vs LinkedList thực tế, TreeMap/NavigableMap, List.of bất biến, fail-fast iterator, PriorityQueue. Chỉ hỏi kiến thức chắc chắn đúng; khác với các câu qz-collections đã có.

> Vòng 10 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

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
`node --check js/data/quiz-java.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes

- Đã thêm 10 câu `qz-collections-062`..`qz-collections-071` vào cuối `js/data/quiz-java.js` (đếm id collections trong file: 55 → 65; toàn topic gồm 001 trong `quiz.js`: 61 → 71). Góc mới so với 001–061: 062 `getOrDefault` khi key tồn tại với value null; 063 duyệt `entrySet` + `put` key cũ không gây CME (modCount chỉ tăng khi thêm node mới); 064 xoá bằng `remove(i)` trong vòng `i++` bỏ sót phần tử; 065 `subMap(from,true,to,false)` biên nửa mở + ghi ngoài khoảng ném IllegalArgumentException; 066 iterator của PriorityQueue không duyệt theo thứ tự đã sắp xếp; 067 `computeIfAbsent` hàm trả null → không lưu, trả null; 068 service trả `List.of`, client sort tại chỗ → UnsupportedOperationException (contract API); 069 multi ngữ nghĩa null của `compute`/`merge`/`computeIfAbsent`; 070 untreeify một nửa bin cây sau resize khi còn ≤ 6 node; 071 ArrayList cấp mảng lười 10 ô và tăng trưởng ~1,5 lần.
- Ngữ nghĩa null của ConcurrentHashMap và HashMap (062/063/064/067/069) đã kiểm chứng bằng chương trình Java thật trên JDK 17 trước khi viết.
- Lưu ý cho integrator: phần `explain` của câu có sẵn `qz-collections-060` viết "fn không được trả null (sẽ throw NPE)" — theo kiểm chứng JDK 17 thì không đúng (hàm tạo trả null → không lưu entry, không ném). Không sửa theo luật chỉ-thêm; đề xuất sửa dòng đó khi integrate.
- Nghiệm thu: `node --check js/data/quiz-java.js` OK; `node scripts/build-light-index.js` đã chạy; `node scripts/validate.js` → `OK — không có lỗi.` (còn warning cũ về PATH/related-index/search-index không liên quan); `node scripts/check-owned.js tasks/T3831-auto-quiz-collections.md` → `check-owned: OK`. Không commit.
Reviewed-by: kilo (T3831R)
