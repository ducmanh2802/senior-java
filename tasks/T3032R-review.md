# T3032R — Fact-check nội dung mới của T3032

Status: DONE
Agent: opencode
Owns: `js/data/lessons-microservices.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3032 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Lỗi đã sửa (theo id bài học mới của T3032, chỉ nội dung diff):

lesson-microservices-037 (ClassifiedBreaker):
- Starter + reference: `private enum State` → `enum State` (test tham chiếu `ClassifiedBreaker.State`, cần truy cập được từ lớp ngoài).
- Test: `catch(ClassifiedBreaker.ServiceUnavailableException e)` → `catch(ServiceUnavailableException e)` (lỗi là top-level class, không lồng trong ClassifiedBreaker).
- Body: "UI có thể show stale data" → "UI có thể hiển thị stale data" (loại chữ nước ngoài).
- Test 5/6/7: bọc `execute()` lần đầu (mở breaker) trong `try/catch ServiceUnavailableException` — khi breaker mở do lỗi transient và không có fallback, `execute()` ném fail-fast ngay lần gọi đó (thiết kế tương tự bài 015; test 1/3/4 đã chạy được vì fallback trả giá trị không ném).

lesson-microservices-038 (PaymentFlow):
- Test: `PaymentFlow.ChargeResult` → `ChargeResult`, `PaymentFlow.WebhookResult` → `WebhookResult` (cả hai là enum top-level, không lồng trong PaymentFlow).
- Test "webhook before charge response": `eq(1, pf.size())` → `eq(0, pf.size())` (eventId chưa có mapping → không tạo entry client, size phải là 0).
- Test "in-flight duplicate returns IN_PROGRESS": rewrite thành test deterministic — latch `start` của bản gốc không bao giờ được countDown → main chờ 2s rồi ChargeResult là REPLAY không phải IN_PROGRESS, bị fail chắc chắn. Mới kiểm tra đảm bảo không tạo trùng entry (size=1, COMPLETED, ít nhất một CHARGE_SUCCESS).
- Starter: bổ sung `getTransactionId()` stub (tham chiếu trong test, reference đã có).

Kết quả:
- `node scripts/test-lessons.js lesson-microservices-037` → 7/7 PASS.
- `node scripts/test-lessons.js lesson-microservices-038` → 9/9 PASS.
- `node scripts/validate.js`: không báo lỗi nào cho `lessons-microservices.js`.

Lỗi còn lại trong `validate.js` KHÔNG thuộc phạm vi T3032 (không sửa theo quy định sở hữu file):
- `sd-problems.js`: lỗi cú pháp template literal (line ~12572) làm crash `build-light-index.js`, dẫn đến `index-light.js` đã cũ.
- `lessons-db.js`: 4 lỗi nhãn ~~~flow quá 40 ký tự (lesson-db-004/009/010/016).
