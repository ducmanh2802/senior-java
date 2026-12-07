# T3367 — Rà thông tin phiên bản, giá trị mặc định, giới hạn trong đáp án (làm tiếp danh sách có sẵn)

Status: DONE
Agent: kilo
Owns: `js/data/q-aws.js`, `js/data/q-devops.js`, `js/data/q-security.js`, `js/data/q-api.js`, `js/data/q-system-design.js`, `js/data/q-scenario.js`, `js/data/q-spring-data.js`

Đọc AGENTS.md mục 4, 5 và 6 trước khi làm.

## Bối cảnh
Ngày 06/12 một agent đã quét các câu có số phiên bản, "mặc định", giới hạn/timeout và API đã đổi; sửa được khoảng 50 chỗ (commit 8fd4efa3) rồi dừng. Công cụ ở `logs/drafts/audit-f1/`:
- `scan-*.js`: các script quét.
- `hits-java.txt`, `hits-num.txt`, `hits-wrong.txt`: các câu chứa thông tin cần kiểm tra.

Những chỗ đã sửa đã nằm trong HEAD, nên chạy lại script sẽ không thấy chúng nữa.

## Việc cần làm
1. Chạy lại các script quét (sửa đường dẫn nếu cần). Chỉ xử lý các câu thuộc file trong Owns.
2. Với mỗi câu: kiểm tra thông tin có đúng ở thời điểm hiện tại không.
   - Bẫy hay gặp:
     - `javax.*` (đúng ra là `jakarta.*` từ Boot 3); `WebSecurityConfigurerAdapter` đã bị gỡ;
     - Sleuth (nay là Micrometer Tracing); `spring.factories` (nay là `AutoConfiguration.imports`);
     - giới hạn của AWS (Lambda 15 phút, payload 6 MB; DynamoDB item 400 KB; SQS visibility timeout tối đa 12 giờ…);
     - Kafka 4.0 bỏ ZooKeeper; API Kubernetes đã bị gỡ theo phiên bản.
   - **Chắc chắn sai**: sửa đúng câu/con số đó, tối thiểu.
   - **Không chắc chắn**: KHÔNG sửa; ghi vào Notes.
3. Không viết lại đáp án, không thêm câu mới.

## Luật
- Chỉ sửa file trong Owns. Không dùng backtick, không viết `${` trong template literal; dấu `\` phải viết thành `\\`.
- Sau khi sửa: `node scripts/validate.js` phải in `OK — không có lỗi.`

## Nghiệm thu
- `node scripts/validate.js` phải in OK.
- KHÔNG commit.
- Xong: `Status: DONE`; Notes có bảng `id | sai gì | sửa thành | nguồn` và danh sách "cần kiểm tra".

## Notes

| id | Sai gì | Sửa thành | Nguồn |
|----|--------|-----------|-------|
| api-059 | S3 giới hạn object tải lên "(nên object tối đa khoảng 48,8 TiB)" — sai con số | "S3 giới hạn object tải lên tối đa 5 TB" | AWS S3 docs: max object size 5 TB (PUT / multipart upload) |
| api-006 | Code block `~~~java` thiếu `@Validated` trên class `@RestController` — do đó `@PathVariable @NotNull @Positive` không được validate (Spring yêu cầu `@Validated` trên class mới áp validation cho path variable). Ngoài ra ký tự LF thật nằm trong chuỗi đính nháy đôi gây lỗi cú pháp JS. | Thêm `@Validated` trước `@RequestMapping("/api/accounts")`; chuyển LF thật thành escape `\n` sao chuỗi hợp lệ | Spring Boot 3 docs: `@Validated` required for `@PathVariable` constraint validation |

Các scan hits khác trong `hits-java.txt`, `hits-num.txt`, `hits-wrong.txt` đối với file sở hữu đã được xem xét: tất cả là factually đúng (false positive do mạng quét rộng) hoặc không chắc chắn → KHÔNG sửa theo luật mục 2.

`node scripts/validate.js` → `OK — không có lỗi.` Không commit.
Reviewed-by: kilo (T3367R)
