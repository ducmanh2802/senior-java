# T4771 — Sửa API bịa trong jvm-099 (q-concurrency-jvm.js)

Status: DONE
Agent: kilo
After: T4769
Owns: `js/data/q-concurrency-jvm.js`

Reviewer phản biện của T4758 (31/12/2026) phát hiện **jvm-099** có đoạn code dùng API không tồn tại:

~~~
import org.springframework.aot.hint.predicate.HintsPredicates;
hints.reflection().registerType(HintsPredicates.onPackage("com.app.dto"));
~~~

`HintsPredicates` không có `onPackage`, và `ReflectionHints.registerType(...)` không nhận predicate (predicate chỉ dùng để **kiểm tra** hint trong test, ví dụ `RuntimeHintsPredicates.reflection().onType(...)`). Sửa thành code đúng của Spring Framework 6.x, ví dụ đăng ký từng class: `hints.reflection().registerType(OrderDto.class, MemberCategory.INVOKE_DECLARED_CONSTRUCTORS, MemberCategory.INVOKE_PUBLIC_METHODS)` trong một `RuntimeHintsRegistrar`, hoặc `@RegisterReflectionForBinding(OrderDto.class)`. Muốn quét cả package thì nói rõ phải tự quét class lúc build (ví dụ `ClassPathScanningCandidateComponentProvider` trong registrar), không có API một dòng. Sửa phần chữ xung quanh nếu nó mô tả API bịa đó.

## Luật
- Đọc AGENTS.md trước (mục 4, 5, 6). Viết tiếng Việt có dấu.
- **Chỉ sửa jvm-099**, chỉ phần sai. Không đổi id, không xoá mục, không sửa file khác. Đếm số câu trước/sau bằng nhau.
- Không backtick, không `${`. Đọc bằng `node scripts/qtool.js show js/data/q-concurrency-jvm.js jvm-099`.
- Không chắc API thì kiểm bằng `"/c/Program Files/Java/jdk-17/bin/javap"` trên jar Spring nếu có trong `~/.m2`, nếu không thì viết ít lại nhưng đúng.

## Nghiệm thu
`node --check js/data/q-concurrency-jvm.js`; `node scripts/qtool.js check js/data/q-concurrency-jvm.js jvm-099`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4771-fix-api-jvm-099.md` → `check-owned: OK`. KHÔNG commit.
Xong: `Status: DONE` + Notes ngắn.

## Notes
- Claude 31/12/2026: tạo task từ "remaining concerns" của review T4758. After T4769 vì T4769 đang giữ cùng file.
- DONE: thay code `HintsPredicates.onPackage(...)` (API không tồn tại) trong ví dụ `registerHints` bằng cách đăng ký từng class DTO (`registerType(OrderDto.class, INVOKE_DECLARED_CONSTRUCTORS, INVOKE_PUBLIC_METHODS)`) + comment giải thích nếu cần quét package phải tự quét lúc build; giữ `registerJdkProxy`. Không đổi id/nhãn/độ dài câu hỏi. Kiểm tra: `node --check`, `qtool check` OK, `build-light-index`, `validate.js` → `OK — không có lỗi.`, `check-owned: OK`. Không commit.
Reviewed-by: opencode (T4771R)
