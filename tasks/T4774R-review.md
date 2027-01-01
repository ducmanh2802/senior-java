# T4774R — Fact-check nội dung mới của T4774

Status: DONE
Agent: opencode
Owns: `js/data/lessons-spring.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4774 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- Đã review `js/data/lessons-spring.js`: 2 mục mới của T4774 là `lesson-spring-049` và `lesson-spring-050`.
- `lesson-spring-049` — sửa 4 lỗi kỹ thuật:
  - `### Thứ tự processor`: `BeanFactoryPostProcessor` là hook riêng (chạy trước khi instantiate), không phải `BeanPostProcessor`; viết lại để không lẫn hai interface, nêu rõ BPP xếp theo `PriorityOrdered`/`Ordered`.
  - `### So sánh before vs after`: `postProcessBeforeInitialization` chạy sau khi đã inject dependency nhưng chưa chạy `init callback/@PostConstruct`; bỏ câu "chưa inject dependency đầy đủ", nói rõ init phải chạy trên bean gốc nên proxy tạo ở `afterInitialization`.
  - `### Lỗi hay gặp`: bỏ cơ chế sai "destroy bean gốc → resource leak"; thay bằng "tự destroy bean gốc thay để container destroy proxy → dễ destroy 2 lần hoặc bỏ sót cleanup của proxy".
  - `### Ví dụ đời thực` và `### Vì sao proxy...`: bỏ khẳng định "destroy proxy → target destroy" (không đảm bảo với JDK proxy) và "proxy cần target init"; nêu đúng: init/@PostConstruct phải chạy trên bean gốc, proxy tạo ở `afterInitialization`, destroy chạy trên object cuối (proxy) không phải object gốc trong field.
- `lesson-spring-050` — sửa 2 lỗi:
  - Bảng trade-off: `allOf` không fail fast từng bước; nó chờ tất cả và complete exceptionally nếu một cái fail.
  - `### Ví dụ đời thực mở rộng`: `handle` trên `allOf` chỉ fallback toàn bộ kết quả; muốn fallback từng call phải `handle` từng future trước khi `allOf`.
- Gộp 4 heading `### Checklist production (tiếp 4/3/2/)` (file bị rời ngón khi sinh) thành 1 heading, giữ toàn bộ bullet, không thêm/bớt nội dung.
- Lưu ý ngoài phạm vi fact-check: exercise 049/050 đang là stub `Main` + test in `PASS` cố định; `test-lessons` pass nhưng `App.code.assemble` drop block `Main` của test khi starter cũng có `Main` nên harness không kiểm tra code người học. Đề xuất T4774 bổ sung skeleton class + test gọi code thật (không sửa trong scope review này).
- Kiểm tra: `node --check` OK; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/test-lessons.js lesson-spring-049` và `...-050` pass; `node scripts/check-owned.js tasks/T4774R-review.md` → `check-owned: OK`.
