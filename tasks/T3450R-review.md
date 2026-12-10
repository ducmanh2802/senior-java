# T3450R — Fact-check nội dung mới của T3450

Status: DONE
Agent: opencode
Owns: `js/data/quiz-osnet.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3450 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Fact-check các mục MỚI qz-osnet-031..040 (không đụng nội dung đã có ở HEAD, giữ nguyên đáp án dự kiến; chỉ sửa diễn đạt sai kỹ thuật trong option/explain của chính các mục mới). Lỗi đã sửa theo từng id:

- **qz-osnet-031:** Bỏ khẳng định sai "Socket.setKeepAlive(true) bật mặc định trên một số JDK" — {{SO_KEEPALIVE}} khởi tạo FALSE (Java docs); tên bịa {{StandardSocketOptions.TCP_KEEPALIVE}} không tồn tại, đúng là {{SO_KEEPALIVE}} ở StandardSocketOptions và {{jdk.net.ExtendedSocketOptions.TCP_KEEPIDLE/TCP_KEEPINTERVAL/TCP_KEEPCOUNT}} (Java 11+). Nêu rõ tcp_keepalive_* chỉ có tác dụng khi socket bật SO_KEEPALIVE; sửa mốc tính probe ở phương án B và "peer crash không gửi FIN" (tiến trình chết vẫn gửi FIN).
- **qz-osnet-032:** Gỡ khẳng định FIPS/PCI bắt buộc AES-256 (chỉ là chính sách tùy tổ chức); bổ sung sắc thái ChangeCipherSpec ở TLS 1.3 chỉ còn là CCS giả tương thích middlebox (RFC 8446 App. D.3), không dùng đổi cipher state.
- **qz-osnet-033:** Sửa ví dụ triển khai priority: bỏ cáo buộc h2o dùng heuristic riêng; ghi đúng RFC 9113 deprecate tín hiệu priority của RFC 7540 (thay bằng RFC 9218) và dẫn chứng comment trong code Envoy "do not do anything with stream priority".
- **qz-osnet-034:** Lỗi nặng nhất — quy tắc ndots nói ngược: FQDN không dấu chấm cuối ({{payment.namespace.svc.cluster.local}} = 4 chấm < ndots mặc định 5 của K8s) vẫn bị thử search-domain trước, không phải "≥1 chấm là thử trực tiếp". Đổi phương án đúng thành FQDN tuyệt đối có dấu chấm cuối; sửa dẫn giải phương án D (ndots:1 không giới hạn còn 1 search domain).
- **qz-osnet-035:** Bỏ mệnh đề sai "memory.current = RAM + swap" — cgroup v2 tách accounting RAM/swap (khác memsw của v1), memory.max chỉ so với memory.current RAM; làm rõ UseContainerSupport chỉ dùng memory.max tính heap qua MaxRAMPercentage khi không đặt -Xmx.
- **qz-osnet-036:** Tiền đề sai kill-9: tiến trình peer chết trên máy còn sống vẫn khiến kernel gửi FIN/RST và epoll báo; chỉ mất mát im lặng (mất điện/đứt mạng, không gói nào đến) mới cả ET lẫn LT đều im lặng — sửa câu hỏi và explain theo hai trường hợp này. Sửa EPOLLRDHUP: phải đăng ký trong interest mask, chỉ báo shutdown phía ghi (FIN) chứ không phải RST; EPOLLHUP/EPOLLERR luôn được báo không cần đăng ký. Bổ sung theo phiên bản: Netty 4.1 native epoll mặc định ET, Netty 4.2 luôn LT (EpollMode deprecated).
- **qz-osnet-037:** Phương án C cũ thực chất ĐÚNG (BBRv1 lost-insensitive gây bất công với CUBIC trong nhiều điều kiện buffer) nhưng explain chối bằng lý do "vấn đề-known" — viết lại C thành khẳng định sai ngược lại (BBRv1 luôn công bằng, cùng giảm cwnd khi loss) để đáp án [0,1] đứng vững. Sửa chi tiết ProbeBW/Drain (gain 1.25/0.75...; cwnd thường 2×BDP, ProbeRTT 0.5×BDP).
- **qz-osnet-038:** Sửa điều kiện quyền của {{pidfd_getfd}}: không phải "cần CAP_SYS_ADMIN (root)" tuyệt đối mà là kiểm tra ptrace PTRACE_MODE_ATTACH_REALCREDS (cùng UID/dumpable hoặc CAP_SYS_PTRACE, chịu Yama ptrace_scope) + pidfd + biết số fd đích; ghi nhận điểm "không cần cooperation" của pidfd_getfd là đúng theo man page. Bỏ ví dụ gán SCM_RIGHTS cho nginx/Redis/Envoy (không đúng cơ chế của nginx), thay bằng systemd socket activation/master-worker tự cài đặt.
- **qz-osnet-039:** Sửa mẫu số: ratio tính trên dirtyable memory chứ không phải toàn bộ RAM; nêu điều kiện ẩn (đĩa flush chậm hơn 500MB/s) của mốc thời gian 13s/26s; nói đúng vai trò dirty_expire_centisecs (chặn tuổi dirty tối đa, data quá tuổi được flush ở lượt thức dậy kế tiếp).
- **qz-osnet-040:** {{SO_REUSEPORT_LB}} là tên của FreeBSD, không phải Linux — thay bằng cơ chế Linux thật {{SO_ATTACH_REUSEPORT_EBPF}} (UDP 4.5+, TCP 4.6+; SK_REUSEPORT từ 4.19) và sửa explain: BPF tự chọn socket chứ kernel không tự least-loaded, bỏ cáo buộc Envoy/nginx/HAProxy hỗ trợ sẵn. Sửa mốc UDP: SO_REUSEPORT dùng TCP+UDP từ Linux 3.9, 4.5/4.6 là mốc của BPF selection.

Kiểm chứng: {{node --check js/data/quiz-osnet.js}} OK; {{node scripts/validate.js}} không báo lỗi nào cho quiz-osnet.js (osnet đếm 40 trắc nghiệm). Toàn cục validate vẫn exit 1 do các file dở dang của agent khác trong cùng worktree ({{lessons-microservices.js}}, {{lessons-osnet.js}} lỗi cú pháp, kéo theo path.js/index-light.js) — kiểm tra {{bash scripts/verify-staged.sh HEAD}} cho OK, xác nhận lỗi không thuộc HEAD cũng không thuộc task này. Integrator chạy lại validate + {{node scripts/build-light-index.js}} sau khi các file kia hoàn thiện. Không chạy git commit.
