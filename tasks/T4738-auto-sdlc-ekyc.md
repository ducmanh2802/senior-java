# T4738 — 1 kịch bản SDLC mới (eKYC mở tài khoản) vào sdlc.js

Status: DONE
Agent: claude
Reviewed-by: claude (adversarial fact-check subagent + integrator check)
Owns: `js/data/sdlc.js`
After: T4722

Thêm **1 kịch bản SDLC mới** vào `js/data/sdlc.js` (id `sdlc-NNN` nối tiếp số lớn nhất hiện có, tính cả T4722 vừa thêm; đọc kỹ `sdlc-001` và các kịch bản hiện có để không trùng).

Chủ đề: **eKYC mở tài khoản/ví online** — chụp CCCD, đọc chip NFC, selfie/liveness, hàng đợi duyệt thủ công, lưu ảnh an toàn, 50.000 hồ sơ/ngày. Theo đúng AGENTS.md mục 16: context ≥ 300 ký tự; ĐÚNG 8 giai đoạn theo thứ tự requirement → analysis → design → dev → review → test → deploy → bugfix; mỗi giai đoạn có role, story, artifacts giống thật (tuỳ chọn) nhất quán số liệu/tên service với bước trước, task, answer ≥ 1200 ký tự mở đầu **Tóm tắt:** và kết bằng > Senior tip:, pitfalls tuỳ chọn; bước sau dùng lại quyết định bước trước; bug ở bugfix bắt nguồn từ quyết định/giả định trước; interview.story và ≥ 4 questions với answer ≥ 200 ký tự.

Đọc kỹ cấu trúc object hiện có trong file và bài mẫu gần nhất trước khi thêm; giữ đúng tập field, không thêm field lạ. Nội dung phải nhất quán số liệu giữa các phần, có trade-off và phương án dự phòng.

## Luật
- Đọc AGENTS.md trước (mục 4–6, 9, 10, 12, 16 tuỳ loại nội dung). **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ**; không lẫn chữ Trung/Nhật/Hàn.
- Trong nội dung đưa vào js/data: **không** dùng dấu huyền (backtick), **không** dùng chuỗi nội suy đô-la-mở-ngoặc của template literal; chỉ dùng markup AGENTS.md mục 5 (**đậm**, {{code}}, ###, bảng, ~~~java/sql/yaml/json/seq/flow).
- **Chỉ THÊM** nội dung mới vào đúng file Owns; không sửa mục đã có, không sửa file khác, không commit, không chạy git, không mở trình duyệt, không npm install.
- Trước khi viết: đọc nhanh nội dung hiện có của file/chủ đề để **không trùng ý** (qtool list/show, grep id + tiêu đề). Nếu ý được giao đã có, chọn góc gần nhất chưa có và ghi Notes.
- Kiến thức phải ĐÚNG: Java 17/21, Spring Boot 3.x và 4.x (ghi rõ phiên bản khi khác nhau), Hibernate 6/7, PostgreSQL 15+, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa API/flag/giá trị mặc định/số liệu; không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm chuẩn bị phỏng vấn Senior/Lead: giải thích từ gốc, từng bước, VÌ SAO, ví dụ cụ thể có số liệu khớp nhau.
- SDLC: đọc kỹ mục 16; đúng 8 giai đoạn theo thứ tự, dữ liệu nhất quán xuyên suốt.

## Nghiệm thu
`node --check js/data/sdlc.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4738-auto-sdlc-ekyc.md` → `check-owned: OK`. KHÔNG commit.

Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi rõ id/nội dung đã thêm và các quyết định thay thế nếu có. KHÔNG commit.

## Notes

## Notes
- **Đã thêm:** `sdlc-015`, "eKYC mở tài khoản online: CCCD gắn chip, đọc NFC, selfie + liveness, hàng đợi duyệt thủ công, 50.000 hồ sơ/ngày". Ngân hàng số hư cấu **KiteBank**, level senior, nối vào cuối `js/data/sdlc.js`, chỉ thêm, không sửa mục cũ.
- **Không trùng:** `sd-069` (bài system design cùng chủ đề) và `bug-072` (ReDoS họ tên) đã có. Kịch bản này đi góc SDLC: quan trọng nhất là năng lực đội duyệt tay, xác thực SOD/CSCA ở server, lưu ảnh an toàn và lease/fencing của hàng đợi duyệt.
- **Các giai đoạn nối nhau:**
  - **Requirement:** Compliance/DPO chốt chip bắt buộc, không đọc được chip thì không tự duyệt; SLA duyệt tay 30 phút; đội duyệt 30 người.
  - **Analysis:** năng lực 4.200 hồ sơ/ngày nên tỷ lệ duyệt tay phải ≤ 8,4% (beta 12%, ước tính sau cải tiến 7,4%). Vendor đỉnh 12 rps so với giới hạn 60 rps. Dung lượng 3,2 MB/hồ sơ, khoảng 160 GB/ngày; gói liveness giữ 30 ngày. Giả định **G1: p95 duyệt tay 7 phút, đo khi chưa gọi khách**.
  - **Design:** S3 SSE-KMS + Bucket Key, key không chứa PII; Kafka 24 partition, khoảng 576 hồ sơ/phút. Hàng đợi PostgreSQL SKIP LOCKED, **lease cố định 10 phút (G1 + 3 phút), chưa gia hạn (ONB-2207 để backlog)**, fencing bằng `claim_version`.
  - **Dev:** code đúng thiết kế đó (JdbcClient); reaper trả hồ sơ về đầu hàng đợi.
  - **Review:** PR presigned URL (IDOR, CCCD trong key/log, URL 24h, secret bị commit).
  - **Test:** phát hiện retry storm 21 lên 74 rps; diễn tập hàng đợi chỉ có ca dễ; đề xuất ONB-2231 (alert theo risk).
  - **Deploy:** retest đạt 27 rps; mở dần 5/25/50/100% kèm kill switch danh sách chờ. Số gộp 0,4% lease hết hạn trông thấp, ONB-2231 bị dời.
  - **Bugfix:** tối chiến dịch 11/12.
- **Sự cố bugfix bắt nguồn từ:** giả định G1 ở **Phân tích** và quyết định "lease cố định 10 phút, không heartbeat, ghi chú chỉ lưu ở trình duyệt" ở **Thiết kế**. SOP-VH-07 v2 (01/12) bắt gọi điện xác minh hồ sơ HIGH, làm p95 tăng lên 21,5 phút và không được gửi cho squad Onboarding. Lease hết khi nhân viên vẫn đang gọi, người khác nhận lại và duyệt. Fencing chặn được ghi đè dữ liệu, nhưng 9 hồ sơ bị duyệt trái kết luận; 3 tài khoản mule nhận 186,5 triệu, chặn ghi nợ giữ lại 144,5 triệu. Cách sửa: heartbeat có fencing, trạng thái ON_HOLD, ghi chú tự lưu lên server, four-eyes cho HIGH, bắt buộc nhập kết quả gọi xác minh, alert theo risk, SOP chạm luồng duyệt phải gửi squad kỹ thuật.
- **Văn bản pháp lý đã kiểm bằng WebSearch:** Thông tư 17/2024/TT-NHNN (sửa đổi bởi 25/2025/TT-NHNN), Luật 91/2025/QH15 cùng Nghị định 356/2025/NĐ-CP, Luật PCRT 2022 Điều 38 (lưu hồ sơ ít nhất 5 năm). Các phần khác viết ở mức nguyên lý.
- **Kiểm tra (trong vrepo):** `node --check js/data/sdlc.js` OK; `node scripts/build-light-index.js` OK; `node scripts/validate.js` ra "OK — không có lỗi.", không có lỗi/cảnh báo nào cho sdlc.js; `find-nodiac` không có dòng nào của sdlc-015. Chưa chạy `check-owned.js` vì vrepo không phải git repo; đã chạy tay từng bước nó làm (cú pháp, CJK, validate).

### Review phản biện (Claude, 31/12/2026)

| id | lỗi | đã sửa |
|---|---|---|
| sdlc-015/analysis | The manual-review capacity math (30 × 7 h × 60 / 3 min = 4.200) said it used the average workload, but it was built on p50 2,9 min plus an unmeasured handover time. Review times are right-skewed (max 16 min), so the mean is above p50, and using p50 overstates capacity. The 4.200 figure also assumes the team is busy 100% of the time, and the text did not say so. | Added 'trung bình 3,0 phút' to the measured review time in beta-report.txt. The calculation row and G1 now cite this measured mean. Rewrote the 'Vì sao...' paragraph: capacity = total minutes / mean time per case, the mean is above p50 because the distribution is skewed, p95 is only for the lease, and 4.200 is a ceiling at 100% busy before breaks. 4.200, 8,4% and 7,4% are unchanged everywhere. |
| sdlc-015/analysis | campaign-forecast.txt adds '+0,4 lượt do quay lại', but the beta report says customers average 1,3 liveness attempts, which is only +0,3 calls. The G2 figure of 2,4 calls per case did not add up. | The forecast line now splits the +0,4 into 0,3 liveness re-takes (from the beta) plus 0,1 re-calls after transient errors. G2 = 2,4 and the 12 rps figure stay correct. |
| sdlc-015/design | The architecture flow diagram drew S3 inside 'group AWS VPC'. S3 is a regional service and does not run inside a VPC (only EKS, MSK and RDS do). | Changed the group to 'group AWS VPC: onb, k, w, rq'. |
| sdlc-015/test | The text says the fix is exponential backoff with jitter, but the Resilience4j YAML only enables exponential backoff, so there is no jitter. I could not confirm that turning on enable-exponential-backoff and enable-randomized-wait together in properties gives exponential-random backoff in every version. | Kept the valid YAML. Added a paragraph after it: the YAML gives 200 ms then 400 ms with no jitter. To be sure of jitter, set the interval function in code for the visionid instance, e.g. IntervalFunction.ofExponentialRandomBackoff(200, 2, 0.5), and check the behaviour for the Resilience4j version in use. |
| sdlc-015/deploy | The extra drill was described as '4/20 ca hết lease', right after the test stage recommended cases lasting 15–20 min. Every case longer than the 10-minute lease must expire, so 4 of 20 long cases expiring is impossible. | Rewrote it as: 20 cases, of which 4 were simulated to last 15–20 min. All 4 expired and the first reviewer got 409, as designed. The team judged the mechanism safe and left ONB-2207 in the backlog. This now matches the bugfix table row 'Kiểm thử'. |
| sdlc-015/deploy | Day-3 artifact and answer gave a vendor peak of 9 rps. At 25% traffic there were 7.940 cases that day, and 12% in the peak hour is about 16 cases/min, or under 1 rps at 2,4 calls per case. 9 rps would mean about 225 cases/min, which that volume cannot produce. | Changed golive-day3.txt to 'đỉnh 3 rps' and the day-3 decision bullet to 'vendor đỉnh 3 rps không 429'. |
| sdlc-015/bugfix | One long-term alert was 'p95 xử lý HIGH > 12 phút'. SOP v2 itself expects 10–20 min per HIGH case, so this alert would fire all the time after the SOP. | The alert now fires when HIGH p95 exceeds the assumption recorded in the design doc. After SOP v2 that assumption is 10–20 min, so the alert is set at 25 min, and the threshold changes whenever the assumption changes. |
| sdlc-015/bugfix | The incident fix said 'ConfigMap + rollout restart'. In the scenario's Argo CD GitOps setup, a manual ConfigMap edit gets overwritten back to the Git value, so the lease would return to 10 min. | Rewrote it as: change the value in the GitOps repo so Argo CD does not revert it, sync, then restart pods (about 5 minutes, applies to new claims). |
| sdlc-015/bugfix | There was a plausibility gap. SOP v2 started on 01/12 and HIGH p50 became 13,8 min, longer than the lease, so leases must have been expiring for 10 days. The answer never explained why the problem only surfaced on 11/12. | Added a bullet under 'Dẫn chứng'. On normal days the queue was quiet, so returned cases usually waited and the first reviewer often re-claimed the same case after the generic 'Lỗi hệ thống'. Staff treated this as a minor glitch, nobody opened a ticket, and there was no per-risk alert (ONB-2231). On campaign night, with 20 reviewers and a busy queue, someone else claimed a returned case within seconds. |
| sdlc-015/review | PR-1187.diff had a file header for application-sit.yml but none for the Java file, so the diff format was inconsistent. | Added the header '--- src/main/java/com/kitebank/onboarding/media/MediaUploadController.java'. With it, log.info is on line 17 of the artifact, which matches the Sonar hotspot at :17. |

**Còn lưu ý (chưa sửa, không phải lỗi chặn):**
- I did not run check-owned.js: vrepo is not a git repo and the task file lives in d:/Senior. I repeated its steps by hand: syntax, CJK, dollar-brace, validate and find-nodiac.
- Campaign night shows a vendor peak of 18 rps. At 2,4 calls per case that is about 450 cases/min for a short burst, above the forecast peak of 300/min but still under the worker's 576/min capacity. It is plausible for a KOL spike, so I left it. Lowering it would also mean editing the STAR story.
- The dev stage says the 409 CLAIM_LOST code exists so the console can show its own message, but in the bugfix the console shows the generic 'Lỗi hệ thống'. The scenario reads this as a frontend gap and lists it as a long-term fix, so I left it.
- Regulations checked again by WebSearch: Thông tư 25/2025/TT-NHNN (31/8/2025) does amend Thông tư 17/2024/TT-NHNN. Nghị định 356/2025/NĐ-CP (31/12/2025, in force 01/01/2026) guides Luật 91/2025/QH15 and replaces NĐ 13/2023. Sources disagree on the effective dates of TT 25, but the content gives no date, so it is fine. I did not re-check Luật PCRT 2022 Điều 38 (5-year retention); the writer reports checking it.
