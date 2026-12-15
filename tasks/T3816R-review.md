# T3816R — Fact-check nội dung mới của T3816

Status: DONE
Agent: opencode
Owns: `js/data/q-spring-data.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3816 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

- `spring-146`: Sửa cơ chế `@ConditionalOnMissingBean` bị nói ngược (bean user cùng type thì auto-config nhường đường có chủ đích, không "conflict lúc startup"); bỏ gợi ý sai dùng `@Qualifier` để phân biệt bean trong điều kiện này (đúng là thuộc tính `name`); sửa cụm lẫn tiếng "với-user-configulation" và dấu chấm thừa; sửa khẳng định `@ConditionalOnProperty` khớp "relaxed binding rule" chung chung — annotation phải dùng canonical kebab-case (dashed notation), viết camelCase/UPPER_SNAKE_CASE có thể không khớp; sửa "dokument" → "tài liệu"; bỏ ma trận phiên bản Boot 2.7/3.0/3.1 đã hết hạn hỗ trợ, thay bằng các bản starter còn hỗ trợ.
- `spring-147`: Sửa ví dụ relaxed binding sai (`serverPort` không tự map vào `server.port` vì khác cấu trúc đường dẫn) thành mô tả canonical form đúng; sửa từ lẫn tiếng Pháp "publiques" → canonical constructor public, bỏ mệnh đề `@Nullable` gây hiểu nhầm; sửa "Lomboc" → Lombok và tách đúng rủi ro: hashCode đổi sau persist/HashSet mất tra cứu là chuyện của entity dùng `@Data`/`@EqualsAndHashCode`, record tự sinh equals/hashCode từ component (Lombok không áp `@EqualsAndHashCode` cho record, chỉ đổi nếu component mutable bị sửa); sửa Duration — số trần mặc định là millisecond, `@DurationUnit(ChronoUnit.SECONDS)` chỉ đổi mặc định khi không có hậu tố, bỏ `@DateTimeFormat` không phải cơ chế chuẩn hoá Duration; xoá câu cache penetration/DB không liên quan bị chèn vào, thay bằng hậu quả đúng (số trần tưởng là giây → 30ms → timeout sớm); sửa "temp object" → "đối tượng tạm thời".
- `spring-148`: Sửa tên tag chuẩn bịa (`http_method`, `http_route`, `status_class`) thành tag mặc định thật của `http.server.requests` (Boot 3/Framework 6: `method`, `uri` template, `status`, `outcome`, `error/exception` tuỳ convention); sửa naming convention (Prometheus đổi dấu chấm thành gạch dưới + thêm base unit); thay API MeterFilter bịa `denyTagKey`/`denyTagValues`/`maxTagValues` bằng API thật `ignoreTags`, `replaceTagValues`, `renameTag`, `maximumAllowableTags`, `maximumAllowableMetrics`; sửa exemplar: gắn `trace_id`/`span_id` (không phải "spId") vào mẫu histogram/timer, cần SpanContext + scrape OpenMetrics + bật `--enable-feature=exemplar-storage` trên Prometheus (opt-in), click-through cần cấu hình link ở tầng hiển thị — bỏ khẳng định phiên bản "Prometheus 2.40+"; sửa "dòng phòng defense" → "tuyến phòng thủ"; bỏ các ngưỡng vô căn cứ (sampling 10%, alert 100k/500k series, <10k series/service) thay bằng nguyên tắc theo ngân sách/baseline từng hệ thống.
- Kiểm tra: `node --check js/data/q-spring-data.js` đạt; `node scripts/check-owned.js tasks/T3816R-review.md` → `check-owned: OK (js/data/q-spring-data.js)`. `node scripts/validate.js` toàn cục hiện còn báo lỗi ở file không sở hữu do agent song song đang sửa dở trong cùng worktree (`quiz-spring.js: Unexpected identifier 'HTTP'` và `index-light.js` cũ vì dữ liệu của các agent khác đổi — phần sửa ở đây chỉ đổi nội dung đáp án, light index không chứa trường này); không sửa các file ngoài quyền sở hữu.
