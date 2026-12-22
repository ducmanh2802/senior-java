# T4279R — Fact-check nội dung mới của T4279

Status: DONE
Agent: kilo
Owns: `js/data/q-ai.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4279 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Reviewed `git diff HEAD -- js/data/q-ai.js` (nội dung mới của T4279): ai-101, ai-102, ai-105 (seq + đáp án), ai-106, ai-107, ai-108. ai-103/104/109/110 không có diff so với HEAD (không thuộc nội dung mới) → không lỗi.

| id | lỗi | đã sửa |
|----|-----|--------|
| ai-101 | không lỗi | Đáp án mẫu 196 từ (150–220); nội dung đo chi phí theo tenant/p95, cache, routing, batch, quota đúng. |
| ai-102 | không lỗi | Đáp án mẫu 191 từ; log che PII, retention 90 ngày, xoá qua vector store/cache/sao lưu, audit log không lưu nội dung nhạy cảm — đúng. |
| ai-103 | không lỗi | Không có nội dung mới so với HEAD (không trong diff). |
| ai-104 | không lỗi | Không có nội dung mới so với HEAD (không trong diff). |
| ai-105 | `~~~seq` còn actor "Payment Provider" trong mũi tên nhưng actors khai báo "Provider" (T4279 đã sửa) | Đã xác nhận actors và cả 2 mũi tên dùng "Provider", 5 actor, cú pháp hợp lệ; đáp án mẫu 176 từ. Nội dung TTL/scoped/rotation/secret riêng theo API đúng — không lỗi kiến thức. |
| ai-106 | không lỗi | Đáp án mẫu 169 từ; gVisor/Firecracker/Wasm, runtimeClass, non-root/read-only rootfs/drop caps, network policy deny egress, static analysis, timeout cứng, audit log, dọn dẹp — đúng. |
| ai-107 | không lỗi | Đáp án mẫu 163 từ; rate limit theo token, tokenizer local ước tính token trước khi gọi, kill switch là feature flag — đúng. |
| ai-108 | Số liệu vô căn cứ: đáp án mẫu mới viết "ba chỉ số bắt được 90% sự cố" | Đổi thành "ba chỉ số thường là dấu hiệu sớm nhất, trước khi user phàn nàn"; còn 190 từ (150–220). Senior tip ở HEAD không sửa theo luật "không sửa nội dung đã có ở HEAD" (vẫn chứa "90%"). |

Kiểm tra: `node --check js/data/q-ai.js` OK; `node scripts/validate.js` → OK — không có lỗi; `node scripts/check-owned.js tasks/T4279R-review.md` → check-owned: OK. Không sửa file ngoài `js/data/q-ai.js`, không commit.
