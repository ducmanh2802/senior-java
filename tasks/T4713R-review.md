# T4713R — Fact-check nội dung mới của T4713

Status: DONE
Agent: opencode
Owns: `js/data/q-python.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4713 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Fact-check `js/data/q-python.js` — phần mới do model free thêm sau HEAD: `python-050`, `python-051`, `python-052`, `python-053` (HEAD dừng ở `python-049`; nội dung HEAD không được chạm).

Kết quả kiểm tra từng id:
- python-050 (asyncio, event loop, GIL, slow callback, py-spy, to_thread): đúng kỹ thuật Python 3.10.
- python-051 (refcount, cyclic GC, gc.get_threshold, tracemalloc, các pattern rò rỉ): đúng kỹ thuật.
- python-052 (môi trường tái lập, pyproject, lock file, pip-compile --generate-hashes, pip install --require-hashes, wheel tag): cờ thực, đúng kỹ thuật.
- python-053 (mypy ratchet, Protocol/TypedDict, pytest fixture/parametrize/monkeypatch): đúng kỹ thuật.

Không phát hiện: API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ, lỗi markup, ký tự backtick/`${` trong template literal, chữ nước ngoài lẫn bất thường.
Notes: không có lỗi.
