# T4109R — Fact-check nội dung mới của T4109

Status: DONE
Agent: opencode
Owns: `js/data/labs-gc.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4109 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Không có lỗi. Đã fact-check 2 bài lab mới (lab-gc-072 humongous G1/Full GC, lab-gc-073 XSLT Metaspace leak): cơ chế G1 humongous (ngưỡng nửa vùng = 2MB với vùng 4MB, thu gom chỉ ở concurrent marking/Full GC, Humongous Allocation Failure → Full GC) và cơ chế Metaspace (newTemplates nạp lớp translet, không unload do classloader giữ, Metadata GC Threshold Full GC, MaxMetaspaceSize=256m → OOM Metaspace) đều đúng. Số liệu artifact nhất quán với flag đã khai báo (-Xmx, G1HeapRegionSize=4m, CPUs/Memory). Không lỗi markup, không backtick/`${`, không ký tự Trung/Nhật/Hàn.
