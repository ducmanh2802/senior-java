# T4054R — Fact-check nội dung mới của T4054

Status: DONE
Agent: opencode
Owns: `js/data/lessons-spring.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4054 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Reviewed nội dung mới của T4054 trong js/data/lessons-spring.js: lesson-spring-038 (vòng đời bean: khởi tạo/hủy, thứ tự ngược, @DependsOn, singleton vs prototype) và lesson-spring-039 (@Async: proxy, self-invocation, executor mặc định Boot 3, ba cái bẫy exception/transaction/ThreadLocal).

Kết quả review: KHÔNG có lỗi kỹ thuật (thứ tự init/destroy, @PreDestroy→DisposableBean→destroy-method, @DependsOn tạo-trước/hủy-sau, prototype không destroy, @Async self-invocation, applicationTaskExecutor core 8, SimpleAsyncTaskExecutor khi tắt auto-config, transaction không luân thread, TaskDecorator copy MDC đều đúng Spring Boot 3/Hibernate 6). KHÔNG có lỗi markup (không backtick, không `${`, fence ~~~ cân bằng, {{ }} cân bằng). KHÔNG thêm/bỏ mục, không chỉnh văn phong.

Validate: lessons-spring.js không có lỗi nào. node scripts/validate.js vẫn báo 2 lỗi LỖI trên file khác (labs-thread-test.js chưa khai báo manifest, labs-gc.js backtick) — file không sở hữu, không sửa theo AGENTS.md mục 3. node scripts/build-light-index.js đã chạy. node scripts/test-lessons.js lesson-spring-038 và lesson-spring-039: pass 4/4, check-owned chạy 3 lần → OK.