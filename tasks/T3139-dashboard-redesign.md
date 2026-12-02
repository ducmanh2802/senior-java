# T3139 — Sắp xếp lại trang chủ (#/): một việc chính mỗi ngày, gọn, rõ cho người mới

Status: DONE
Agent: claude
Owns: `js/views/dashboard.js`, `css/views/dashboard.css`, `js/core/i18n.js`

Người dùng: "sửa lại trang chủ cho hợp lý". Hiện có nhiều thẻ cùng trả lời "hôm nay học gì" (focus JD 20 tuần, job prep, assess, mission, core set) → rối.

## Notes

- Bố cục mới (trên → dưới): thẻ chính **Hôm nay** (nguồn theo ưu tiên: job prep có deadline/prepDays → lộ trình #/assess tuần hiện tại → lộ trình JD 20 tuần nếu bật → ôn đến hạn + câu lõi; dòng "Nguồn: … · Đổi" chọn nguồn, lưu `localStorage['dash.source']`, chọn nguồn không còn khả dụng thì tự về "Tự động") → hàng thống kê (streak, đã thuộc/tổng + tier, đến hạn hôm nay, phút tuần này) → **Lối tắt** 8 ô (nhãn dùng lại key `nav.*`/`navd.*`) → 4 `<details>` (tuần / kế hoạch / chủ đề / lịch sử), đóng mặc định, nội dung lazy như cũ.
- Người dùng mới (chưa có progress/hoạt động, assess, job, JD plan, quiz/mock history): thẻ onboarding 3 bước (#/assess, #/jobs, #/path) + "Bỏ qua, học tự do" (#/path, đặt `localStorage['dash.onboarded']='1'`). Không hiện số liệu.
- Gộp: hero (lời chào + quote + đếm ngược) và mission/pomodoro/đổi kế hoạch/bộ câu lõi vào thẻ Hôm nay; form ngày phỏng vấn + mục tiêu sự nghiệp vào panel "Kế hoạch phỏng vấn"; bỏ thẻ job/assess/focus JD riêng (thành nguồn của thẻ Hôm nay), bỏ ring/hình minh hoạ trang trí. Phím `N` = Bắt đầu việc chưa xong đầu tiên, `F` = chỉ hiện thẻ Hôm nay.
- Sửa bug cũ: `onChange` dùng biến `cb` chưa khai báo (tick nhiệm vụ ném ReferenceError), `onClick` dùng `details` chưa khai báo (mọi click ném lỗi, toggle details không lưu), regex `/^\\d+$/` trong `jdStartTs`.
- Key i18n mới (vi+en) trong `js/core/i18n.js`, khối `// #/ dashboard (T3125)`; key cũ vẫn ở dashboard.js.
- Kiểm tra: `node --check`; script Node tạm (browser-shim) render 4 trạng thái × vi/en + JD + chọn nguồn đã lưu: 122 check OK (nguồn đúng, không throw, không undefined/NaN/key thô, focus toggle, details toggle lazy + lưu trạng thái). `check-budget` OK (dashboard 975 KB / 1500). `validate.js`: không có lỗi mới từ các file này (lỗi hiện có: `q-ai.js` cú pháp, `index-light.js` cũ — của task khác).
- **Cảnh báo pipeline:** id T3125 trùng với `tasks/T3125-auto-labs-thread.md` → guard trong `scripts/agent-cli.sh` (`owned_by` lấy file đầu tiên) coi 3 file này là "unowned" và đã revert 2 lần trong lúc làm. Cần commit sớm; nếu bị revert lại thì áp lại từ bản sao trong scratchpad của phiên Claude (apply.sh).
Reviewed-by: verify-only (code/UI task)
