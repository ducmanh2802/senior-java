# T3948R — Fact-check nội dung mới của T3948

Status: DONE
Agent: opencode
Owns: `js/data/labs-review.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3948 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Đã review 2 lab mới thêm bởi T3948:
- **lab-review-016**: PR "Cache Redis cho API tìm kiếm sản phẩm với bộ lọc động" — kiểm tra 4 blocker (key explosion từ SearchCriteria record 15 trường, Object.class serializer gây ClassCastException, thiếu evict khi updateProduct, thiếu CacheErrorHandler), 3 major (key generation không ổn định, thiếu metric hit/miss, TTL 10p không có jitter), 2 minor. Kỹ thuật đúng: phân tích key explosion, ClassCastException chỉ xảy ra ở cache hit, invalidate cần cache versioning/tag, fallback cần CacheErrorHandler.
- **lab-review-017**: PR "Spring Batch job đối soát cuối ngày" — kiểm tra 4 blocker (processor stateful nạp 2.5M entry gây OOM, Quartz cron UTC sai múi giờ chạy 09:00 VN thay vì 02:00, FlatFileItemReader.setStrict(false) cho phép CSV thiếu cột, skip chỉ bắt IllegalArgumentException), 3 major (chunk 1000 quá lớn, writer không assertUpdates, thiếu checksum compensating transaction), 2 minor. Kỹ thuật đúng: processor phải stateless dùng JdbcCursorItemReader, múi giờ Asia/Ho_Chi_Minh, strict reader, skip policy rộng, chunk nhỏ, assertUpdates, checksum + preventRestart.

Không phát hiện lỗi kỹ thuật, lỗi markup, hay ký tự Trung/Nhật/Hàn lẫn vào. `node scripts/validate.js` → OK.
