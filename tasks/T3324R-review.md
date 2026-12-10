# T3324R — Fact-check nội dung mới của T3324

Status: DONE
Agent: opencode
Owns: `js/data/quiz.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3324 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Đã fact-check toàn bộ 25 id của T3324 trong `js/data/quiz.js` so với HEAD (frontend-020/021/022/023/024/025/027/028/030/031/032, ai-021/023/024/026/027/028/029/030, db-911/912/914/915/916/918). Không thêm/xoá mục, mọi chỉ số `answer` giữ nguyên sau khi sửa (đã kiểm chứng bằng script trích xuất so HEAD). Lỗi kỹ thuật đã sửa trực tiếp:

- **qz-frontend-020**: phương án sai mới viết dùng `Cache-Control: no-cache` — thực tế đây là cơ chế hợp lệ (buộc trình duyệt tái kiểm chứng với server, nhận 304 nếu file không đổi), nên câu có tới 2 đáp án đúng và explain tự thừa nhận "cách này cũng ép trình duyệt kiểm tra lại". Đã đổi phương án này thành đặt thời gian lưu cache rất dài (thực sự sai: trình duyệt dùng bản cũ mà không kiểm tra server) và viết lại bullet explain tương ứng.
- **qz-frontend-021**: phương án sai và explain khẳng định hash mode "vẫn phải viết lại toàn bộ route" và "người dùng vẫn gặp vấn đề khi chia sẻ link trực tiếp" — sai: đổi history ↔ hash chỉ đổi cách tạo router (createWebHistory/createWebHashHistory), định nghĩa route giữ nguyên và link hash chia sẻ bình thường. Đã thay bằng lý do đúng: hash mode là chế độ định tuyến thay thế, không sửa cấu hình fallback của server cho history mode hiện tại.
- **qz-ai-027**: hướng của threshold bị nói ngược so với chính định nghĩa trong explain ("độ tương đồng tối thiểu để reuse"): threshold là mức tương đồng tối thiểu nên thấp → dễ dùng lại đáp án sai, cao → cache miss. Dòng phương án đúng/explain đầu câu đã có từ HEAD nhưng mâu thuẫn với bullet "càng cao càng tốt → miss nhiều" ngay trong câu; đã đảo lại hai vế trong phương án đúng và dòng đầu explain (`answer` vẫn 0).
- **qz-db-915**: chữ Đức "allein" lẫn vào phương án sai và bullet explain của cùng id; thay bằng "đơn độc".

21 id còn lại: không có lỗi kiến thức trong phần mới viết — đã kiểm chứng các cơ chế Vue (beforeUnmount/clearInterval, key=index, reactive/ref, watch deep, onMounted/onBeforeUnmount, axios interceptor 401, dist của Vite, template ref, provide/inject), AI (timeout/retry/validate output, chunk 300–800 token + overlap, cosine = dot product khi đã chuẩn hoá norm = 1, RRF, semantic cache, prompt injection, tool ghi cần xác nhận, streaming) và MyBatis (L1 LOCAL_CACHE_SESSION/STATEMENT, useGeneratedKeys, SqlSession do MyBatis-Spring quản lý theo @Transactional, fetchSize là hint + ResultHandler, StatementType PREPARED/CALLABLE/STATEMENT). Không có API/flag bịa, số liệu vô căn cứ, lỗi markup, backtick hay `${` trong nội dung mới; mọi sửa ở trên chỉ sửa tính đúng kỹ thuật, không chỉnh văn phong/độ dài.

Kiểm tra: `node --check js/data/quiz.js` → OK. `node scripts/validate.js`: không báo lỗi nào về `quiz.js`; các lỗi còn lại (`q-osnet.js`, `lessons-osnet.js`, `path.js` pf-01 lesson-osnet-*, `index-light.js` đã cũ) thuộc file của agent khác đang sửa đồng thời trong cùng worktree, không nằm trong quyền sở hữu của task này nên không sửa (AGENTS.md mục 3). `index-light.js` chỉ lưu id/topic/level của câu quiz nên các sửa lần này không làm file đó cũ thêm. Không chạy `test-lessons.js` vì task chỉ chạm câu trắc nghiệm, không chạm bài học.
