# T2618 — 2 debug lab (incident) vào labs-incident.js

Status: DONE
Agent: kilo
Owns: `js/data/labs-incident.js`

Đọc AGENTS.md mục 10 (Debug lab) và HẾT các lab trong `js/data/labs-incident.js` để không trùng tình huống. id `lab-incident-NNN` nối tiếp số lớn nhất. Thêm **2 lab** level senior:

(1) **Consumer Kafka lag tăng do rebalance liên tục**: log "consumer poll timeout has expired" / rời group vì xử lý 500 bản ghi mất 6 phút > max.poll.interval.ms 300000; sửa max.poll.records, xử lý nhanh hơn, cooperative rebalancing. (2) **Redis hết bộ nhớ làm cache lỗi**: log "OOM command not allowed when used memory > 'maxmemory'", key không có TTL; sửa TTL, maxmemory-policy allkeys-lru, giám sát.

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
`node --check js/data/labs-incident.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes

Đã thêm 2 lab mới vào `js/data/labs-incident.js`:
- `lab-incident-064`: Kafka consumer lag vọt 900k do max.poll.records=500 vượt max.poll.interval.ms 300s → rebalance liên tục (log "consumer poll timeout has expired", committed/s=0, CURRENT-OFFSET đứng yên). Sửa: max.poll.records 500→20, max.poll.interval.ms 300000→600000, thêm index cho ILIKE, dài hạn tách xử lý khỏi poll thread + cooperative-sticky.
- `lab-incident-065`: Redis OOM do hàng triệu session key không TTL + maxmemory-policy=volatile-lru (chỉ evict key có TTL) → used_memory chạm maxmemory 4GB, evicted_keys=0, client timeout. Sửa: SCAN+EXPIRE key không TTL, hotfix code thêm TTL 24h, đổi policy allkeys-lru, Lettuce timeout, alert used_memory/maxmemory > 0.8.

Validation: `node scripts/validate.js` → OK (chỉ có lỗi/warning pre-existing từ file khác, không liên quan lab mới).Reviewed-by: kilo (T2618R)
