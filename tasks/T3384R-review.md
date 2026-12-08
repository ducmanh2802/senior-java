# T3384R — Fact-check nội dung mới của T3384

Status: DONE
Agent: opencode
Owns: `js/data/sd-problems.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3384 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Sửa trong js/data/sd-problems.js (mục mới sd-096 loyalty, sd-097 thu hộ hoá đơn của T3384; không chạm nội dung đã có ở HEAD):
- sd-096 guide Requirements: 'moteur chiến dịch marketing' (từ Pháp) → 'cơ chế chiến dịch marketing'.
- sd-096 guide Deep dive + segment chống gian lận: 'règles cảnh báo' → 'quy tắc cảnh báo' (2 chỗ).
- sd-096 followups[2]: ký tự Hàn '고객' → 'khách' ('...không oan khách tốt?').
- sd-096 ~~~seq: khai báo actors có 'Hàng đợi phân tích' nhưng bước sau dùng 'Hàng đợi' => 7 actors, vượt giới hạn 2–6, sơ đồ không vẽ được; đổi khai báo thành 'Hàng đợi'. Cả hai ~~~seq (sd-096, sd-097) đã chạy Diagram.parseSeq OK.
- Kiểm tra kỹ thuật (không chỉnh văn phong/dộ dài theo nhược nhiệm review): con số ước lượng (5,8 txn/s; ~180 GB 5 năm; ~5,5 triệu dòng báo cáo; ~3,5 txn/s; ~230 GB 7 năm; 2 triệu dòng sao kê/ngày), schema SQL, idempotency txnId, FEFO, conditional cập nhật wallet, đối soát không tự sửa — đúng, không sửa thêm.
- node --check js/data/sd-problems.js: OK. validate.js không báo lỗi nào gắn sd-problems.js.

BLOCKER (đã có trước, không phải do thay đổi này, không sửa được theo quy tắc 3/5/4 AGENTS.md):
- js/data/labs-gc.js (sở hữu tác nghiệp labs/gc khác) lỗi cú pháp tại lignes 11445-11446 (append lab-gc-056 bị gãy: dư chuỗi backtick-góp-']') làm crash scripts/build-light-index.js → index-light.js không sinh lại được.
- validate.js: 2 lỗi đã có trước — labs-gc.js 'lỗi cú pháp/chạy: Unexpected template string' và index-light.js 'đã cũ so với dữ liệu'. Không lỗi nào thuộc sd-problems.js.
- Đề xuất: tác giả labs-gc.js hoàn thành append (kết thúc đối tượng bằng '  }'), sau đó chạy node scripts/build-light-index.js rồi node scripts/validate.js.
