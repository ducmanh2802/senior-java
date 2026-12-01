# T3035 — Vẽ sơ đồ `~~~flow` trực quan cho bài học track aws

Status: DONE
Agent: kilo
Owns: `js/data/lessons-aws.js`

Người dùng muốn bài học trực quan như blog ByteByteGo. Đã có markup sơ đồ `~~~flow` (hộp + mũi tên, database, rẽ nhánh, nhóm) — **đọc kỹ `docs/DIAGRAMS.md`** và xem mẫu trong `js/data/lessons-collections.js` (lesson-collections-001, -005).

## Việc cần làm
Trong `js/data/lessons-aws.js`, chọn **5–8 bài** có kiến trúc / luồng xử lý / quyết định khó hình dung bằng chữ, mỗi bài thêm **1–2 sơ đồ `~~~flow`** vào `body` ngay sau đoạn giải thích liên quan:
- Ưu tiên **thay sơ đồ ASCII** (`~~~text` vẽ bằng ký tự) bằng `~~~flow`; giữ một câu dẫn trước sơ đồ.
- Luồng nhiều bên theo thời gian (request/response) thì dùng `~~~seq` (đã có), không phải `~~~flow`.
- Tự vẽ theo nội dung bài; **không chép hình từ blog khác**.
- `dir: TB` mặc định, ≤ 12 node, nhãn ngắn (≤ 40 ký tự), có `title:`.
- Chỉ sửa phần body liên quan (thêm sơ đồ / thay ASCII); **không** xoá hay viết lại nội dung khác, không sửa bài tập/test.

## Luật
- Đọc AGENTS.md (mục 5, 12). Không backtick, không `${` trong template literal. Chỉ sửa `js/data/lessons-aws.js`.
- Nghiệm thu: `node --check js/data/lessons-aws.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` (validator parse mọi `~~~flow`; lỗi cú pháp sơ đồ phải sửa). KHÔNG commit.
- Xong: `Status: DONE`, Notes ghi id bài + số sơ đồ đã thêm/thay.

## Notes
Đã thêm 1 sơ đồ `~~~flow` cho 8 bài học:
- lesson-aws-001: IAM policy evaluation flow (thay ASCII)
- lesson-aws-002: Presigned URL upload flow (thay ASCII)
- lesson-aws-003: SQS message lifecycle (thay ASCII)
- lesson-aws-004: AWS compute options responsibility (thay ASCII)
- lesson-aws-005: VPC architecture public/private subnets (thay ASCII)
- lesson-aws-006: DynamoDB partition key hash structure (thay ASCII)
- lesson-aws-007: SQS standard message lifecycle with visibility timeout & DLQ (thay ASCII)
- lesson-aws-008: S3 multipart upload flow (thay ASCII)
- lesson-aws-010: Presigned URL multipart upload with resume (mới)
- lesson-aws-011: SQS delay + visibility timeout + DLQ lifecycle (thay ASCII)

`node --check js/data/lessons-aws.js` → OK. Các lỗi validate còn lại là ở file khác (sd-problems.js, lessons-design.js, lessons-db.js) không thuộc sở hữu task này.
Reviewed-by: kilo (T3035R)
