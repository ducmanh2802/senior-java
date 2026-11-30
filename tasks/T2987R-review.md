# T2987R — Fact-check nội dung mới của T2987

Status: DONE
Agent: opencode
Owns: `js/data/quiz-spring.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T2987 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Đã fact-check 10 câu mới (qz-testing-051..060) của T2987. Sửa 3 lỗi:

- **qz-testing-053** (lỗi kiến thức nặng, tự mâu thuẫn): theo API chính thức JUnit 5 (`@CsvSource`), "một giá trị rỗng **không nháy** (ví dụ `, 10`) LUÔN thành `null` bất kể cấu hình `nullValues`" — nên option 4 ("Cột trống hoàn toàn ... luôn thành null bất kể cấu hình") thực ra **ĐÚNG**, nhưng bị khoá là đáp án sai và phần giải thích lại tự nhận "cột trống không nháy đúng là luôn thành null". Đã viết lại option 4 thành phát biểu **sai** ("cột trống không nháy cũng thành chuỗi rỗng giống `\"\"`") và sửa bullet giải thích tương ứng. Đáp án `[1, 3]` / "(Chọn 2)" giữ nguyên.
- **qz-testing-056** (lỗi đếm đáp án): có **3** phát biểu đúng (0, 1, 4) nhưng câu hỏi yêu cầu "(Chọn 2)"; phần giải thích còn ghi rõ option 1 là "câu đúng". Đã viết lại option 1 thành phát biểu **sai** ("@DirtiesContext ... giúp tái sử dụng context ... làm test nhanh hơn" — thực tế nó buộc nạp lại context, chậm hơn) và sửa bullet giải thích. Đáp án `[0, 4]` giữ nguyên.
- **qz-testing-059**: lẫn chữ tiếng Anh "avoid" trong câu tiếng Việt → đổi thành "tránh".

Các câu 051, 052, 054, 055, 057, 058, 060 đã đúng kỹ thuật (assertAll/MultipleFailuresError, assertTimeoutPreemptively vs assertTimeout, @Timeout same-thread, InOrder, thenReturn varargs, @JsonTest/JacksonTester, TestEntityManager, assertThrows với Executable throws Throwable) — không sửa.

Không sửa nội dung HEAD (kể cả đoạn "Actually exclude true..." ở dòng ~10548 là của HEAD).

**Lưu ý nghiệm thu:** `node scripts/validate.js` hiện KHÔNG in OK vì có lỗi **chỉ trong `js/data/lessons-modern.js`** (thuộc task khác — T2982, không thuộc T2987R; đã kiểm `git diff --stat`: file này do task khác +1266 dòng). Theo AGENTS.md mục 2.3, T2987R không sở hữu file này nên KHÔNG tự sửa. File của T2987R (`js/data/quiz-spring.js`) chạy `node --check` OK và **không** có lỗi nào trong báo cáo validate. Đề xuất: integrator/task T2982R xử lý lessons-modern.js để validate về OK.
