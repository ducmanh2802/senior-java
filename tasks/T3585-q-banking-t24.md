# T3585 — 6 câu tích hợp Corebanking T24 / Payment hub / kênh số vào js/data/q-banking.js

Status: DONE
Agent: (free)
Owns: `js/data/q-banking.js`

## Vì sao
Người học chuẩn bị phỏng vấn vị trí phát triển ứng dụng ngân hàng số (full stack Java) ở ngân hàng Việt Nam: JD yêu cầu tích hợp kênh số với **Corebanking T24 (Temenos)**, Payment hub, BPM/ECM, quản trị rủi ro, hỗ trợ vận hành sự cố.

## Việc cần làm
Thêm 6 câu topic `banking`, id nối tiếp (`node scripts/qtool.js list js/data/q-banking.js`). File đã có ~11 chỗ nhắc T24: đọc trước, **không trùng ý**. Level: 1 mid, 4 senior, 1 lead. Chủ đề:
1. Kiến trúc tích hợp kênh số (mobile/internet banking, teller) với T24: qua ESB/integration layer, OFS, web service/API (Temenos Integration Framework / IRIS), vì sao không gọi thẳng core từ app; anti-corruption layer — senior
2. Gọi T24 chuyển tiền bị timeout: tiền đã trừ hay chưa? Idempotency key, gọi lại để tra cứu trạng thái (inquiry) thay vì retry mù, trạng thái PENDING/UNKNOWN, đối soát cuối ngày — senior
3. Core chạy COB (Close of Business) cuối ngày hoặc bảo trì: kênh số vẫn nhận giao dịch thế nào (store-and-forward, hàng đợi JMS/Kafka, giới hạn hạn mức, thông báo khách) — senior
4. Payment hub và chuyển tiền liên ngân hàng NAPAS 247: luồng nội bộ vs liên ngân hàng, tra cứu tên người nhận, hoàn tiền/đảo giao dịch (reversal), đối soát với NAPAS — senior
5. Maker/checker, hạn mức giao dịch, xác thực (OTP/Smart OTP/sinh trắc học theo quy định an toàn ngân hàng số), audit log: thiết kế phân quyền và luồng duyệt cho kênh KHDN — mid
6. Hỗ trợ vận hành khi kênh số lỗi diện rộng giờ cao điểm (core chậm, hàng đợi dồn): quy trình xử lý sự cố, circuit breaker, bulkhead, thông báo, post-mortem; vai trò "chuyên gia" giữa dev, vận hành và nghiệp vụ — lead

Yêu cầu nội dung (AGENTS.md mục 5–6):
- Ngân hàng, công ty trong ví dụ là **hư cấu**. Không bịa API/tên module T24 không chắc chắn; chỗ nào không chắc thì mô tả ở mức khái niệm (ví dụ "lớp tích hợp của core") và viết ít lại nhưng đúng.
- Mỗi câu có **ít nhất một `~~~seq`** (luồng App → Channel service → ESB → T24 / NAPAS) hoặc `~~~flow` (kiến trúc), code Java ngắn khi hợp (idempotency, inquiry sau timeout), bảng trade-off, `### Ví dụ đời thực` có số liệu, `### Trả lời mẫu khi phỏng vấn`, `> Senior tip:`.
- `refs` 1–3 link chính thức (docs.temenos.com nếu chắc tồn tại, napas.com.vn, martinfowler.com…). Chạy `node scripts/check-links.mjs js/data/q-banking.js`, bỏ link lỗi.

## Kiểm tra
`node scripts/build-light-index.js`, `node scripts/validate.js` → OK.

## Notes
- Đã thêm 6 câu nối tiếp banking-145..150 vào `js/data/q-banking.js` (đúng tỉ lệ 1 mid / 4 senior / 1 lead): 145 senior kiến trúc kênh số ↔ T24 qua ESB/integration, OFS, web service, ACL, timeout budget (góc khác banking-045 số cũ ở saga/canonical); 146 senior timeout sau OFS, UNKNOWN + inquiry chỉ-đọc + đối soát/suspense cuối ngày (khác 073 ở mốc kết luận NOT_FOUND và cửa sổ chờ); 147 senior COB/bảo trì store-and-forward, so sánh JMS/Kafka, kiểm tra lại số dư lúc drain, điều tiết tốc độ xả + TTL + queue lag (khác 074 ở khâu xả hàng); 148 senior Payment hub vs core, định tuyến nội bộ/NAPAS 247, tra cứu tên người nhận, reversal, đối soát NAPAS; 149 mid maker-checker KHDN cưỡng chế ở server, ma trận hạn mức, Smart OTP/sinh trắc theo mức rủi ro, audit log append-only, ví dụ trả lương file; 150 lead quy trình sự cố diện rộng (commander → circuit breaker/bulkhead → suy giảm + thông báo → phục hồi bằng đối soát → post-mortem), có ~~~flow.
- Mỗi câu: mở đầu **Tóm tắt:**, giải thích thuật ngữ lần đầu + ví dụ đời thường, ~~~seq (150 thêm ~~~flow), bảng trade-off, code Java ngắn, ### Ví dụ đời thực (Ngân hàng Ánh Dương hư cấu, có số liệu), ### Trả lời mẫu khi phỏng vấn, > Senior tip:, follow=3. Độ dài 6.500–7.700 ký tự/câu. Không bịa tên hàm/module T24: chỉ mô tả vai trò OFS/web service/enquiring ở mức khái niệm, có ghi rõ trong câu 145.
- Refs: 7 link đã kiểm bằng `node scripts/check-links.mjs q-banking.js` → hỏng 0, cảnh báo 0 (microservices.io ACL + Saga, kafka.apache.org, napas.com.vn, OWASP Authentication Cheat Sheet, sre.google incident-response, Resilience4j CircuitBreaker docs). Hai link martinfowler.com gốc trả 404 và resilience4j.io không tồn tại (ENOTFOUND) nên đã thay bằng link đã kiểm chứng ở trên.
- Kiểm tra: `node --check js/data/q-banking.js` OK; `node scripts/check-owned.js tasks/T3585-q-banking-t24.md` → "check-owned: OK (js/data/q-banking.js)". Chạy `node scripts/validate.js` toàn cục: **không có lỗi nào thuộc banking-145..150** (chỉ còn cảnh báo cũ banking-141..144 ngắn <1500 ký tự của lượt trước).
- BLOCKER ngoài phạm vi (không tự sửa vì không sở hữu file, theo AGENTS mục 2.3): `node scripts/validate.js` toàn cục chưa in OK và `node scripts/build-light-index.js` crash do `js/data/q-patterns.js` của task khác đang hỏng cú pháp (Unexpected identifier tại patterns-002, đã chờ kiểm tra nhiều lần vẫn hỏng) + các lỗi sẵn có ngoài phạm vi (labs-incident.clean.js chưa khai báo manifest; lessons-jvm-040/044/045/046). Hệ quả: `index-light.js`, `related-index.js`, `search-index.js` chưa sinh lại được (build crash khi load q-patterns.js). Integrator cần: sửa cú pháp q-patterns.js của chủ sở hữu nó, rồi chạy `node scripts/build-light-index.js` (+ build-related/search-index nếu validate yêu cầu) và `node scripts/validate.js` lại để xác nhận toàn cục OK.
- Rà soát lượt chạy lại (trước khi chốt DONE): đọc lại toàn bộ banking-145..150, giữ nguyên nội dung; sửa 2 lỗi nhỏ do lượt trước để sót — banking-145: "Ch coupling" → "Coupling (ràng buộc chặt)"; banking-150: định nghĩa p95 (đã sửa thành mức trễ mà 95% số lệnh nhanh hơn). Đã chạy lại `node scripts/check-links.mjs q-banking.js` → 7 link, hỏng 0, cảnh báo 0; `node scripts/check-owned.js tasks/T3585-q-banking-t24.md` → OK; `node scripts/validate.js` mới nhất: không có lỗi thuộc banking-145..150, các lỗi còn lại đều ở file ngoài phạm vi sở hữu (q-patterns.js, lessons-jvm.js, labs-incident.clean.js, index-light.js cũ do build crash ở q-patterns.js như đã nêu trên).
Reviewed-by: kilo (T3585R)
