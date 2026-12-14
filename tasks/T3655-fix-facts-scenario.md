# T3655 — Sửa lỗi scenario-206 (Kafka heartbeat, EOS vs outbox)

Status: DONE
Agent: (free)
Owns: `js/data/q-scenario.js`

Review nội dung (2026-12-14): **scenario-206** nói mất mạng 5 giây gây heartbeat timeout, nhưng session.timeout.ms mặc định 45 giây từ Kafka 3.0 (KIP-735); rebalance hay gặp hơn là do vượt max.poll.interval.ms (xử lý batch quá lâu). Đáp án gộp transactional outbox với Kafka exactly-once: EOS (transactional producer + read_committed) chỉ bao phủ đọc-xử lý-ghi TRONG Kafka, KHÔNG bao phủ ghi DB; ghi DB cần idempotent consumer / bảng dedup (phần dedup bằng DB giữ nguyên, đúng). Sửa cơ chế, ví dụ và trả lời mẫu cho khớp.

## Luật
- Đọc AGENTS.md (mục 4–6; mục 5 markup: không backtick, không ký hiệu đô-la + ngoặc nhọn trong template literal).
- Task sửa lỗi: được sửa nội dung có sẵn của ĐÚNG các id nêu trên; không xoá mục, không đổi id, số mục trước/sau bằng nhau. Đọc bằng `node scripts/qtool.js show <file> <id>`, KHÔNG đọc cả file.
- Chỉ sửa chỗ sai và phần bị kéo theo (ví dụ đời thực, trả lời mẫu dựa trên nhận định sai). Không chắc thì viết ở mức nguyên lý, bỏ chi tiết.
- Không commit.

## Nghiệm thu
`node --check` file; `node scripts/build-light-index.js`; `node scripts/validate.js` → OK; `node scripts/check-owned.js tasks/<file task này>` → OK.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa`.

## Notes
| id | lỗi | đã sửa |
|---|---|---|
| scenario-206 | "mất mạng 5 giây → heartbeat timeout" sai: session.timeout.ms mặc định 45s từ Kafka 3.0 (KIP-735), mất mạng 5s không gây rebalance | Đổi thành "xử lý batch quá lâu vượt max.poll.interval.ms (mặc định 5 phút)" — nguyên nhân rebalance phổ biến thực tế |
| scenario-206 | Ví dụ đời thực: "GC pause 8 giây (> session.timeout.ms=6s)" sai hai lần (timeout 45s, không phải 6s; GC 8s không vượt 45s) | Sửa thành "logic nghiệp vụ gọi HTTP chậm 30s/record, vượt max.poll.interval.ms=300000 (5 phút)" |
| scenario-206 | EOS được trình bày như bao phủ cả ghi DB ("transactional outbox + idempotent consumer + EOS") — thực tế EOS chỉ atomic ghi topic Kafka + commit offset, KHÔNG bao phủ ghi DB | Làm rõ: **Idempotent consumer (dedup DB) là lớp duy nhất bảo vệ ghi DB**. EOS (Lớp 3) chỉ cho ghi topic Kafka nội bộ. Bổ sung hàng "Bao phủ" trong bảng so sánh, Pitfall "Nhầm lẫn EOS bao phủ DB", và nhấn mạnh trong Tóm tắt / Trả lời mẫu / Senior tip |
| scenario-206 | Trả lời mẫu phỏng vấn nói "instance chết" mơ hồ, không phân biệt heartbeat vs max.poll.interval.ms | Cập nhật trả lời mẫu: nêu rõ "nguyên nhân rebalance phổ biến nhất là xử lý quá lâu vượt max.poll.interval.ms (mặc định 5 phút), không phải mất mạng gây heartbeat timeout (session.timeout.ms mặc định 45 giây từ Kafka 3.0)" |
| scenario-206 | Thiếu thuật ngữ max.poll.interval.ms và session.timeout.ms trong mục Thuật ngữ | Thêm định nghĩa cả hai, so sánh mặc định (45s vs 5 phút), nêu KIP-735 |
| scenario-206 | Tag thiếu max.poll.interval.ms | Thêm tag `max.poll.interval.ms` |
Reviewed-by: kilo (T3655R)
