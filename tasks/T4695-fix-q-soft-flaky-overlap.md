# T4695 — Tách góc các câu flaky test trùng nhau: testing-072, testing-076, testing-084
Status: DONE
Agent: claude
Owns: `js/data/q-soft.js`

## Mô tả
Reviewer T4667/T4682 báo: testing-072 và testing-076 gần như cùng một câu (test fail 1/30, vai lead, cùng "quy trình 5 bước", Senior tip gần như nguyên văn); testing-084 trùng chủ đề với cả hai, và ví dụ đời thực của 084 dùng lại đúng đội và số liệu của testing-080 (15 dev, 3000 test, 12% → 0,8%). AGENTS.md mục 6: không trùng nội dung với câu đã có.

Sửa 3 câu để mỗi câu một góc riêng. Giữ nguyên id và level; được viết lại `q`, `a`, `follow`, `tags` của đúng 3 id này. Không đụng id khác. Không xoá câu (người học đã có tiến độ ôn theo id).
- **testing-072 (lead) — điều tra một test flaky cụ thể:** tái hiện (xác suất 1-(29/30)^n, số lần chạy cần thiết), thu bằng chứng (log, seed, thứ tự chạy, thời điểm), phân loại nguyên nhân, quarantine có owner, cách nói với team để giữ niềm tin vào pipeline. Không lặp quy trình tổ chức của testing-080.
- **testing-076 (lead) — chạy song song an toàn:** JUnit 5 parallel (junit-platform.properties: mode, ClassOrderer/MethodOrderer random, seed), `@ResourceLock` / `@Isolated`, trạng thái chia sẻ (static, singleton, Spring context cache, DB dùng chung), cô lập dữ liệu (schema/tenant riêng, id ngẫu nhiên, truncate theo test), Testcontainers theo fork. Khác testing-088 (senior, phát hiện/phân biệt) ở chỗ tập trung thiết kế bộ test để chạy song song quy mô lớn.
- **testing-084 (lead) — flaky do thời gian:** `Clock` injection, múi giờ/DST, `LocalDate.now()` qua nửa đêm UTC, chờ async bằng Awaitility thay vì `Thread.sleep`, timeout trên CI chậm, thời gian hết hạn token/cache. Sửa `q` cho đúng góc này. Ví dụ đời thực mới (đội, số liệu khác testing-080).

## Nghiệm thu
- Mỗi câu đủ **Tóm tắt:**, ### Ví dụ đời thực (số liệu riêng), ### Trả lời mẫu khi phỏng vấn (150–220 từ), > Senior tip: ở cuối; code ngắn biên dịch được với JDK 17 (stub nếu cần).
- Đọc lại testing-080 và testing-088: không trùng đoạn, ví dụ hay Senior tip với chúng và với nhau.
- `node scripts/check-owned.js tasks/T4695-fix-q-soft-flaky-overlap.md` → `check-owned: OK`.

## Notes

- Integrator 2026-12-26 10:15:53: Claude writer đã làm xong 3 id (testing-072/076/084, chỉ 3 id này đổi, 254 object, check-owned OK). Reviewer Claude KHÔNG chạy (hết hạn mức, rồi người dùng cho Claude dừng): để autopilot tạo review T4695R cho agent free.

- T4695 (Claude): viết lại `q`, `a`, `follow`, `tags` của testing-072, testing-076, testing-084 trong `js/data/q-soft.js`. Giữ nguyên id và level (cả ba đều lead), không đụng id khác, số object trước và sau đều là 254 (ghi bằng `qtool apply` ở chế độ raw).
- Mỗi câu một góc riêng:
  - **testing-072**: điều tra **một** test flaky cụ thể. Gồm số vòng cần chạy, tính bằng 1-(29/30)^n (89 vòng cho 95%, 136 vòng cho 99%); quy tắc số 3 để chứng minh đã sửa xong; khuếch đại lỗi (1/30 lên 1/5 thì chỉ cần 14 vòng); extension `FlakyEvidence` ghi seed, múi giờ, locale, các lớp chạy trước; cây phân loại bằng ~~~flow; cách ly có owner và điều kiện thoát; mẫu thông báo cho team. Ví dụ mới: team payout 7 dev, 14/420 lần đỏ, @Async listener chạy trước commit (sơ đồ ~~~seq), 0,4% payout mất thông báo. Không lặp quy trình tổ chức của testing-080, không dùng lại bảng 9 nguyên nhân của testing-028.
  - **testing-076**: thiết kế bộ test chạy song song ở quy mô lớn. So sánh fork với thread; `junit-platform.properties` kèm 3 hành vi đã chạy thử trên JUnit 6.0.3 (có MethodOrderer thì method chạy cùng thread, seed không replay được lỗi song song, @Execution(SAME_THREAD) không độc quyền); static, singleton và Spring context cache (khác nhau giữa SF 6.x và 7.0); `@ResourceLock` READ/READ_WRITE, khoá theo biến thể context, `@Isolated`; cô lập dữ liệu hai tầng; Testcontainers mỗi fork một container (ghi rõ 1.x và 2.x). Ví dụ mới: 22 dev, 4.600 test, từ 46 xuống 11 phút, tỉ lệ đỏ từ 7,8% xuống 0,3%. Tip về định luật Amdahl. Khác testing-088 (senior, phát hiện lỗi) vì câu này tập trung vào thiết kế.
  - **testing-084**: `q` mới chỉ nói về flaky do thời gian. Nội dung: bảng 5 kiểu lỗi theo dấu vết trong lịch sử build; một nguồn Clock + ZoneId và `MutableClock` dùng chung trạng thái qua `withZone`; DST ở Sydney 2026 (plusDays so với plusHours, giờ không tồn tại và giờ lặp lại; test ghim ngày 05/04); Awaitility (atMost, during cho khẳng định phủ định); timeout của JUnit kèm thread dump (5.12+); token JWT (`JwtTimestampValidator` skew 60 giây, `setClock`); Caffeine `Ticker`; TTL Redis; rule ArchUnit (`callMethod` không ghi kiểu tham số chỉ khớp bản không tham số, rule sleep phải ghi `long.class`); nightly chạy ở Kiritimati UTC+14 và Pago Pago UTC-11. Ví dụ mới: 9 dev, 40 phòng khám ở Sydney, 2.300 test, 37 build đỏ chia 19/7/8/3, sau 8 tuần còn 0 trên 610 build. Không dùng lại team/số liệu của 080 (15 dev, 3000 test, 12%), ví dụ OTP của 052, ví dụ 12 sleep của 055.
- Cả ba câu đều có **Tóm tắt:**, `### Ví dụ đời thực` với số liệu riêng, `### Trả lời mẫu khi phỏng vấn` (212, 201 và 213 từ) và kết thúc bằng `> Senior tip:`. Độ dài lần lượt 9.759, 10.326 và 11.102 ký tự. Đã so trùng bằng shingle 7 từ với 080, 088, 028, 052, 055, 095, 103 và giữa ba câu với nhau: không có đoạn nào trùng, chỉ trùng tiêu đề mẫu.
- Code đều đã biên dịch và chạy bằng JDK 17 (dùng stub khi cần): FlakyEvidence, IntegrationTestBase, ResourceLock, MutableClock, ReminderPolicy (2 test pass), Awaitility 4.3.0, Caffeine 3.1.8 ticker (đúng 10 phút thì trả về null), ArchUnit 1.4.2 (`now()` bị bắt, `now(clock)` không; sleep không ghi kiểu không bắt được gì; `long.class` và `callConstructor(Date.class)` bắt được). Các mốc DST và múi giờ kiểm bằng ZoneRules.

| id | lỗi | đã sửa |
|---|---|---|
| testing-072 | Gần như trùng testing-076 (cùng câu fail 1/30, cùng quy trình 5 bước, tip gần giống hệt); chồng lấn testing-080 | Viết lại theo góc điều tra một test: thống kê số vòng tái hiện và chứng minh đã sửa, bằng chứng, cây phân loại, cách ly có điều kiện thoát, cách nói với team; ví dụ payout mới; follow và tags mới |
| testing-076 | Gần như trùng testing-072; chồng lấn testing-088 (phát hiện lỗi thứ tự) | Viết lại theo góc thiết kế bộ test chạy song song lớn: fork và thread, cấu hình JUnit, context cache, ResourceLock/Isolated, cô lập dữ liệu, Testcontainers theo fork; ví dụ 4.600 test; q, follow, tags mới |
| testing-084 | Chồng lấn cả 072 và 076; ví dụ dùng lại team/số liệu của 080 (15 dev, 3000 test, 12% xuống 0,8%); q lẫn cả thời gian và thứ tự | q mới chỉ về thời gian; nội dung: Clock/ZoneId, nửa đêm UTC và giờ khách, DST, Awaitility, timeout, token và cache hết hạn, ArchUnit, nightly ở múi giờ cực trị; ví dụ phòng khám Sydney mới; follow và tags mới |

Reviewed-by: kilo (T4695R)
