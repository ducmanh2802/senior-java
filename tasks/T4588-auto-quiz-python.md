# T4588 — 10 câu trắc nghiệm (python) vào quiz-gaps.js

Status: DONE
Agent: kilo
Owns: `js/data/quiz-gaps.js`
After: T4553

Thêm **10 câu trắc nghiệm** vào `js/data/quiz-gaps.js` (topic `python`; id `qz-python-NNN` nối tiếp số lớn nhất của topic trong mọi file quiz: `grep -ho "qz-python-[0-9]*" js/data/quiz*.js | sort -V | tail -1`).

Chủ đề: Polars và Python cho người từ Java/SQL: lazy vs eager (collect, explain), with_columns vs select, over() so với PARTITION BY, null vs NaN (is_null không bắt NaN), join how semi/anti, cast strict lỗi khi tràn kiểu, group_by không giữ thứ tự nhóm (maintain_order=True); bẫy Python: mutable default argument, closure bắt biến muộn (late binding) trong vòng lặp lambda, is vs ==, generator chỉ duyệt được một lần. Chỉ hỏi kiến thức chắc chắn đúng; khác với các câu qz-python đã có.

> Vòng 13 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

> **Đã bão hoà, KHÔNG viết thêm câu về:** circuit breaker, idempotency key (cơ bản), Semaphore, structured concurrency, Redis distributed lock, token bucket rate limit (ở mức giải thích; riêng bài live-coding cài đặt thì được), cache stampede, phân trang keyset/OFFSET, bật virtual threads (spring.threads.virtual.enabled, pinning cơ bản), 4 golden signals, graceful shutdown / preStop / readiness-liveness probe (track devops đã có 12 bài, tới lesson-devops-035). Nếu ý được giao trùng các chủ đề này, chọn góc khác hẳn và ghi vào Notes.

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

Đã thêm 10 câu trắc nghiệm python vào js/data/quiz-gaps.js, id qz-python-019 đến qz-python-028 (nối tiếp qz-python-018):
- qz-python-019 (mid): with_columns() vs select()
- qz-python-020 (mid): null vs NaN (is_null không bắt NaN, cần is_nan/fill_nan)
- qz-python-021 (senior, multi): join how="semi"/"anti" (Chọn 2)
- qz-python-022 (senior): cast strict=True lỗi khi tràn kiểu, strict=False → null
- qz-python-023 (mid): closure bắt biến muộn (late binding) trong vòng lặp lambda
- qz-python-024 (mid): is vs == (danh tính vs giá trị)
- qz-python-025 (senior): lazy vs eager: collect() nạp toàn bộ RAM, sink_parquet() streaming
- qz-python-026 (mid, multi): group_by() không bảo đảm thứ tự nhóm (Chọn 2)
- qz-python-027 (mid): generator chỉ duyệt được một lần
- qz-python-028 (senior): sum().over("wh") giữ số dòng vs group_by().agg() giảm chiều
Reviewed-by: kilo (T4588R)
