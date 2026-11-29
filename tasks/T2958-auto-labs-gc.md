# T2958 — 2 debug lab (gc) vào labs-gc.js

Status: DONE
Agent: kilo
Owns: `js/data/labs-gc.js`
After: T2926

Đọc AGENTS.md mục 10 (Debug lab) và HẾT các lab trong `js/data/labs-gc.js` để không trùng tình huống. id `lab-gc-NNN` nối tiếp số lớn nhất. Thêm **2 lab** level senior:

(1) **Pause dài với Parallel GC trên heap lớn**: GC log JDK 17 "Pause Full (Ergonomics)" 4.2s trên heap 24G, p99 API 5s; sửa chuyển G1/ZGC, MaxGCPauseMillis. (2) **Allocation rate cao do ghép chuỗi log**: GC log Pause Young mỗi 300ms, JFR allocation top là StringBuilder từ log.debug ghép chuỗi; sửa placeholder {} và isDebugEnabled.

> Vòng 5 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

Artifact phải giống THẬT (đúng định dạng jstack / GC log JDK 17+ / EXPLAIN PostgreSQL / log Spring Boot) và **tự nhất quán**: tên thread, lock id `<0x...>`, timestamp, số liệu khớp nhau và khớp `answer`. `answer` có ### Nguyên nhân gốc / ### Dẫn chứng (trích dòng cụ thể) / ### Cách sửa / ### Phòng ngừa; rubric ≥ 3 ý; hints ≥ 2.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/labs-gc.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes

Đã thêm 2 lab (level senior) vào `js/data/labs-gc.js`, id nối tiếp từ lab-gc-045:

- **lab-gc-046** — "Pause Full (Ergonomics) 4,2 giây trên heap 24G: live set 14,5G khiến cả G1 cũng dài, phải ZGC". Góc CHƯA có ở các vòng trước (026/029/036/044 đã có Parallel GC 24G nhưng live set nhỏ, G1 là đủ): ở đây live set ~14,5G lớn nên G1 mixed GC cũng dài → hướng triệt để là Generational ZGC (JDK 21), kèm bẫy **headroom container** (floating garbage, chừa 25–30%, allocation stall/OOMKill) và vì sao MaxGCPauseMillis=200 đã đặt nhưng Parallel GC vẫn Full STW 4,2s.
- **lab-gc-047** — "Pause Young mỗi 280ms: log.debug ghép chuỗi TRONG VÒNG LẶP 20 item, guard cả vòng lặp". Góc CHƯA có (005/011/027/030/037/045 là log.debug đơn lẻ hoặc JSON serialize): ở đây câu log nằm trong `for` ~20 item nên nhân bội 20×/request; điểm mới là **chỉ đổi placeholder {} mà không guard cả vòng lặp vẫn tốn** (20 lần gọi hàm, varargs, boxing) → phải bọc `if (log.isDebugEnabled())` quanh vòng lặp.

Cả hai artifact đúng định dạng GC log JDK 17 (Parallel/G1), jstat, JFR, self-consistent (timestamp/số liệu khớp answer). Không backtick, không `${`.

Kiểm tra:
- `node --check js/data/labs-gc.js` → OK.
- Isolated lab validation (sandbox + luật mục 10) → LABS-GC OK (47 gc lab).
- `node scripts/build-light-index.js` → ghi index-light.js (512.8 KB).
- `node scripts/validate.js` → chạy hết; **không có lỗi nào thuộc `labs-gc.js`** (gc 47). Các lỗi còn lại đều ở file của agent khác đang làm dở (q-aws.js, lessons-concurrency/jpa/microservices/db.js), không thuộc quyền sở hữu của task này.

Không commit (đúng luật 4).
Reviewed-by: kilo (T2958R)
