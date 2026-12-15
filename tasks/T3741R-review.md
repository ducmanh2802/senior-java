# T3741R — Fact-check nội dung mới của T3741

Status: DONE
Agent: opencode
Owns: `js/data/quiz-gaps.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3741 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Fact-check nội dung mới của T3741 trong `js/data/quiz-gaps.js` (qz-frontend-133..152). Đã sửa các lỗi kỹ thuật sau (không thêm/xoá mục, không đổi đáp án đúng):

- **qz-frontend-133**: cơ chế `ref` nói ngược — cũ bảo `ref` cũng phải mutate thay vì gán `ref.value`, "vấn đề tương tự", trong khi gán qua `.value` là cách đúng và giữ reactivity (ref theo dõi `.value`). Đồng thời phương án nhiễu cũ "phải dùng `ref.value` thay vì gán trực tiếp" thực chất là cách sửa đúng, tạo hai đáp án đúng. Đã đổi phương án nhiễu thành "đổi sang ref nhưng vẫn gán lại toàn bộ biến chứa ref, không cần qua `.value`" và sửa bullet giải thích cho khớp.
- **qz-frontend-135**: câu giải thích vị trí index sai/mâu thuẫn ("bình luận thứ 3 dịch lên vị trí index 2... phần tử ở index 2 vẫn là bình luận thứ 3 theo index"). Đã viết lại đúng cơ chế: các bình luận sau dịch lên một vị trí, DOM node ở vị trí bị xoá được tái dùng cho bình luận kế tiếp trong khi state nội bộ (ô nhập, checkbox) ở lại theo vị trí cũ. Bỏ luôn cụm "ô nhập-edit" lẫn tiếng Anh.
- **qz-frontend-136**: gõ sai tên API trong phần giải thích phương án nhiễu: `onUnmount` → `onUnmounted`.
- **qz-frontend-137**: chữ Pháp "réseau" lẫn vào câu giải thích → "trên mạng".
- **qz-frontend-138**: chữ Pháp "côté" lẫn vào (2 chỗ: options + explain) → "phía server".
- **qz-frontend-139**: (1) ví dụ filter sai cơ chế: `UsernamePasswordAuthenticationFilter` chỉ xử lý đường dẫn login nên không chặn preflight OPTIONS; đã đổi sang `AuthorizationFilter` (gác mọi request, chặn OPTIONS chưa xác thực). (2) Chữ "forcing" tiếng Anh lẫn vào → "buộc trình duyệt gửi preflight". (3) Senior tip dùng cú pháp cũ `http.cors().and().csrf().disable()` (`.and()` bị loại bỏ từ Spring Security 6 / Boot 3) → lambda DSL `http.cors(withDefaults()).csrf(csrf -> csrf.disable())`.
- **qz-frontend-142**: cơ chế nói ngược — cũ bảo "Spring MVC xử lý handler theo thứ tự đăng ký... đặt fallback trước controller API thì khớp trước"; thực tế Spring MVC chọn handler theo độ khớp/specificity của pattern. Vấn đề thật là pattern fallback rộng bắt cả `/api/...` nên đường dẫn API không tồn tại (không controller nào khớp) rơi vào fallback. Đã sửa câu cơ chế tương ứng (phương án đúng giữ nguyên nhờ vế "bắt tất cả đường dẫn").
- **qz-frontend-143**: tiền đề sai kỹ thuật với Vue 3 hiện hành — Vue **không** proxy đối tượng `Date` (target type INVALID, `reactive()` trả nguyên object), nên `hen.ngay.getFullYear()` không ném lỗi như đề bài mô tả. Đã đổi đối tượng trong tình huống từ `Date` sang instance của class `LichHen` có private field `#ngay` (class instance thực sự bị Vue proxy thành Proxy, và method đọc `this.#ngay` qua Proxy đúng là ném lỗi "Cannot read private member"). Giữ nguyên điểm dạy (internal/private state + `markRaw`/`shallowRef`), cấu trúc câu hỏi/phương án và vị trí đáp án; đã viết lại q/options/explain cho khớp cơ chế mới.

Các câu qz-frontend-134, 136 (ngoài typo trên), 137 (ngoài chữ lẫn trên), 140, 141, 144, 145, 146, 147, 148, 149, 150, 151, 152: cơ chế kỹ thuật đúng, không sửa.

Kiểm tra:
- `node --check js/data/quiz-gaps.js` OK; không còn "réseau"/"côté"/"forcing".
- `node scripts/validate.js`: **0 lỗi thuộc `quiz-gaps.js`** (grep không có dòng nào nhắc quiz-gaps/qz-frontend). Validate toàn cục vẫn exit 1 vì lỗi ở file của task song song đang làm dở trong cùng worktree, ngoài phạm vi sở hữu của T3741R: `q-devops.js` (lỗi chạy "actuator is not defined"), `path.js` (87 tham chiếu devops không tồn tại), `lessons-devops.js` (56 lỗi), và các file sinh sẵn cũ (`index-light.js`/`search-index.js`/`related-index.js`). Cần integrator chạy lại `node scripts/build-light-index.js` và xử lý các file devops của agent khác trước khi toàn cục xanh.
- `node scripts/check-owned.js tasks/T3741R-review.md` → `check-owned: OK (js/data/quiz-gaps.js)`.
- Không chạy test-lessons vì task chỉ sở hữu file quiz, không có bài học mới.
