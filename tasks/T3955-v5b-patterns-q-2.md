# T3955 — 8 câu hỏi Design Patterns (CJ-02 phần 2)

Status: DONE
Agent: kilo
Owns: `js/data/q-patterns.js`
After: T3954

8 câu khác phần 1 (đọc file trước): Adapter/Facade khi tích hợp legacy, Chain of Responsibility (filter chain), Proxy (Spring AOP, @Transactional), State machine nghiệp vụ, anti-pattern (God object, lạm dụng Singleton), refactor code bẩn sang pattern.

## Luật
- Đọc AGENTS.md trước. **Tiếng Việt CÓ DẤU đầy đủ.**
- Chỉ sửa file trong Owns. Cần đổi file khác (core, index.html, base.css, data-manifest) thì ghi đề xuất vào Notes, không tự sửa.
- File data: chỉ THÊM, không sửa/xoá mục có sẵn. Không backtick, không `${` trong template literal.
- Kiến thức phải đúng (Java 17/21/25, Spring Boot 3.x/4.x). Không chắc thì viết ở mức nguyên lý.
- KHÔNG commit, không git stash/checkout/reset.

## Nghiệm thu
`node --check` file sở hữu; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/<file này>` → `check-owned: OK`. KHÔNG commit.
Xong: đổi dòng `Status:` thành `Status: DONE`, Notes ghi id đã thêm.

## Notes
- Đã thêm 8 câu hỏi vào js/data/q-patterns.js: patterns-021 (Adapter tích hợp legacy, mid), patterns-022 (Facade tích hợp legacy, mid), patterns-023 (Chain of Responsibility / filter chain, senior), patterns-024 (Proxy, Spring AOP @Transactional, senior, góc khác patterns-005), patterns-025 (State machine đơn hàng, senior), patterns-026 (anti-pattern God Object, lead), patterns-027 (anti-pattern lạm dụng Singleton, lead), patterns-028 (refactor switch lớn sang Strategy, mid).
- Mỗi câu: **Tóm tắt**, giải thích thuật ngữ lần đầu, cái gì/tại sao cần/hoạt động thế nào, ví dụ code ~~~java (≤30 dòng), lỗi hay gặp, ví dụ đời thực có số liệu, trả lời mẫu phỏng vấn, > Senior tip, lỗi hay gặp khi trả lời, follow (3 câu), tags, refs (link đã kiểm tra).
- Đã chạy: node --check OK; node scripts/build-light-index.js; node scripts/build-related-index.js; node scripts/build-search-index.js; node scripts/validate.js → OK — không có lỗi.; node scripts/check-owned.js → check-owned: OK.
- Không backtick, không `${` trong nội dung đáp án; không commit; chỉ sửa file sở hữu.
Reviewed-by: kilo (T3955R)
