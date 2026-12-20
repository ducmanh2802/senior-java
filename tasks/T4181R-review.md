# T4181R — Fact-check nội dung mới của T4181

Status: DONE
Agent: opencode
Owns: `js/data/q-english.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4181 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Reviewed nội dung mới của T4181 trong `js/data/q-english.js` (4 câu hỏi mới: english-351, english-352, english-353, english-354; diff HEAD chỉ là chèn 357 dòng cuối file, nội dung trước đó ở HEAD không động).

Không tìm thấy lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), không lỗi markup (không backtick, không `${` trong đáp án template literal), không chữ nước ngoài lẫn vào. Các chi tiết kỹ thuật đã xác nhận đúng:
- english-351 HashMap: treeify khi bucket ≥ 8 mục và bảng ≥ 64 bucket, load factor 0.75, resize gấp đôi (index cũ hoặc index cũ + dung lượng cũ, Java 8 không tính lại hash), worst case O(n) nếu không Comparable.
- english-352 architecture: nội dung truyền đạt, sơ đồ `~~~seq` cú pháp hợp lệ.
- english-353 rollback: rollback code không an toàn khi migration đã chạy → phải fix forward.
- english-354 N+1: sửa bằng JOIN/JOIN FETCH tải toàn bộ trong 1 truy vấn.

`node --check js/data/q-english.js` → OK. `node scripts/build-light-index.js` đã chạy (index-light.js regenerated). `node scripts/validate.js` không báo lỗi nào về q-english.js. Các LỖI còn lại của validate (lessons-jvm.js: lesson-jvm-052/057) và cảnh báo related-index/search-index là của file khác, không do task này sở hữu, không động.
