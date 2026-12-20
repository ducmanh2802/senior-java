# T4133R — Fact-check nội dung mới của T4133

Status: DONE
Agent: opencode
Owns: `js/data/quiz-java.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4133 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Reviewed 10 câu trắc nghiệm mới của T4133 trong js/data/quiz-java.js (qz-concurrency-056 → qz-concurrency-065, topic concurrency). Kết quả:
- Tất cả đúng kỹ thuật (Java 17/21 JMM happens-before qua volatile, thenCompose flatten vs thenApply lồng, exceptionally chạy trên thread hoàn thành future, ConcurrentHashMap.compute nguyên tử theo bin giá trị cuối 2, CountDownLatch một lần/CyclicBarrier tái lập, interrupt trong sleep xóa cờ và khôi phục bằng interrupt(), synchronized instance khoá this còn static khoá Class, CallerRunsPolicy caller tự chạy task, ReentrantLock tryLock timeout + newCondition không auto-unlock, synchronized reentrant).
- Markup sạch: không backtick, không `${`, options không trùng, câu multi qz-concurrency-060 có "(Chọn 2)" khớp answer [0,1], chỉ số đáp án trong khoảng.
- Không sửa nội dung (không có lỗi kiến thức/API bịa/mặc định sai/cơ chế ngược/số liệu vô căn cứ).
- node --check js/data/quiz-java.js OK; node scripts/check-owned.js tasks/T4133R-review.md → check-owned: OK (js/data/quiz-java.js).
- Chú ý: node scripts/validate.js không in OK đầy đủ do lỗi trước đó nằm ngoài file sở hữu: js/data/labs-sql-2.js lỗi cú pháp (`},,` double comma dòng 10707, do tác nghiệp khác bị gián đoạn, bản HEAD sạch) làm crash build-light-index.js, dẫn consecuencia index-light.js đã cũ. Theo quy tắc 3 AGENTS.md chỉ sửa file sở hữu (quiz-java.js) nên không touche labs-sql-2.js; đề xuất integrator sửa `},,` → `}` rồi chạy build-light-index.js + validate.js.

Status: DONE