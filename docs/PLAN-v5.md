# Kế hoạch v5: lấp các vòng phỏng vấn còn thiếu, sửa luồng học, audit dần

Ngày lập: 2026-12-17. Nguồn: các báo cáo trong `docs/drafts/plan-v5/` (2 báo cáo phân tích của Claude, 6 báo cáo audit của agent free và `seen-map-1.md`).

## 1. Hiện trạng

App đã có 35 view, 3583 câu hỏi, 3934 câu trắc nghiệm, 620 bài học, 324 lab, 171 bài thuật toán, 121 đề system design, 57 bài sửa bug và 48 công ty. Phần kiến thức đã dày. Điểm yếu nằm ở ba chỗ:

- **Mô phỏng vòng phỏng vấn.** App mạnh ở vòng hỏi đáp kỹ thuật, nhưng mỏng ở các vòng khác: HR screening, project deep-dive, online assessment có giờ, SQL viết query tự chấm, take-home, code review, coding có dùng AI và đàm phán offer.
- **Luồng học.** Deep link giữa các view bị gãy. Vòng "biết chỗ yếu → ôn lại" bị đứt. Có quá nhiều nơi lập kế hoạch. Chỉ số "sẵn sàng" tụt mỗi khi thêm nội dung.
- **Hiệu năng.** `js/data` nặng khoảng 66 MB. Nhóm `questions` 26,7 MB, `lessons` 13 MB, `quiz` 8,2 MB. `index-light.js` (646 KB) tải trên mọi route.

## 2. Đợt 1 (xong 2026-12-16 → 17, T3879–T3895)

- 30 câu vòng HR/manager tiếng Việt và 6 câu "nên hỏi ngược gì" (q-soft.js).
- 8 bài machine coding có yêu cầu mở rộng (algo.js).
- Mock: nút chạy test, luồng clarify → approach → code → test, sửa mock theo công ty.
- Sửa deep link quiz/dashboard. Mục "Hôm nay" tự đánh dấu xong.
- 6 báo cáo audit, cùng bảng đối chiếu bài review phỏng vấn thật → câu hỏi (seen-map-1).

**Cần người dùng test UI:** `#/mock`, `#/companies`, `#/quiz/<topic>`, dashboard.

## 3. Audit phải được kiểm chứng trước khi làm

Một số kết luận audit của agent free sai so với số đếm thật, nên không giao:

| Mục | Kết luận audit | Thực tế |
|---|---|---|
| CJ-01 | "Java 25 gắn nhãn LTS là sai" | Java 25 (09/2025) là bản LTS. Giữ nguyên nội dung |
| CF-01 | JPA chỉ có 2 bài học | Có 40 bài học track jpa |
| CF-02 | Security chỉ có 8 câu trắc nghiệm | Có 87 câu |
| CA-08 | AWS không có trắc nghiệm | Có 143 câu |

Quy tắc từ nay: mỗi đợt có một task kiểm chứng audit (đếm lại bằng node). Mục nào sai thì ghi vào bảng này.

## 4. Đợt 2 (agent free, T3954–)

| Việc | Nguồn | File |
|---|---|---|
| 16 câu patterns (2 task) | CJ-02 | q-patterns.js |
| 8 câu osnet | CA-06 | q-osnet.js |
| 2 bài học Reactive/WebFlux + R2DBC | CF-09 | lessons-spring.js |
| 4 STAR story mentoring/thuyết phục | CS-06 | star-stories.js |
| 3 đề system design mid + fintech VN | CA-04 | sd-problems.js |
| Gắn nhãn `seen` theo seen-map-1 (chỉ dòng có url) | IR-15 | q-api, q-java, q-devops, q-osnet, q-security, q-sql |
| Đối chiếu bài review phỏng vấn thật → câu hỏi, 20 bài tiếp theo | IR-15 | seen-map-2.md |
| Kiểm chứng audit đợt 1 | §3 | audit-verify-1.md |

## 5. Đợt 3+ (integrator, làm khi có token)

- **Hiệu năng (TP-01, TP-02, TP-05, TP-06):** nạp quiz/lessons theo topic thay vì cả nhóm, nạp `search-index.js` khi bấm tìm, tách `index-light`.
- **Retag quiz (CA-02):** cần kiểm xem nhóm `quiz-cca*`/`ccap`/`ccao`/`ccdv` có gán nhầm topic `claude` không. Sau đó cân lại thống kê.
- **Các vòng phỏng vấn mới, mở rộng view có sẵn và không thêm mục menu:** project deep-dive (IR-04, `career`), online assessment có giờ (IR-01, `exam`), AI interview theo loại vòng HR/behavioral/system design (IR-03, cần sửa prompt trong api), loop theo vòng (IR-02, `rounds.js`).
- **UX:** vòng chỗ yếu → ôn lại (UX-02), ôn SRS nhẹ trên mobile (UX-03), gộp các nơi lập kế hoạch (UX-07), sửa công thức "sẵn sàng" (UX-12), menu có tab Phỏng vấn (UX-08).
- **API (TA-01…TA-11):** đã dùng 11/12 function. Không thêm function mới, chỉ gộp. Thêm timeout phía client, test cho api, xác nhận lại khi xoá tài khoản.
- **Lesson track mới (CS-01, CA-01):** behavioral, english, remote, scenario. Cần integrator thêm file vào `data-manifest.js` trước, rồi giao agent free viết.

## 6. Việc người dùng cần làm

- Test UI các màn của đợt 1.
- Chạy SQL `passcode_usage` trên Supabase. Thêm rule rate-limit trong Vercel Firewall.

## 7. Không làm

- Thêm view hay mục menu mới: đã có 35 view, chỉ mở rộng view có sẵn.
- Thêm Vercel function mới: còn đúng 1 chỗ.
- Sửa câu có sẵn chỉ để rút ngắn đáp án (CF-04): rủi ro mất nội dung, lợi ích thấp.

## 8. Chỉ số theo dõi

- Số câu có `seen` (hiện khoảng 14).
- Số vòng phỏng vấn có bài luyện tự chấm.
- KB tải trên mobile cho `#/quiz` và `#/learn`.
- Tỉ lệ task audit bị kiểm chứng là sai.
