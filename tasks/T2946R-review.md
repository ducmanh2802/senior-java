# T2946R — Fact-check nội dung mới của T2946

Status: DONE
Agent: opencode
Owns: `js/data/lessons-jpa.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T2946 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK (không lỗi nào thuộc lessons-jpa.js; các lỗi khác là của file không sở hữu). Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Lỗi đã sửa trong lessons-jpa-023 (Entity lifecycle callbacks):
1. Table row @PreUpdate: "Chạy TRƯỚC khi so snapshot và sinh UPDATE" → "Chạy sau khi so sánh snapshot (entity đã dirty), trước khi sinh UPDATE". @PreUpdate chạy SAU dirty checking (so sánh snapshot), không phải trước.
2. Flush order (điểm 3): "{{@PreUpdate}} → so snapshot → sinh UPDATE" → "so snapshot → {{@PreUpdate}} → sinh UPDATE". Thứ tự đúng: dirty check trước, rồi callback.
3. Ví dụ minh hoạ (dòng "Khi đổi status rồi flush()"): cùng sai lệch thứ tự @PreUpdate vs so snapshot → đã sửa.
4. Liên hệ phỏng vấn câu 4: cùng sai lệch thứ tự → đã sửa.
5. Exercise prompt flush(): "gọi @PreUpdate, so snapshot" → "so snapshot, gọi @PreUpdate" → đã sửa.
6. Explain bài tập: "PreUpdate/PostUpdate bọc quanh so sánh snapshot và sinh UPDATE" → "bọc quanh sinh UPDATE; so sánh snapshot đã xảy ra trước @PreUpdate" → đã sửa.
7. Bẫy production: "@PrePersist chạy 2 lần" → "@PrePersist chạy 1 lần ngay khi gọi persist()". @PrePersist chỉ chạy một lần, không chạy lại trong flush.

lessons-jpa-024 đến 028: không có lỗi kiến thức (pessimistic locking, FlushMode, optimistic locking merge/409, propagation REQUIRED/REQUIRES_NEW, @Version aggregate) — đúng kỹ thuật, không cần sửa.
