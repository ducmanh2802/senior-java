# T4173R — Fact-check nội dung mới của T4173

Status: DONE
Agent: opencode
Owns: `js/data/lessons-jvm.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4173 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Da review 4 bai hoc moi cua T4173 trong js/data/lessons-jvm.js (lesson-jvm-051..054). Khong co loi kiem tra truc tiep (schema, markup, ~~~flow, related IDs) o 4 bai nay. Sach sua chuyen biet (giu noi dung co san, khong viet lai):

- lesson-jvm-051 (String pool/intern): "va chublished hash" (5 lan, gom tieu de ~~~flow) sua ve "va chạm"; explain cau 3 "ton tai den khi class bi unload" sua ve "ton tai trong suot cuoc doi JVM" (StringTable la GC root toan cuc, khong unload kem class tu JDK 7); "theo doi qua JFR hoac JMX" sua ve "qua {{jcmd <pid> GC.string_table}}" (JMX khong thong ke kich thuoc StringTable).
- lesson-jvm-052 (Safepoint/STW): sua cac van ban bi loi: "JVM garant biết" -> "đảm bảo", "(stack, regist, heap)" / "trong regist" -> register, "nguyen nhan lop den pause dai" -> "dan den pause dai", "Neu so dau lon hon thoi gian GC..." -> "Neu thoi gian den safepoint lon hon thoi gian GC, nghia la pause dai do cho thread den safepoint, khong do GC chay cham", "semaphore cua thread nhieu thi cho dai" -> "so luong thread nhieu thi thoi gian cho dai", "co hieu quahon than chua GC" -> "hieu quac nhat, khong can can thiep GC"; "GC.run ep youngGC" -> "ep full GC".

Ket qua kiem tra: node --check SYNTAX_OK; node scripts/build-light-index.js OK; node scripts/validate.js -> "OK — khong co loi."; node scripts/test-lessons.js: lesson-jvm-051 4/4, lesson-jvm-052 3/3, lesson-jvm-053 5/5, lesson-jvm-054 7/7 (chay moi, bo qua cache); 2 loi con lai (lesson-jpa-041#1/#2, COMPILE ERROR o tham chieu cu) thuoc file khong quan ly cua task, khong sua. node scripts/check-owned.js tasks/T4173R-review.md -> check-owned: OK.
