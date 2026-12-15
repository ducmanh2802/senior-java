# T3823R — Fact-check nội dung mới của T3823

Status: DONE
Agent: opencode
Owns: `js/data/quiz-java.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3823 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- qz-kotlin-091: sửa điều kiện smart cast cho var (var property không bao giờ smart cast; var local chỉ khi compiler chứng minh không bị sửa/capture thay đổi/delegated).
- qz-kotlin-092: DiaChi trong đề là class thường nhưng explain viết thành data class và dùng diaChi.copy() không tồn tại; sửa ví dụ thành class thường, deepCopy tạo DiaChi mới, bỏ senior tip khuyên dùng class thường (vẫn mutable).
- qz-kotlin-093: bỏ API bịa MyClass.Companion.getInstance() (đúng là MyClass.Companion.staticFun()); sửa cách gọi extension function của Companion từ Java (static method trong file facade, không phải instance method); khớp đề bài với đoạn code @JvmStatic.
- qz-kotlin-094: thay toUpperCase() deprecated (từ Kotlin 1.5) bằng uppercase().
- qz-kotlin-095: đáp án sai cơ bản — sealed interface cũng exhaustive như sealed class (direct subtype cùng package/module, module khác không thêm được); đổi đáp án 1→0, sửa wording phương án 0/3 cho rõ, viết lại explain (ranh giới direct non-sealed subtype, enum implement được, internal không phải điều kiện).
- qz-kotlin-096: bỏ khẳng định lấy exception qua SupervisorJob; sửa thành exception của launch đi tới CoroutineExceptionHandler của child/handler mặc định, không propagate lên supervisorScope.
- qz-kotlin-097: bỏ "(await)" vô nghĩa trong phương án C; sửa tiêu đề explain (timeout do withTimeout tạo, withContext một mình không tự đặt timeout, bỏ coroutineScope).
- qz-kotlin-098: đáp án sai — muốn Java đọc như static field phải dùng @JvmField (đáp án 1→0); @JvmStatic chỉ sinh static getter/setter nên Java gọi Config.getAPI_URL(), không phải Config.API_URL. Sửa ví dụ Java và senior tip theo đúng phân biệt này.
- qz-kotlin-099: IntArray/Array<String> không phải vararg (đề và mục "vararg đặc biệt" nói sai, IntArray ≠ int... khi khai báo thường); bỏ tiền tố MyClass bịa trong ví dụ Java (hàm top-level gọi qua file facade).
- qz-kotlin-100: mục Recursive inline nói sai (inline đệ quy được nhờ @PublishedApi/tailrec — cả hai không liên quan, tailrec không dùng với inline, compiler báo lỗi recursion in inline); viết lại phương án E thành phát biểu sai rõ ràng để giữ multi 3 đáp án theo validator (2–3 index).
- Đã chạy node --check, node scripts/check-owned.js tasks/T3823R-review.md → OK (js/data/quiz-java.js). node scripts/validate.js không còn lỗi thuộc quiz-java.js; còn 3 lỗi labs-sql-2.js (lab-sql-100) thuộc file không sở hữu của task khác trong worktree chung nên không sửa theo luật sở hữu.

