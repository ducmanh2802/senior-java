# T3994R — Fact-check nội dung mới của T3994

Status: DONE
Agent: opencode
Owns: `js/data/q-kotlin.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3994 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Fact-check nội dung mới T3994 (10 id `kotlin-041`..`kotlin-050`) trong `js/data/q-kotlin.js`. Chỉ sửa lỗi kỹ thuật; không đổi id, không thêm/xoá mục, không viết lại văn phong/độ dài.

| id | lỗi | đã sửa |
|---|---|---|
| kotlin-041 | Không có lỗi kiến thức (đối chiếu: equals/hashCode theo constructor, id null trước persist, Persistable.isNew, lazy trong equals) | Giữ nguyên |
| kotlin-042 | Không có lỗi kiến thức (JSpecify @NullMarked, adapter, contract test) | Giữ nguyên |
| kotlin-043 | Không có lỗi kiến thức (coroutine vs virtual thread, Dispatchers.IO, ThreadLocal trong request) | Giữ nguyên |
| kotlin-044 | Không có lỗi kiến thức (final/proxy, no-arg, copy/dirty checking) | Giữ nguyên |
| kotlin-045 | Sai: "derived query Spring tự xử lý nullability, custom @Query thì không" và "custom @Query thường trả platform type vì bytecode thiếu metadata" — không tồn tại convention riêng; Kotlin nullability nằm trong metadata, cần kotlin-reflect, áp dụng cho cả derived và @Query | Sửa Tóm tắt, mục "Vì sao", comment 1, câu đầu Trả lời mẫu và Senior tip; bỏ cách lý giải sai, nêu rõ @Query không có convention riêng nhưng vẫn cần annotation/test khi thiếu metadata; bỏ so sánh sai với findById (findById trả Optional) |
| kotlin-046 | Sai: Micrometer `jvm.threads.live` (qua ThreadMXBean) chỉ đếm platform thread, KHÔNG tính virtual thread; "số thread lên 10k+" và "alert trên jvm.threads.live" sai | Sửa Tóm tắt, bảng observability, Pitfall, Senior tip: nêu rõ jvm.threads.live không tính VT; hướng dẫn `micrometer-java21` / `jvm.threads.virtual.live` hoặc JFR pinned, alert trên carrier thread. Phần "Ví dụ" (jvm.threads.live chỉ 64 platform) đã đúng nên giữ |
| kotlin-047 | Sai: kotlin-jpa sinh no-arg cho @Entity, @Embeddable, @MappedSuperclass, nên "không sinh cho embeddable id" nói chung là sai. Câu "Data class không cho phép mutable var ... copy() shallow copy" sai/rối | Sửa đoạn sau code composite key, bảng plugin, Triệu chứng/Điều tra và Trả lời mẫu: kotlin-jpa không sinh cho key class KHÔNG có @Embeddable/@MappedSuperclass (ví dụ @IdClass thuần) → phải tự khai báo no-arg. Sửa câu copy() thành shallow copy đúng nghĩa |
| kotlin-048 | Không có lỗi kiến thức | Giữ nguyên |
| kotlin-049 | Không có lỗi kiến thức | Giữ nguyên |
| kotlin-050 | Không có lỗi kiến thức (kotlin-jpa no-arg cho @Entity/@Embeddable/@MappedSuperclass đúng) | Giữ nguyên |

Kiểm tra: `node --check js/data/q-kotlin.js` → OK; `node scripts/check-owned.js tasks/T3994R-review.md` → `check-owned: OK (js/data/q-kotlin.js)`.

Lưu ý: `node scripts/validate.js` hiện dừng ở lỗi cú pháp ở `js/data/q-remote.js:5385` (`id: '},`) — file không thuộc task này (edit chưa commit ở file đó, do agent khác), nên không sửa. Không có lỗi validate nào của `q-kotlin.js`; cần agent sở hữu q-remote.js sửa xong thì validate mới in OK.
