# T4225R — Fact-check nội dung mới của T4225

Status: DONE
Agent: opencode
Owns: `js/data/q-concurrency-jvm.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4225 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Review `js/data/q-concurrency-jvm.js` (3 câu mới: concurrency-128/129/130). Không đổi nội dung ở HEAD, không thêm/xoá mục, không sửa file khác.

- concurrency-128: sửa số cuộc gọi treo ở bước 3 — 2000 rps × 4 cuộc gọi (1 ban đầu + 3 retry) × 2s = 16.000, trước đó ghi 8.000.
- concurrency-129: sửa budget SLA 1,5s → 2s để khớp 800 + 700 + 200 = 1.700ms (ở bước 3, ví dụ đời thực và trả lời mẫu); sửa code fallback thành chuỗi tuần tự (B chỉ được gọi sau A lỗi/quá giờ) thay vì tạo B song song, khớp mô tả; sửa bước 2/tóm tắt cho đúng cơ chế `orTimeout` + `exceptionally`; sửa gợi ý chống "lỗi bị nuốt" từ `exceptionally` sang `whenComplete` (vì `exceptionally` sẽ đổi kết quả thành lỗi, không trả fallback).
- concurrency-130: bỏ cặp `orTimeout` + `completeOnTimeout` trùng nhau ở stock/ship (chỉ giữ `completeOnTimeout`); sửa bước 2/3 cho khớp code (payment: `orTimeout` + `exceptionally`; stock/ship: `completeOnTimeout`); sửa số liệu pool 15 → 10/20 và "15 slot" → "20 slot và hàng đợi 30 cũng đầy" để khớp `ThreadPoolExecutor` trong code.
- Kiểm tra thêm: logic chain tuần tự của concurrency-129 biên dịch/chạy thử (fastA trả A, slowA timeout 800ms rồi B trả ~1.07s).
- `node scripts/validate.js` → OK — không có lỗi. `node scripts/check-owned.js tasks/T4225R-review.md` → OK. Không commit/push.
