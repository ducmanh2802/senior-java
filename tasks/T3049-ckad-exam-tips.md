# T3049 — #/ckad: "Kinh nghiệm thi thật" + tài nguyên luyện + sơ đồ kiến trúc cluster

Status: TODO
Agent: kilo
Owns: `js/views/ckad.js`, `css/views/ckad.css`

Từ review của người vừa thi CKAD (12/2026). Thêm vào trang tổng quan `#/ckad` (giữ nguyên mọi phần hiện có: video nhúng, ô bài làm, Killercoda…):

1. Thẻ **"🧭 Kinh nghiệm phòng thi"** (markup qua `App.md`):
   - Môi trường thi: remote desktop có sẵn VSCodium + terminal; **mỗi câu là một terminal/SSH riêng vào cluster khác** → alias/export đặt trong shell sẽ mất khi sang câu mới. Mẹo: đầu giờ mở file text, soạn sẵn khối alias (alias k=kubectl, export do="--dry-run=client -o yaml", export now="--force --grace-period 0", source <(kubectl completion bash), complete -o default -F __start_kubectl k) rồi dán vào mỗi terminal mới; luôn chạy lệnh đổi context/ssh ghi ở đầu câu.
   - Proctoring checklist: bàn trống (chỉ laptop + chuột), quay camera quanh phòng, trên + dưới bàn, chỉ vị trí đặt điện thoại; **giữ mặt luôn trong khung hình** (ngồi trượt xuống ghế sẽ bị nhắc); không đọc to đề.
   - Lộ trình ôn mẫu: 1 khoá lý thuyết → lab nhiều (KodeKloud mạnh về lab) → mock (8–10 đề) → 2 phiên killer.sh đi kèm voucher thi để quen áp lực thời gian và giao diện.
   - Tiết kiệm: phí thi cao; chờ đợt giảm giá của Linux Foundation (thường quanh Black Friday / Cyber Monday).
2. Thẻ **"📚 Tài nguyên luyện thêm"** (link mở tab mới, rel=noopener), chỉ các link sau (đã kiểm tra tồn tại):
   - https://github.com/TiPunchLabs/ckad-dojo — 20 đề mock miễn phí sát format thi
   - https://killer.sh — simulator chính thức (2 phiên đi kèm khi mua kỳ thi)
   - https://killercoda.com/playgrounds/scenario/kubernetes — terminal miễn phí
   Kiểm tra lại mỗi link bằng `curl -sIL <url> | head -1` trước khi thêm; link nào không 200 thì bỏ.
3. Thẻ **"🧩 Ngoài phạm vi CKAD: vì sao Pod chạy được trên node?"**: 2 sơ đồ `~~~flow` (cú pháp trong `docs/DIAGRAMS.md`) + giải thích ngắn từng bước: (a) thành phần control plane (kube-apiserver, etcd, kube-scheduler, kube-controller-manager) và node (kubelet, container runtime, kube-proxy), dùng `group`; (b) luồng `kubectl apply -f deploy.yaml` → apiserver ghi etcd → Deployment controller tạo ReplicaSet → ReplicaSet controller tạo Pod → scheduler gán node → kubelet watch thấy Pod → runtime kéo image, chạy container → status ghi ngược về apiserver. Đúng kỹ thuật Kubernetes hiện hành.

## Luật
AGENTS.md mục 5, 7: escape `App.esc`, CSS selector bắt đầu `.view-ckad`, chỉ biến màu, responsive 360px. Không sửa file khác. Không commit, không mở trình duyệt.
Nghiệm thu: `node --check js/views/ckad.js`; script Node tạm với `scripts/browser-shim.js` render `[]` không throw, HTML có `<svg` (sơ đồ flow), không `undefined`/`NaN`; xoá script tạm; `node scripts/validate.js`.
Xong: `Status: DONE` + Notes.

## Notes
