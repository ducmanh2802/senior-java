# T3219R — Fact-check nội dung mới của T3219

Status: DONE
Agent: opencode
Owns: `js/data/labs-gc.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3219 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Đã sửa 3 lỗi trong 2 lab mới của T3219:

1. **lab-gc-020** (Dynamic Proxy Metaspace leak):
   - Sửa artifact `vm-classloader-stats.txt`: bỏ bản dịch tiếng Việt "ChunkSz: Tổng kích thước..." và "BlockSz: Tổng kích thước..." → dùng tiếng Anh chuẩn như output thực của `jcmd`
   - Sửa markup trong answer: xóa dấu `}}}` thừa ở `{{"http-nio-8080-exec-42}}}` → `{{"http-nio-8080-exec-42"}}` (tương tự cho 2 thread còn lại)

2. **lab-gc-026** (Parallel GC pause 4.2s on 24GB heap):
   - Sửa hint #2: số liệu không khớp GC log thực. Thay "Young GC 0.14s, Heap sau full GC 164M->158M" → "Young GC 0.34s, Heap sau full GC 2100M->1850M" khớp với log dòng `16200M->2100M` và `2100M->1850M`.

3. **lab-gc-048** và **lab-gc-049**: Không phát hiện lỗi kỹ thuật, markup, hay ngôn ngữ lẫn vào.

Validation: `node scripts/validate.js` → OK (chỉ có lỗi ở file lesson khác không liên quan T3219).
