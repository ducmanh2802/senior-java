# T3935R — Fact-check nội dung mới của T3935

Status: DONE
Agent: opencode
Owns: `js/data/q-kotlin.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3935 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Đã fact-check đủ 10 id trong Audit-ids (kotlin-021…030) bằng `node scripts/qtool.js show` và `git diff HEAD -- js/data/q-kotlin.js`; chỉ sửa lỗi kỹ thuật/markup, không viết lại nội dung, không thêm/xoá mục. Cả 10 đáp án phỏng vấn đều 151–175 từ (nằm trong 150–220), không CJK/backtick/`${`, không heading trùng, đủ **Tóm tắt:**/### Ví dụ đời thực/### Trả lời mẫu/> Senior tip/follow.

| id | lỗi | đã sửa |
|---|---|---|
| kotlin-021 | Số liệu không khớp: 312 lỗi NPE trong 14:05–14:40 (35 phút) với 1.260 đơn/giờ × 4,7% chỉ ra ~35 lỗi | Đổi 312 → 35 (35/735 ≈ 4,7%) |
| kotlin-022 | không lỗi | — (đã xác nhận: entity không nên là data class, record/Hibernate, Persistable/isNew, proxy là subclass) |
| kotlin-023 | Heading "### 7. Lỗi hay gặp" sau mục 5 (nhảy số) | Đổi 7 → 6 |
| kotlin-024 | không lỗi | — (đã xác nhận: kotlin-jpa no-arg mặc định bỏ qua initializer/init, @Transactional self-invocation, @field: validation) |
| kotlin-025 | "confluent" không phải operator Flow (đúng là `conflate`); heading "### 7" sau mục 5 | Đổi confluent → conflate; 7 → 6 |
| kotlin-026 | Heading "### 8. Lỗi hay gặp" sau mục 6 (nhảy số) | Đổi 8 → 7 |
| kotlin-027 | không lỗi | — |
| kotlin-028 | không lỗi | — (đã xác nhận: Mockito 5 inline mặc định, Spring MVC hỗ trợ suspend controller, runTest/TestDispatcher) |
| kotlin-029 | không lỗi | — |
| kotlin-030 | không lỗi | — |

Các câu T3935 đã thêm vào đáp án phỏng vấn (021/023/024/025/026/028) kiểm tra kỹ thuật đúng, giữ nguyên.

Kết quả: `node --check js/data/q-kotlin.js` OK; `node scripts/validate.js` → `OK — không có lỗi.` (có 2 cảnh báo related-index.js/search-index.js cũ do dữ liệu task khác, không phải lỗi schema); `node scripts/check-owned.js tasks/T3935R-review.md` → `check-owned: OK (js/data/q-kotlin.js)`.
