# T4051R — Fact-check nội dung mới của T4051

Status: DONE
Agent: opencode
Owns: `js/data/q-concurrency-jvm.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4051 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Reviewed concurrency-119, concurrency-120, concurrency-121 (orTimeout/completeOnTimeout, bulkhead, deadline propagation). Không có lỗi kiến thức: API/flag hợp lệ, cơ chế đúng (timeout không hủy tác vụ nền; bulkhead cô lập pool; deadline propagation), sơ đồ seq/flow hợp lệ, không có backtick/`${`/ký tự nước ngoài trong nội dung, số liệu chỉ làm ví dụ tình huống. Không cần sửa file q-concurrency-jvm.js. check-owned: OK.
Lưu ý: validate.js vẫn báo lỗi trên file labs-thread-test.js (file không theo chủ sở hữu, không nằm trong data-manifest, không liên quan task này) nên không thể in OK hoàn toàn; q-concurrency-jvm.js bản thân không có lỗi validate.