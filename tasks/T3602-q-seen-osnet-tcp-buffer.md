# T3602 — 1 câu hỏi thật (Axon 2025): TCP/UDP, buffer size và kích thước gói tin

Status: DONE
Agent: (free)
Owns: `js/data/q-osnet.js`

Nguồn: bài kể 4 vòng phỏng vấn Backend tại **Axon** (Viblo, đăng 24/04/2025): session 3 (coding nâng cao + System/OS) hỏi về TCP/UDP, buffer size và data packet.
Topic **osnet** (đọc hết: đã có so sánh TCP vs UDP, Nagle, TIME_WAIT, FIN/RST, SYN flood, zero-copy — không lặp lại). Thêm 1 câu, level senior:
1. Gửi dữ liệu lớn qua socket: buffer size (SO_SNDBUF/SO_RCVBUF, tcp window, autotuning), MSS/MTU và phân mảnh, vì sao kích thước buffer ứng dụng (Java byte[] 8KB vs 64KB, BufferedOutputStream) ảnh hưởng throughput, bandwidth-delay product, khi nào UDP với datagram > MTU bị phân mảnh/mất, ví dụ đo (iperf, ss -tm, Recv-Q/Send-Q), cách chỉnh trong Java (Socket.setReceiveBufferSize, Netty ChannelOption) và pitfall (chỉnh sai làm tốn RAM theo số kết nối).
   seen: `seen: [{ company: 'Axon', year: 2025, round: 'technical', url: 'https://viblo.asia/p/4-vong-phong-van-tai-axon-ap-luc-bat-ngo-va-nhung-bai-hoc-khong-sach-vo-nao-day-m2vJPzooVeK' }]`

> **CẢNH BÁO GHI ĐÈ:** file này có thể đang chứa nội dung chưa commit của task khác. **Chỉ THÊM** bằng cách chèn object mới ngay trước dòng `);` cuối file, KHÔNG viết lại cả file, KHÔNG xoá/sửa object có sẵn. Trước khi đánh DONE: đếm số id trước và sau (`grep -c "id: '"`), số sau = số trước + số mục bạn thêm. Id luôn dùng nháy đơn.
> Đánh DONE bằng cách **sửa dòng `Status:` ở đầu file** (không thêm dòng Status mới ở cuối).
> Sơ đồ luồng nhiều bên (≥ 3 hệ thống): dùng khối `~~~seq` (cú pháp trong AGENTS.md mục 5).

## Quy tắc chung (bắt buộc)
- Đọc AGENTS.md mục 4, 5, 6 và 13 (`seen`). Người đọc: dev Java 4–8 năm chuẩn bị Senior/Lead, cần giải thích **từ gốc, rất chi tiết, có ví dụ đời thực**.
- **Chỉ THÊM** câu mới vào cuối mảng trong `js/data/q-osnet.js`; id tiếp nối số lớn nhất hiện có của topic (kiểm tra trùng id trước khi ghi). Không sửa câu cũ.
- TRƯỚC khi viết, đọc hết câu cùng topic để **không trùng ý**. Level: khoảng 25% mid / 55% senior / 20% lead (với ít câu thì chọn sao cho sát nhất).
- Mỗi đáp án: `**Tóm tắt:**` → các mục ### (cơ chế VÌ SAO, ví dụ/số liệu, bảng trade-off, pitfall production) → `### Ví dụ đời thực` → `### Trả lời mẫu khi phỏng vấn` (150–220 từ) → `> Senior tip:`. 3000–5000 ký tự. `follow` 2–3 câu.
- Mỗi câu có trường `seen` đúng như ghi bên dưới (URL đã được kiểm tra mở được). Không đổi tên công ty, không thêm nguồn khác, không đoán.
- Không backtick, không `${` trong template literal. Không chạy file .js trực tiếp, luôn dùng `node`. Đúng kỹ thuật Java 17/21, Spring Boot 3.x; không bịa API/flag; không chắc thì bỏ.

## Nghiệm thu
`node --check js/data/q-osnet.js`, `node scripts/build-light-index.js`, `node scripts/validate.js` → OK, rồi `node scripts/check-owned.js tasks/T3602-q-seen-osnet-tcp-buffer.md` → `check-owned: OK`. KHÔNG commit. Ghi Status: DONE + danh sách id mới vào Notes.

## Notes
- Thêm id mới: `osnet-041` (level senior, topic osnet, seen: Axon 2025, URL Viblo).
Reviewed-by: kilo (T3602R)
