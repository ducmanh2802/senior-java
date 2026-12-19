# T4104R — Fact-check nội dung mới của T4104

Status: DONE
Agent: opencode
Owns: `js/data/q-kotlin.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4104 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Fact-check nội dung mới của T4104 trong js/data/q-kotlin.js (câu hỏi mới sau HEAD: kotlin-069, kotlin-070, kotlin-071):
- kotlin-069 (smart cast + contract): cơ chế smart cast (val local/read-only, không áp var/open/lambda), cú pháp contract `returns() implies (value != null)`, `!!` làm phương án cuối cùng — đúng kỹ thuật.
- kotlin-070 (interface delegation): `class X : Order by order` sinh phương thức chuyển tiếp, `this` trong delegate trỏ đối tượng delegate, ghi đè một phần cần gọi rõ delegate, vòng khởi tạo gây StackOverflowError, @Transactional đặt trên wrapper cần lưu ý — đúng kỹ thuật.
- kotlin-071 (callbackFlow): `channel.send` suspend tạo backpressure, `awaitClose` dọn listener, `suspendCancellableCoroutine` cho API gọi một lần, `channelFlow`+`offer`+`DROP_OLDEST` cho backpressure giới hạn, `ClosedSendChannelException`, chuyển dispatcher khi callback chạy trên luồng SDK — đúng kỹ thuật.
Không tìm thấy lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), không lỗi markup, không chữ nước ngoài lẫn vào. Không sửa file q-kotlin.js (không chỉnh văn phong/dộ dài/bố cục theo chỉ định task). node --check q-kotlin.js: OK. node scripts/validate.js: không lỗi thuộc q-kotlin.js (các LỖI còn lại của lessons-modern.js/path.js là files không sở hữu, không động). node scripts/check-owned.js: OK.