# T3099R — Fact-check nội dung mới của T3099

Status: DONE
Agent: opencode
Owns: `js/data/lessons-modern.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3099 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Đã review 2 bài học mới (lesson-modern-018, lesson-modern-019):
- lesson-modern-018: Máy trạng thái đơn hàng bằng sealed interface + record + pattern matching. Kỹ thuật đúng: sealed interface + record mô hình hóa tập hữu hạn trạng thái/sự kiện, TransitionResult (Applied/Rejected) thay vì ném exception cho lỗi nghiệp vụ, instanceof pattern (Java 16+) trong bài tập compile Java 17, switch pattern (Java 21) cho exhaustiveness. Test pass.
- lesson-modern-019: Đối soát bằng groupingBy + partitioningBy + teeing vs vòng for + HashMap. Kỹ thuật đúng: partitioningBy luôn sinh cả 2 key true/false, teeing chỉ nhận 2 collector (lồng cho 3 chỉ số), collector lồng tạo chuỗi Sink chậm hơn for điền HashMap một lượt. Số liệu benchmark ghi rõ "mang tính minh hoạ". Test pass.
- Chạy `node scripts/build-light-index.js` → OK, `node scripts/validate.js` → OK (lỗi còn lại là file q-concurrency-jvm.js đã có từ trước, không thuộc task này), `node scripts/test-lessons.js` → 558/558 pass.
- Không phát hiện lỗi kỹ thuật, markup, hay thuật ngữ sai trong 2 bài học mới.
