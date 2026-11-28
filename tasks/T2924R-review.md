# T2924R — Fact-check nội dung mới của T2924

Status: DONE
Agent: opencode
Owns: `js/data/q-kotlin.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T2924 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Không có lỗi kiến thức trong nội dung mới (kotlin-048 … kotlin-053). Đã fact-check từng câu:
- kotlin-048 (platform type, @Nullable/@NonNull, @NullMarked, adapter + contract test): đúng.
- kotlin-049 (coroutines vs virtual threads, pinning, rollout): đúng.
- kotlin-050 (data class làm JPA entity, kotlin-jpa no-arg, kotlin-spring/all-open): đúng.
- kotlin-051 (-Xjsr305 ignore/warn/strict, JSpecify @NullMarked trong package-info.java, javaParameters): đúng.
- kotlin-052 (ThreadLocal / CoroutineContext / ScopedValue): đúng — ScopedValue ổn định ở JDK 25 (JEP 506, incubate từ JEP 429), MDCContext từ kotlinx-coroutines-slf4j, get() ném NoSuchElementException khi chưa bind.
- kotlin-053 (data class cho @Embeddable value object, Hibernate 6 constructor binding + javaParameters=true, @JvmInline value class): đúng.
Không có backtick/`${` trong template literal, không lẫn chữ nước ngoài, markup {{...}} hợp lệ. `node --check js/data/q-kotlin.js` → OK. Không sửa nội dung đã có ở HEAD, không thêm/xoá mục.

Nghiệm thu: `node scripts/validate.js` KHÔNG đạt OK vì lỗi ở file KHÁC (không thuộc task này, luật 3 cấm sửa):
- `js/data/q-frontend.js:3780` — lỗi cú pháp (template literal backtick lồng trong template literal).
- `js/data/q-java.js:14883` — lỗi runtime khi chạy `scripts/build-light-index.js` (nội suy `${...}`), chặn việc sinh lại `index-light.js`.
- `js/data/index-light.js` — báo "đã cũ" do build-light-index không chạy được vì 2 file trên.
Riêng phần kotlin trong validate load sạch (kotlin: 53 câu hỏi, 60 trắc nghiệm, không có lỗi kotlin). Đề xuất: agent sở hữu q-frontend.js / q-java.js sửa 2 lỗi trên rồi chạy lại `node scripts/build-light-index.js` để validate OK.
