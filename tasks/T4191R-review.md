# T4191R — Fact-check nội dung mới của T4191

Status: DONE
Agent: opencode
Owns: `js/data/q-java.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4191 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Reviewed nội dung mới của T4191 trong `js/data/q-java.js`: câu `modern-104` (record DTO/projection vs JPA entity), `modern-105` (sealed interface + pattern matching switch), `modern-106` (SequencedCollection Java 21).

Không tìm thấy lỗi kiến thức:
- modern-104: bất biến nông record, List.copyOf (NPE phần tử null, UOE khi sửa cấu trúc), compact constructor, constructor expression SELECT new, ràng buộc JPA (constructor không tham số, dirty tracking cần mutable, proxy subclass, record final → không lazy, @GeneratedValue gán id sau persist không gán được field final, equals()/hashCode() bao gồm id → hashCode đổi sau persist làm lạc bucket HashSet) — đúng.
- modern-105: sealed + permits, record variant, pattern matching switch kiểm tra exhaustiveness, guard when, default là code smell (nuốt variant mới), không deserialize trực tiếp sealed domain từ JSON webhook (dùng DTO trung gian) — đúng.
- modern-106: SequencedCollection (JEP 431), LinkedHashSet/LinkedHashMap/LinkedList có getFirst/getLast/addFirst/addLast/removeFirst/removeLast/reversed, HashSet/HashMap không; xác minh qua nguồn OpenJDK 21: `LinkedHashSet.addFirst(e)` **di chuyển phần tử đã có về đầu** ("relocated if necessary so that it is first"), nên "thứ tự theo lần chèn cuối cùng" đúng; reversed() là view không copy, getFirst/getLast ném NoSuchElementException nếu rỗng, Stream.toList() bất biến — đúng.
- Markup: không có backtick và `${` bên trong template literal của ba đáp án (chỉ có delimiter template literal). Không có chữ nước ngoài lẫn vào ngoài thuật ngữ kỹ thuật (giữ nguyên tiếng Anh theo quy ước).

Không sửa nội dung (không có lỗi kiến thức cần chỉnh, không chỉnh văn phong/độ dài/bố cục theo yêu cầu task).

node scripts/validate.js: không đạt OK đầy đủ do lỗi SẴN CÓ trong file không sở hữu (không do task này gây ra): `sd-problems.js` lỗi cú pháp (`Unexpected identifier 'UPDATE'` tại 22539) chặn `build-light-index.js` nên `index-light.js` vẫn cũ; `lessons-jvm.js.org` chưa khai báo manifest; `related-index.js`/`search-index.js` cũ; cảnh báo `path.js` và `assess`. Các file trên không nằm trong quyền sở hữu (`js/data/q-java.js` duy nhất) nên không được tự sửa.

node scripts/check-owned.js tasks/T4191R-review.md → OK.
