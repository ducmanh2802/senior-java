# T4164R — Fact-check nội dung mới của T4164

Status: DONE
Agent: opencode
Owns: `js/data/q-kotlin.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4164 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Reviewed nội dung mới của T4164 trong `js/data/q-kotlin.js` (3 đoạn `### Tra loi mau khi phong van` bị sửa: kotlin-069 smart cast/contract, kotlin-070 interface delegation, kotlin-071 callbackFlow — xem `git diff HEAD -- js/data/q-kotlin.js`).

Không có lỗi kỹ thuật: cơ chế smart cast, contract `returns() implies`, delegation (`this` trỏ delegate, `@Transactional` placement, composition khi đổi dau vao/dau ra/truong), callbackFlow/channelFlow (`channel.send` backpressure, `awaitClose` dong bo, `suspendCancellableCoroutine` cho API goi mot lan) đều đúng Kotlin coroutine/Java interop. Không có markup loi (khong backtick, khong `${`, {{}} dung hop), khong co chu nuoc ngoai lan vao. T4164 da sua sa lance "Flow Kotlan" -> "Flow Kotlin".

node scripts/build-light-index.js + node scripts/validate.js -> OK. node scripts/check-owned.js -> OK.
