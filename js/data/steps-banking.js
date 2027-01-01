/* Màn chơi thật track banking. Format: AGENTS.md mục 19. */
(window.LESSON_STEPS = window.LESSON_STEPS || []).push(
{
  id: 'step-banking-001',
  lesson: 'lesson-banking-001',
  heading: 'So sánh các cách lưu tiền',
  type: 'predict',
  prompt: 'Bạn cần lưu số tiền 123.456 VND (đơn vị nhỏ nhất là 1 đồng) vào một biến {{long}}. Giá trị nào là đúng?',
  code: 'long amountVnd = 123456L;   // 123.456 VND',
  options: ['123.456', '0.123456', '123456', '123456000'],
  answer: 2,
  explain: 'Đúng (2): {{long}} chỉ giữ số nguyên, nên với VND (1 đồng là đơn vị nhỏ nhất) 123.456 VND phải là 123456. Sai (0): 123.456 là số thực; gán vào {{long}} sẽ lỗi biên dịch (không có ép ngầm từ double sang long) và bản thân con số chưa phải đơn vị nhỏ nhất. Sai (1): 0.123456 là nghịch đảo của 123.456, sai hoàn toàn. Sai (3): 123456000 là 123456 × 1000, tức nếu đơn vị là 1/1000 đồng; quy ước bài dùng 1 đồng cho VND nên nhân 1000 là sai. Đây là lý do phải ghi rõ đơn vị (minor unit) ngay khi thiết kế schema: cùng một con số 123456 có nghĩa khác nhau tùy tiền tệ và đơn vị.'
},
{
  id: 'step-banking-002',
  lesson: 'lesson-banking-001',
  heading: 'Ví dụ: tính phí 0,5% trên 123.456đ',
  type: 'blank',
  prompt: 'Điền chế độ làm tròn để 617,28đ thành 617đ.',
  code: 'BigDecimal amt = new BigDecimal("123456");\nBigDecimal pct = new BigDecimal("0.5");\nBigDecimal fee = amt.multiply(pct).divide(new BigDecimal("100"), 0, ___);',
  blanks: [['RoundingMode.HALF_UP']],
  explain: 'Đúng: 123456 × 0.5 = 61728, chia 100 = 617,28; scale 0 + {{RoundingMode.HALF_UP}} làm 617,28 thành 617 (phần lẻ 0,28 nhỏ hơn 0,5 nên xuống). Ô này chỉ nhận "RoundingMode.HALF_UP" (có class, vì trong code cần đủ tên); gõ "HALF_UP" sẽ không biên dịch. Bỏ tham số roundingMode khi scale 0 sẽ ném {{ArithmeticException}} vì 617,28 không khớp scale 0 (làm tròn là bắt buộc khi scale thấp hơn số chữ số thực của thương). Dùng {{RoundingMode.UNNECESSARY}} cũng ném lỗi vì thương không nguyên. Lưu ý HALF_UP khác HALF_EVEN: với 616,5 thì HALF_UP ra 617 còn HALF_EVEN ra 616 (chọn số chẵn gần nhất).'
},
{
  id: 'step-banking-003',
  lesson: 'lesson-banking-001',
  heading: 'Luồng xử lý tiền: từ input đến lưu sổ',
  type: 'order',
  prompt: 'Sắp lại các bước của luồng "nhập tiền → tính → làm tròn → ghi sổ" đúng theo sơ đồ trong bài.',
  lines: [
    'Parse số tiền từ chuỗi người dùng (không cho qua double)',
    'Chọn {{long}} nếu không có phần thập phân, {{BigDecimal}} nếu có phần thập phân',
    'Tính phí, lãi hoặc chia tiền (giữ scale 10 cho trung gian nếu cần)',
    'Làm tròn đúng một lần ở biên giới, ví dụ setScale(2, RoundingMode.HALF_UP)',
    'Ghi sổ và trả kết quả/hiển thị cho người dùng'
  ],
  explain: 'Đúng thứ tự: phải parse/convert sang dạng lưu được trước khi tính, rồi mới tính phí/lãi/chia; làm tròn chỉ một lần ở biên giới, không làm ở từng bước trung gian; cuối cùng ghi sổ và trả kết quả. Nếu làm tròn sớm (sau bước tính) sẽ tăng sai số; nếu tính trước khi chọn long/BigDecimal thì code dùng sai kiểu.'
},
{
  id: 'step-banking-004',
  lesson: 'lesson-banking-002',
  heading: 'Luồng đối soát',
  type: 'order',
  prompt: 'Sắp lại các bước của luồng đối soát cuối ngày theo sơ đồ sequence trong bài.',
  lines: [
    'Kích hoạt reconcile lúc 23:30',
    'Load giao dịch internal của ngày',
    'Fetch file giao dịch của đối tác',
    'Ghép cặp hai bên theo txnId',
    'Phân loại từng dòng: MATCHED, MISSING_AT_PARTNER, MISSING_INTERNAL, AMOUNT_MISMATCH',
    'Báo cáo các dòng lệch cho người vận hành'
  ],
  explain: 'Đúng thứ tự: phải trigger job, load dữ liệu internal, fetch file đối tác, rồi mới ghép cặp và phân loại; báo cáo sau cùng. Nếu fetch trước khi load internal thì ngày/đối soát lệch; nếu báo cáo trước khi phân loại thì chưa biết dòng nào lệch.'
},
{
  id: 'step-banking-005',
  lesson: 'lesson-banking-002',
  heading: 'Lỗi hay gặp trên production',
  type: 'tapline',
  prompt: 'Đoạn lặp đối soát đang tự hoàn tiền khi thấy TIMEOUT. Chạm vào dòng thực sự gây rủi ro nhất.',
  code: 'for (Txn t : internal) {\n  Txn p = partnerById.get(t.txnId);\n  if (p == null) {\n    if (t.status.equals("TIMEOUT")) {\n      refund(t);\n    } else {\n      alertMissing(t);\n    }\n  } else {\n    if (t.amount != p.amount) alertMismatch(t);\n  }\n}',
  bad: [5],
  explain: 'Dòng 5 sai: TIMEOUT là "chưa biết kết quả", không phải "đã thất bại", nên hoàn tiền lúc này có thể chi tiền hai lần (người gửi được hoàn, người nhận vẫn có tiền) và sổ cái hai bên lệch. Đúng phải là không tự hoàn: chuyển sang NEEDS_INQUIRY/inquiry với đối tác, chờ FAILED xác nhận mới hoàn (bút toán đảo gắn txId), hoặc dùng kết quả tra soát. Dòng 4 chỉ là điều kiện để quyết định, không phải hành động; các dòng khác đều hợp lý.'
},
{
  id: 'step-banking-006',
  lesson: 'lesson-banking-002',
  heading: 'Ví dụ: phân loại một dòng lệch',
  type: 'blank',
  prompt: 'Điền trạng thái khi mình không có giao dịch nhưng đối tác có.',
  code: 'Txn internal = findInternal("TXN003");\nTxn partner = findPartner("TXN003");\nString status = (internal == null && partner != null) ? ___ : "MATCHED";',
  blanks: [['MISSING_INTERNAL']],
  explain: 'Đúng: MISSING_INTERNAL = đối tác có, mình không có (bên kia ghi nhận muộn hoặc mình thiếu). Trạng thái còn lại: MISSING_AT_PARTNER là mình có, đối tác không có; AMOUNT_MISMATCH là cùng txnId nhưng số tiền khác; MATCHED là cả hai cùng amount. Với dữ kiện trong ví dụ (internal null, partner có 75000) kết luận là MISSING_INTERNAL, không phải MATCHED hay MISSING_AT_PARTNER.'
},
{
  id: 'step-banking-007',
  lesson: 'lesson-banking-003',
  heading: 'Xác thực mạnh',
  type: 'predict',
  prompt: 'Ngưỡng xác thực mạnh là 50.000.000 VND. Lệnh 60.000.000 VND, chưa vượt hạn mức ngày, chưa vượt velocity. Kết quả nào?',
  code: 'long amount = 60_000_000L;\n// strongAuthThreshold = 50_000_000L, dailyLimit = 100_000_000L, velocityMax = 3',
  options: ['ALLOW', 'REQUIRE_STRONG_AUTH', 'REJECT_DAILY_LIMIT', 'REJECT_VELOCITY'],
  answer: 1,
  explain: 'Đúng (1): amount 60 triệu >= ngưỡng 50 triệu nên phải yêu cầu xác thực mạnh (OTP/sinh trắc học) trước khi thực hiện, dù vẫn trong hạn mức ngày. Sai (0): ALLOW bỏ qua lớp bảo vệ giao dịch lớn. Sai (2): REJECT_DAILY_LIMIT chỉ khi dailyTotal + amount > dailyLimit (ở đây 60 triệu vẫn dưới 100 triệu). Sai (3): REJECT_VELOCITY chỉ khi vượt số giao dịch/5 phút, không liên quan đến số tiền.'
},
{
  id: 'step-banking-008',
  lesson: 'lesson-banking-003',
  heading: 'Quy trình kiểm tra hạn mức (flowchart)',
  type: 'order',
  prompt: 'Sắp lại các bước của quy trình kiểm tra một giao dịch theo flowchart trong bài.',
  lines: [
    'Nhận amount',
    'Lấy ngày theo ZoneId Asia/Ho_Chi_Minh từ Clock',
    'Nếu đổi ngày so với lần trước: reset dailyTotal và xóa lịch sử velocity',
    'Kiểm tra velocity 5 phút; vượt ngưỡng thì REJECT_VELOCITY',
    'Kiểm tra dailyTotal + amount > dailyLimit; vượt thì REJECT_DAILY_LIMIT',
    'Nếu amount >= ngưỡng xác thực mạnh thì REQUIRE_STRONG_AUTH, ngược lại ALLOW và cộng amount vào dailyTotal'
  ],
  explain: 'Đúng thứ tự: xác định ngày theo múi giờ VN trước, reset khi đổi ngày, rồi kiểm tra velocity, hạn mức ngày, và cuối cùng quyết định strong auth/ALLOW; cộng dailyTotal chỉ sau khi ALLOW. Nếu kiểm tra hạn mức trước khi reset ngày thì khách bị chặn sai sau nửa đêm; nếu cộng tiền trước khi kiểm tra thì giao dịch vượt hạn mức vẫn được tính.'
},
{
  id: 'step-banking-009',
  lesson: 'lesson-banking-003',
  heading: 'Ví dụ: kiểm tra hạn mức 5 triệu đồng',
  type: 'blank',
  prompt: 'Điền múi giờ để hạn mức reset đúng 00:00 giờ Việt Nam.',
  code: 'ZoneId zone = ZoneId.of("___");\nClock clock = Clock.fixed(Instant.parse("2026-01-01T00:00:00Z"), zone);',
  blanks: [['Asia/Ho_Chi_Minh']],
  explain: 'Đúng: Asia/Ho_Chi_Minh là múi giờ UTC+7 của Việt Nam; 00:00 theo múi này là 17:00 UTC ngày hôm trước, nên dùng UTC sẽ reset sai 7 giờ. Ô chỉ nhận "Asia/Ho_Chi_Minh"; viết "Asia/HCM" hoặc "VN" sẽ không khớp vì ZoneId cần ID chuẩn. Clock.fixed giúp test thời điểm cố định mà không đợi thật.'
},
{
  id: 'step-banking-010',
  lesson: 'lesson-banking-004',
  heading: 'Luồng tính từng kỳ trả nợ',
  type: 'order',
  prompt: 'Sắp lại các bước của vòng tính từng kỳ trong flowchart "Tinh lich tra no annuity".',
  lines: [
    'Đổi lãi suất năm sang tháng: r = annualRatePercent / 12 / 100',
    'Tính PMT; nếu r = 0 thì nhánh riêng PMT = principal / n',
    'Với mỗi kỳ: lãi = balance × r',
    'Gốc = PMT - lãi; kỳ cuối thì gốc = balance còn lại',
    'Balance mới = balance - gốc và lưu dư nợ của kỳ',
    'Dừng khi dư nợ = 0 và kiểm tra balance cuối cùng = 0'
  ],
  explain: 'Đúng thứ tự: đổi lãi năm sang tháng, tính PMT (với nhánh lãi 0), rồi vòng lặp mỗi kỳ: lãi trên dư nợ, gốc = PMT - lãi, dư nợ mới = cũ - gốc; kỳ cuối điều chỉnh gốc và kiểm tra balance = 0. Nếu tính gốc trước lãi hoặc không có nhánh r = 0 thì sai công thức/lo ném lỗi.'
},
{
  id: 'step-banking-011',
  lesson: 'lesson-banking-004',
  heading: 'Lỗi hay gặp trên production',
  type: 'tapline',
  prompt: 'Code tính PMT cho vay trả góp. Chạm vào dòng sẽ ném lỗi khi lãi suất 0%.',
  code: 'BigDecimal denom = BigDecimal.ONE.add(r).pow(months).subtract(BigDecimal.ONE);\nBigDecimal pmt = principal.multiply(r).divide(denom, 10, RoundingMode.HALF_UP);\nBigDecimal firstInterest = principal.multiply(r).setScale(2, RoundingMode.HALF_UP);',
  bad: [2],
  explain: 'Dòng 2 sai cho trường hợp lãi 0%: khi r = 0 thì (1+r)^n - 1 = 0, nên chia cho 0 và ném {{ArithmeticException}}. Bài đúng có nhánh riêng: if (r.signum() == 0) pmt = principal.divide(BigDecimal.valueOf(months), 2, RoundingMode.HALF_UP); nếu không dùng công thức annuity. Dòng 1 và dòng 3 chỉ là tính trung gian/lãi kỳ đầu, không gây lỗi này.'
},
{
  id: 'step-banking-012',
  lesson: 'lesson-banking-004',
  heading: 'Ví dụ: vay 1 triệu, 12%/năm, 12 kỳ',
  type: 'predict',
  prompt: 'Vay 1.000.000đ, 12%/năm, trả góp 12 kỳ. Lãi suất tháng là 1%. Lãi của kỳ đầu (trên dư nợ 1.000.000đ) là bao nhiêu?',
  code: 'BigDecimal principal = new BigDecimal("1000000");\nBigDecimal r = new BigDecimal("0.01");\nBigDecimal interest = principal.multiply(r).setScale(2, RoundingMode.HALF_UP);',
  options: ['12.000đ', '10.000đ', '8.333đ', '100.000đ'],
  answer: 0,
  explain: 'Đúng (0): 1% của 1.000.000 là 10.000đ; 12.000đ là 12% (lãi suất năm) tính nhầm cho một kỳ, 8.333đ không có cơ sở trong bài, 100.000đ là 10%. Kỳ đầu tính trên toàn bộ dư nợ trước trả, nên lãi 10.000đ; sau đó dư nợ giảm nên lãi các kỳ sau giảm dần.'
},
{
  id: 'step-banking-013',
  lesson: 'lesson-banking-005',
  heading: 'Số dư = tổng bút toán',
  type: 'predict',
  prompt: 'Sau giao dịch T1, CA/minh chỉ có một bút toán: Có 100.000. Theo công thức balance = sum(Có) - sum(Nợ), số dư CA/minh là bao nhiêu?',
  code: '// T1: CA/lan Nợ 101.100 | CA/minh Có 100.000 | SYS/fee Có 1.100',
  options: ['-100.000đ', '100.000đ', '101.100đ', '1.100đ'],
  answer: 1,
  explain: 'Đúng (1): CA/minh không có Nợ, chỉ Có 100.000, nên 100.000 - 0 = 100.000. Sai (0): -100.000 là nếu đảo chiều (Nợ - Có). Sai (2): 101.100 là tổng tiền của cả giao dịch gồm phí, không phải số dư của CA/minh. Sai (3): 1.100 là số phí nằm ở SYS/fee. Đây là lý do số dư phải suy ra từ bút toán: ai sửa bút toán thì số dư đổi theo, không có con số ghi đè riêng.'
},
{
  id: 'step-banking-014',
  lesson: 'lesson-banking-005',
  heading: 'Lỗi hay gặp',
  type: 'tapline',
  prompt: 'Code chuyển khoản cập nhật trực tiếp cột số dư. Chạm vào các dòng làm mất bằng chứng và tạo rủi ro ghi đồng thời.',
  code: 'public void transfer(String txId, long amount) {\n  balances.put("CA/lan", balances.get("CA/lan") - amount);\n  balances.put("CA/minh", balances.get("CA/minh") + amount);\n  txLog.add(txId);\n}',
  bad: [2, 3],
  explain: 'Dòng 2 và dòng 3 sai: cả hai đều ghi đè (UPDATE) số dư thay vì ghi thêm bút toán, nên mất dấu vết "đã trừ/ghi bao nhiêu, khi nào, theo txId nào"; khi hai luồng chạy cùng lúc, đọc-modify-write trên map cũng có thể mất giao dịch. Cách đúng: append một giao dịch cân bằng với txId (idempotency), rồi balance là tổng bút toán; txId đã tồn tại thì no-op. Dòng 4 chỉ log txId, không sửa số dư, nên không phải điểm ghi đè.'
},
{
  id: 'step-banking-015',
  lesson: 'lesson-banking-005',
  heading: 'Ví dụ đời thực',
  type: 'order',
  prompt: 'Sắp lại các bước của quy trình xử lý sự cố "đã trừ tiền nhưng người nhận chưa thấy" trong ví dụ đời thực.',
  lines: [
    'Tra sổ cái theo txId: thấy T1 đã post cân bằng, chưa có bút toán đảo',
    'Đối chiếu với đối tác để xác định tiền đã sang hay chưa',
    'Nếu chưa nhận: ghi T1:R đảo (CA/lan +, SYS/fee -); nếu đã nhận: giữ nguyên và giải thích kèm bằng chứng',
    'Kết quả: tái dựng được lịch sử, số dư khớp tổng bút toán, đối soát không còn dòng lệch cho giao dịch này'
  ],
  explain: 'Đúng thứ tự: tra sổ cái theo txId để có bằng chứng, đối chiếu đối tác để biết tiền đã sang chưa, rồi mới quyết định đảo hay giữ nguyên, cuối cùng kiểm tra lại số dư/đối soát. Nếu đảo khi chưa biết đối tác đã nhận thì có thể chi hai lần.'
},
{
  id: 'step-banking-016',
  lesson: 'lesson-banking-006',
  heading: 'Luồng một lệnh chuyển khoản',
  type: 'order',
  prompt: 'Sắp lại các bước của luồng một lệnh chuyển khoản bị timeout theo sơ đồ sequence trong bài.',
  lines: [
    'App POST /transfers với txId=T1 tới BankAPI',
    'BankAPI ghi ledger: CA/lan Nợ 101.100, SYS/suspense Có 100.000, SYS/fee Có 1.100',
    'BankAPI lập phiên trên đầu mối chuyển mạch (NAPAS)',
    'Đầu mối chuyển khoản 100.000đ tới CA/minh của ngân hàng nhận',
    'Hết 5 giây chưa thấy phản hồi → BankAPI báo TIMEOUT cho App (tiền đã trừ)',
    'Callback SUCCESS muộn ở giây 40 → BankAPI chuyển TIMEOUT sang NEEDS_INQUIRY',
    'App GET /transfers/T1, BankAPI inquiry với đầu mối; kết quả SUCCESS được vận hành xác nhận bằng CONFIRM_SUCCESS để chốt'
  ],
  explain: 'Đúng thứ tự: tạo lệnh và ghi ledger (tiền vào suspense) trước khi gọi đầu mối; nếu ghi ledger sau khi gọi và timeout thì không truy vết được tiền. Sau đó lập phiên, chuyển khoản, hết thời gian chờ mới báo TIMEOUT; callback muộn phải đi NEEDS_INQUIRY, không tự chốt; inquiry/xác nhận cuối cùng mới chốt SUCCESS.'
},
{
  id: 'step-banking-017',
  lesson: 'lesson-banking-006',
  heading: 'Chuyện thật: tiền đã sang tài khoản khác, app vẫn báo đỏ',
  type: 'predict',
  prompt: 'Ở tình huống 8:59–10:30, app của chị Lan báo "lỗi" nhưng tiền đã nằm ở ngân hàng thụ hưởng. Cái gì bị hiển thị sai?',
  options: [
    'Số dư thực của chị Lan bị báo sai',
    'Tên ngân hàng thụ hưởng bị ghi sai',
    'Số tiền 100.000đ bị tính sai',
    'Trạng thái app (báo lỗi) được trình bày như thể là sự thật đã kết thúc'
  ],
  answer: 3,
  explain: 'Đúng (3): app hiển thị trạng thái của chính nó (TIMEOUT được map thành thông điệp "lỗi/đang hoàn"), không hiển thị sự thật (tiền đang ở tài khoản treo và đã ghi có ở ngân hàng nhận). Sai (0): số dư của chị Lan bị trừ 101.100 đúng như sổ cái; vấn đề là trạng thái báo cáo, không phải con số dư. Sai (1): tên ngân hàng thụ hưởng không phải điểm sai. Sai (2): 100.000đ là số tiền chuyển, đúng; thêm 1.100đ phí là phí của hệ thống, không phải số tiền bị tính sai.'
},
{
  id: 'step-banking-018',
  lesson: 'lesson-banking-006',
  heading: 'Callback trùng: kẻ giết người thầm lặng',
  type: 'tapline',
  prompt: 'Handler callback ghi sổ mỗi lần nhận. Chạm vào dòng làm trùng callback cộng tiền hai lần.',
  code: 'void onCallback(Callback c) {\n  ledger.post(newTxId(), entriesFor(c));\n  applyStatus(c.txnId, c.status);\n  notifyCustomer(c.txnId);\n}',
  bad: [2],
  explain: 'Dòng 2 sai: mỗi callback tạo một txId mới và ghi sổ, nên callback retried (hoặc trùng qua callback lẫn inquiry) sẽ cộng/ghi tiền hai lần. Đúng: dùng txId của sự kiện làm khóa idempotency; nếu sự kiện đã áp dụng thì no-op (không đổi trạng thái, không ghi lịch sử, không nhắn lại); chỉ ghi một lần, và mâu thuẫn thật (đã SUCCESS mà nhận FAILED) mới ném {{IllegalStateException}} để con người xử lý. Dòng 3 và 4 chỉ là hậu quả cần chặn cùng chỗ, không phải nguồn tạo giao dịch mới.'
}
);