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
},
{
  id: 'step-banking-019',
  lesson: 'lesson-banking-007',
  heading: 'Vòng đời một khoản giữ tiền (hold)',
  type: 'order',
  prompt: 'Sắp lại các bước của vòng đời một khoản giữ tiền (hold) từ lúc tạo hold đến khi tiền được chốt hoặc nhả.',
  lines: [
    'authorise(H1, CA/lan, 4.000.000): sổ cái 12.000.000, khả dụng 8.000.000',
    'Lan mua sách 200.000 (trừ ngay): sổ cái 11.800.000, hold 4.000.000, khả dụng 7.800.000',
    'capture(H1, 3.000.000): sổ cái 8.800.000, đóng H1, nhả 1.000.000, khả dụng 8.800.000',
    'Nếu không capture và hết hạn: release 4.000.000, sổ cái vẫn 11.800.000, khả dụng 11.800.000'
  ],
  explain: 'Đúng thứ tự: authorise chỉ khoá tiền, không đổi số dư sổ cái, nên khả dụng giảm ngay còn sổ cái giữ nguyên (12.000.000 - 4.000.000 = 8.000.000). Sau đó chi 200.000 cho sách, sổ cái thành 11.800.000 và khả dụng 7.800.000. Capture chốt số THẬT (3.000.000, không phải 4.000.000), ghi sổ cái 11.800.000 - 3.000.000 = 8.800.000, đóng hold và nhả phần chênh 1.000.000, nên khả dụng cũng 8.800.000. Hết hạn mà không capture thì release toàn bộ 4.000.000: sổ cái vẫn 11.800.000, khả dụng 11.800.000. Sai thứ tự thường gặp: đặt capture trước authorise (không có hold để chốt), sau capture vẫn giữ nguyên hold (phần chênh bị khoá vĩnh viễn), hoặc ghi sổ cái 4.000.000 thay vì 3.000.000 (thu sai tiền khách). Đây cũng là minh hoạ cho bốn bất biến: không chi phần đã giữ, chốt không vượt số đã hứa, mỗi holdId chỉ đóng một lần, và khả dụng luôn suy ra từ sổ cái trừ hold.'
},
{
  id: 'step-banking-020',
  lesson: 'lesson-banking-007',
  heading: 'Bốn bất biến của sổ giữ tiền',
  type: 'tapline',
  prompt: 'Code capture của HoldLedger. Chạm vào dòng làm sai bất biến "chốt không được vượt số đã hứa" và có thể làm mất tiền.',
  code: 'public boolean capture(String holdId, BigDecimal actual) {\n  Hold h = holds.get(holdId);\n  if (h == null || h.closed) return false;\n  ledger.add(-actual);\n  if (actual.compareTo(h.amount) > 0) return false;\n  h.closed = true;\n  return true;\n}',
  bad: [4],
  explain: 'Dòng 4 sai: nó trừ sổ cái TRƯỚC khi kiểm tra actual có vượt số đang giữ. Nếu actual = 5.000.000 với hold 4.000.000 thì hệ thống đã trừ 5.000.000, rồi mới return false ở dòng 5: khách bị trừ tiền nhưng giao dịch bị từ chối, sổ cái âm/vượt hạn mức. Đúng: kiểm tra actual.compareTo(h.amount) <= 0 trước, rồi mới ghi sổ, đóng hold và nhả h.amount.subtract(actual) cho khả dụng; capture thứ hai cùng holdId phải no-op trả false (dòng 3 đã đảm bảo khi h.closed). Dòng 5 chỉ là điều kiện chặn, không phải hành động ghi sổ; dòng 6-7 chỉ đóng hold và trả kết quả sau khi mọi thứ đã kiểm tra.'
},
{
  id: 'step-banking-021',
  lesson: 'lesson-banking-007',
  heading: 'Chuyện thật: "tài khoản còn 12 triệu mà sao tiêu hết 8 triệu"',
  type: 'blank',
  prompt: 'Điền số tiền phải ghi trong SMS sau khi khách sạn chốt 3.000.000 từ hold 4.000.000.',
  code: '// Khách sạn giữ 4.000.000đ, sau đó chốt thật 3.000.000đ.\n// SMS cho khách gửi số tiền ĐÃ CHỐT, không phải số đã giữ:\nString sms = "Khách sạn đã chốt " + ___ + "đ";',
  blanks: [
    ['3000000', '3.000.000']
  ],
  explain: 'Đúng: sau capture 3.000.000, số đã chốt là 3.000.000; phần chênh 1.000.000 không được ghi vào SMS như thể đã thu. Nếu điền 4.000.000 thì SMS báo khách đã thanh toán 4.000.000 trong khi sổ cái chỉ trừ 3.000.000, gây lệch đối soát và khiếu nại "bị thu nhiều". Ô chấp nhận 3000000 hoặc 3.000.000 (cùng số, khác cách viết); gõ thêm "đ" thì không khớp vì ô chỉ so chuỗi sau khi bỏ khoảng trắng và không phân biệt hoa thường, nên hãy gõ đúng số.'
},
{
  id: 'step-banking-022',
  lesson: 'lesson-banking-008',
  heading: 'Xem bằng sơ đồ xen kẽ',
  type: 'order',
  prompt: 'Sắp lại các bước của sơ đồ xen kẽ hai thread đọc/ghi spent để thấy vì sao ra 98 thay vì 101.',
  lines: [
    'Thread A đọc spent = 95',
    'Thread B đọc spent = 95',
    'Thread A tính 95 + 3 <= 100 và thấy còn đủ',
    'Thread B tính 95 + 3 <= 100 và thấy còn đủ',
    'Thread A ghi spent = 98',
    'Thread B ghi spent = 98, nên lần cộng thứ hai bị mất'
  ],
  explain: 'Đúng thứ tự xen kẽ: cả hai đọc cùng snapshot 95, cả hai thấy 95+3 <= 100, rồi A ghi 98 và B ghi 98; ghi cuối của B làm mất phép cộng của A, tổng vẫn 98 thay vì 101. Nếu A đọc-sửa-ghi xong rồi B mới đọc (nhận 98) và cộng tiếp thì mới ra 101 đúng, nhưng đó là khác tuần tự, không phải race. Sai thứ tự: cho một thread chạy hết khối read-so-ghi trước khi cho thread kia vào thì không còn tranh chấp; hoặc B đọc trước A ghi thì cả hai cùng thấy 95 và vẫn ra 98.'
},
{
  id: 'step-banking-023',
  lesson: 'lesson-banking-008',
  heading: 'Reset theo ngày và "ngày" lấy từ đâu',
  type: 'tapline',
  prompt: 'Code kiểm tra ngày mới cho hạn mức. Chạm vào dòng làm hạn mức reset sai múi giờ.',
  code: 'public boolean isNewDay(ZoneId zone) {\n  LocalDate today = LocalDate.now(ZoneOffset.UTC);\n  if (!today.equals(lastDay)) { lastDay = today; dailyTotal = 0; }\n  return true;\n}',
  bad: [2],
  explain: 'Dòng 2 sai: dùng ZoneOffset.UTC thay vì tham số zone (Asia/Ho_Chi_Minh). UTC 00:30 là 07:30 giờ VN, nên hạn mức reset lúc 7h sáng thay vì 0h, khách bị chặn cả buổi sáng theo giờ VN. Đúng: LocalDate.now(zone), và nên inject Clock để test được mốc chuyển ngày mà không đợi thật; dữ liệu nên theo bucket LocalDate (map ngày -> đã chi) để giữ số liệu hôm qua thay vì ghi đè spent = 0. Dòng 1 chỉ khai báo tham số, dòng 3-4 mới là phần reset và trả true, không phải lỗi múi giờ.'
},
{
  id: 'step-banking-024',
  lesson: 'lesson-banking-008',
  heading: 'So sánh các chiến lược khoá (flowchart)',
  type: 'blank',
  prompt: 'Điền từ khóa mô tả việc một câu UPDATE hoặc script Lua đảm bảo cho nhiều instance.',
  code: '-- Cách 4 cho nhiều instance: một câu UPDATE hoặc script Lua là ___ :\n-- điều kiện kiểm tra và cộng tiền nằm cùng một phép ở server DB/Redis',
  blanks: [
    ['phép nguyên tử', 'atomic']
  ],
  explain: 'Đúng: cả UPDATE có điều kiện lẫn script Lua trên Redis là một phép nguyên tử (atomic) ở server dữ liệu: cơ sở dữ liệu/Redis thực hiện nó không cho thread/instance khác chen giữa, nên điều kiện spent_today + amount <= limit và cộng tiền cùng lúc. Sai nếu điền "truy vấn" hay "đọc": GET rồi SET qua hai lượt gọi mạng vẫn là check-then-act và vẫn vượt hạn mức khi nhiều instance. Ô chấp nhận "phép nguyên tử" hoặc "atomic"; "atomic operation" cũng đúng về nghĩa nhưng nếu ô chỉ so chuỗi thì hãy dùng đúng một trong các đáp án đã liệt kê.'
},
{
  id: 'step-banking-025',
  lesson: 'lesson-banking-009',
  heading: 'Chuyện thật: job chạy 6 tiếng, chết ở tiếng thứ 5',
  type: 'order',
  prompt: 'Sắp lại các bước của tình huống job EOD OOM ở tiếng thứ 5 và cách xử lý an toàn.',
  lines: [
    'Node OOM lúc khoảng 03:00, pod bị khởi động lại và job dừng giữa chừng',
    'Ops hỏi: chạy lại từ đầu hay tiếp tục từ checkpoint?',
    'Chọn tiếp tục từ checkpoint A050000, job tự lấy tài khoản kế tiếp',
    'Kiểm tra bằng đếm tài khoản có bản ghi lãi 05/11 chia tổng tài khoản hợp lệ',
    'Nếu chưa kịp: chạy nốt trên node khác theo dải khác, phần chồng lấn là no-op'
  ],
  explain: 'Đúng thứ tự: sự cố OOM → đánh giá hai hướng (chạy lại từ đầu hay resume) → chọn resume vì checkpoint và chìa khoá (account, valueDate) cho an toàn → kiểm tra bằng số liệu đếm, không tin log → nếu sát giờ core banking, chạy nốt trên node khác với dải tài khoản không giao nhau. Sai nếu chạy lại từ đầu khi chưa có idempotency (ghi lãi hai lần cho 600.000 tài khoản đã ghi) hoặc coi checkpoint là tấm bảo vệ tiền (checkpoint chỉ tối ưu, cái bảo vệ tiền là khóa tự nhiên trên bản ghi). Bước 4 là bằng chứng kiểm chứng, không phải tuỳ chọn thẩm mỹ.'
},
{
  id: 'step-banking-026',
  lesson: 'lesson-banking-009',
  heading: 'Hai node cùng chạy một đêm',
  type: 'predict',
  prompt: 'Hai node cùng chạy job EOD lãi cho 05/11, và bản ghi lãi có ràng buộc UNIQUE trên (account, valueDate). Điều gì còn đúng cần làm?',
  options: [
    'Không ghi lãi hai lần, nhưng hai node vẫn chạy song song và chiếm tài nguyên',
    'Không ghi lãi hai lần và tự động chỉ một node chạy',
    'Vẫn ghi lãi hai lần nếu checkpoint đã mất',
    'Không ghi trùng và phải dừng cả hai node ngay'
  ],
  answer: 0,
  explain: 'Đúng (0): chìa khoá (account, valueDate) với UNIQUE ngăn ghi trùng, nên chạy hai lần vẫn an toàn về tiền. Nhưng nó không ngăn hai node chạy song song: cả hai vẫn quét tài nguyên, tranh I/O và có thể hai lần side-effect ngoài ledger (email, báo cáo). Vì vậy cần lease (UPDATE có điều kiện theo job+ngày+owner+expires_at) hoặc shard dải tài khoản. Sai (1): UNIQUE không tự chọn một node. Sai (2): chìa khoá chặn ghi trùng kể cả khi mất checkpoint. Sai (3): không cần dừng cả hai; chỉ cần chặn chạy trùng hoặc chia shard.'
},
{
  id: 'step-banking-027',
  lesson: 'lesson-banking-009',
  heading: 'Hai node cùng chạy một đêm',
  type: 'tapline',
  prompt: 'Code giành lease để một node chạy EOD. Chạm vào dòng làm hai node có thể chạy song song.',
  code: 'String sql = "UPDATE job_run SET owner=? WHERE job=? AND run_date=?"\n  + " AND (owner IS NULL OR expires_at < ?)";\nint claimed = jdbc.update(sql, node, "EOD_INTEREST", day, now);\nif (claimed != 1) { /* node khác đang chạy */ run(); }',
  bad: [4],
  explain: 'Dòng 4 sai: khi claimed != 1 (đã có node khác giữ lease) code vẫn gọi run() → hai node chạy song song. Chìa khoá (account, day) sẽ chặn ghi trùng trong ledger, nhưng vẫn lãng phí tài nguyên và có thể gây hai lần side-effect ngoài ledger (email, báo cáo, tích lũy). Đúng: nếu claimed != 1 thì skip/return (hoặc chờ lease hết hạn rồi thử lại); chỉ node giành được lease mới chạy. Ba dòng trên là phần claim có điều kiện (owner trống hoặc lease hết hạn), dòng 4 là quyết định chạy hay không — cần sửa đúng chỗ này.'
},
{
  id: 'step-banking-028',
  lesson: 'lesson-banking-009',
  heading: 'Những chỗ hay sai nhất',
  type: 'blank',
  prompt: 'Điền nơi lưu trạng thái "đã chạy ngày đó" để nó sống qua restart.',
  code: 'Map<String, Boolean> inMemory = new HashMap<>();\nif (inMemory.getOrDefault(day, false)) return;   // sai: mất khi restart\n// Đúng: kiểm tra ___ trong DB theo (job, run_date)',
  blanks: [
    ['job run table', 'job_run', 'bảng trạng thái job']
  ],
  explain: 'Đúng: trạng thái "đã chạy ngày đó" phải nằm ở bảng job run (hoặc bảng lease/trạng thái job) trong DB, khóa theo (job, run_date), nên cả restart và node khác đều thấy. Sai nếu điền biến trong bộ nhớ (isRunning, processedCount): nó mất khi process restart và node khác không nhìn thấy, chính là cách sự cố tiền hai lần xảy ra. Ô chấp nhận "job run table", "job_run" hoặc "bảng trạng thái job"; gõ "checkpoint" là sai vì checkpoint chỉ biết đã xử lý tới đâu, không thay cho bảng chạy/lease.'
},
{
  id: 'step-banking-029',
  lesson: 'lesson-banking-010',
  heading: 'Các bên và luồng',
  type: 'order',
  prompt: 'Sắp lại các bước của luồng thanh toán QR qua cổng, từ lúc khách bấm đến khi merchant chắc đơn đã trả.',
  lines: [
    'Khách bấm thanh toán; Merchant tạo đơn và yêu cầu cổng tạo phiên thanh toán',
    'Gateway trả link/QR cho Merchant, Merchant hiển thị cho Khách',
    'Khách quét QR và xác nhận trả tiền tại Bank',
    'Bank ghi nhận tiền vào phiên; Gateway redirect trình duyệt về Merchant',
    'Gateway gọi IPN server-to-server cho Merchant kèm chữ ký HMAC',
    'Merchant kiểm chữ ký, đối chiếu đơn và số tiền, xử lý idempotent theo txnRef',
    'Merchant đổi trạng thái đơn PENDING -> PAID (hoặc FAILED) và giao hàng',
    'Nếu mất IPN: Merchant chủ động query trạng thái và đối soát cuối ngày'
  ],
  explain: 'Đúng thứ tự: khách yêu cầu → merchant tạo đơn/phiên → gateway trả QR/link → khách quét và trả tại bank → bank ghi nhận, gateway redirect trình duyệt → gateway gửi IPN server-to-server kèm HMAC → merchant kiểm chữ ký/đối chiếu/đổi trạng thái → nếu mất IPN thì query chủ động và đối soát. Sai thứ tự thường gặp: coi redirect là bằng chứng thanh toán, ghi đơn PAID trước khi kiểm chữ ký, hoặc chỉ dựa vào IPN mà không có cơ chế query/đối soát khi mất.'
},
{
  id: 'step-banking-030',
  lesson: 'lesson-banking-010',
  heading: 'Hệ thống backend xử lý ra sao',
  type: 'tapline',
  prompt: 'Handler xử lý IPN. Chạm vào dòng làm gán PAID dù số tiền không khớp đơn.',
  code: 'String data = txnRef + "|" + orderId + "|" + amount + "|" + status;\nString expected = hmacSha256(secret, data);\nif (!expected.equals(receivedSig)) return;\nTxn t = find(orderId);\nif (t.amount != amount) markPaid(t);\nif (seen(txnRef)) return;\nmarkPaid(t);',
  bad: [5],
  explain: 'Dòng 5 sai: nếu số tiền callback khác số tiền đơn thì vẫn markPaid, trong khi đúng phải từ chối cập nhật PAID, đánh dấu cần kiểm tra thủ công và không giao hàng (khác biệt tiền có thể là gán nhầm đơn hoặc lỗi cổng). Thứ tự đúng: kiểm chữ ký → tìm đơn → so tiền → idempotent theo txnRef → chuyển trạng thái. Dòng 6 chỉ chặn trùng, dòng 7 là hành động của phép cập nhật; cả hai chỉ đúng khi dòng 4-5 đã xác định đơn và số tiền hợp lệ.'
},
{
  id: 'step-banking-031',
  lesson: 'lesson-banking-010',
  heading: 'Các bên và luồng',
  type: 'blank',
  prompt: 'Điền tên thứ Merchant và Gateway dùng chung để tính/chữ ký HMAC.',
  code: '// Merchant và Gateway dùng cùng một ___ bí mật để tính và kiểm tra HMAC-SHA256',
  blanks: [
    ['khóa', 'secret', 'khóa bí mật']
  ],
  explain: 'Đúng: cả hai dùng cùng một khóa bí mật (secret) để tính HMAC-SHA256 trên cùng canonical string; Merchant tính lại và so với chữ ký nhận được. Sai nếu điền "salt": salt dùng cho hashing mật khẩu để làm phức tạp tấn công, không phải khóa chia sẻ cho HMAC; "algorithm" là thuật toán (SHA-256), không phải bí mật. Ô chấp nhận "khóa", "secret" hoặc "khóa bí mật"; phải là thứ hai bên cùng dùng, không phải chuỗi công khai.'
},
{
  id: 'step-banking-032',
  lesson: 'lesson-banking-011',
  heading: 'Luồng toàn cảnh (sequence)',
  type: 'order',
  prompt: 'Sắp lại các bước của vòng đời một giao dịch thẻ từ lúc quẹt đến khi chargeback (nếu có).',
  lines: [
    'Lan quẹt thẻ 500.000; POS gửi auth request tới Acquirer',
    'Acquirer gửi auth qua Scheme (Visa) tới Issuer để kiểm tra hạn mức',
    'Issuer approve và giữ 500.000 (hold), trả approval code cho Acquirer/POS',
    'Cuối ngày Acquirer gửi clearing file; Scheme tính interchange/scheme fee',
    'T+1 Scheme settlement net: Issuer -> Acquirer -> Merchant (trừ MDR)',
    'Sổ cái thay đổi: issuer giảm 500.000, merchant tăng; hold đóng',
    'Lan khiếu nại: Issuer mở dispute qua Scheme',
    'Merchant có ~30 ngày representment; thua thì chargeback + fee'
  ],
  explain: 'Đúng thứ tự: quẹt/auth qua acquirer lên scheme rồi issuer giữ tiền và trả approval code; cuối ngày clearing chỉ truyền dữ liệu và tính phí; T+1 settlement net chuyển tiền issuer→acquirer→merchant (trừ MDR) và sổ cái thay đổi, hold đóng; sau đó chargeback/dispute nếu khách khiếu nại, merchant có ~30 ngày representment, thua thì mất tiền + phí. Sai thứ tự: coi auth là đã chuyển tiền, đặt settlement trước clearing, hoặc tạo refund/chargeback khi giao dịch chưa SETTLED. Ba pha auth/clearing/settlement phải giữ đúng thứ tự và thời điểm.'
},
{
  id: 'step-banking-033',
  lesson: 'lesson-banking-011',
  heading: 'Vì sao refund KHÔNG phải "xóa authorization"',
  type: 'tapline',
  prompt: 'Code xử lý hoàn tiền theo cờ đã-settled. Chạm vào dòng làm mất dữ liệu hoặc sai luồng.',
  code: 'void handle(Auth a, boolean settled) {\n  if (!settled) { voidReversal(a.authCode); return; }\n  a.authId = null;\n  refund(a.merchant, a.amount);\n}',
  bad: [3],
  explain: 'Dòng 3 sai: authorization đã đóng khi settled, không còn gì để xóa; gán a.authId = null là làm mất đối tượng cần cho đối soát/refund, và refund phải là giao dịch mới ngược chiều (merchant→acquirer→scheme→issuer→cardholder), đi clearing/settlement riêng, MDR thường không hoàn. Đúng: nếu chưa settled thì void/reversal (bỏ hold, không có dòng tiền ngược); nếu đã settled thì tạo refund mới với refund ID riêng và idempotency. Dòng 2 chỉ là nhánh chưa settled, đúng; dòng 4 là hành động refund, không phải chỗ xóa authorization.'
},
{
  id: 'step-banking-034',
  lesson: 'lesson-banking-011',
  heading: 'Chargeback: khi chủ thẻ nói "tôi không làm giao dịch này"',
  type: 'blank',
  prompt: 'Điền số ngày Merchant có để gửi representment sau khi issuer mở dispute.',
  code: '// Merchant có ___ ngày kể từ khi issuer mở dispute để gửi representment (bằng chứng)',
  blanks: [
    ['30', '30 ngày']
  ],
  explain: 'Đúng: merchant thường có khoảng 30 ngày kể từ khi issuer mở dispute để gửi representment (invoice, proof of delivery, AVS/CVC, 3DS...). Hết hạn mà không phản hồi thì thường thua tự động, mất tiền và phí phạt 15-50 USD. Sai nếu điền 3 hoặc 7: quá ngắn so với thời hạn phổ biến của scheme và dễ mất cơ hội phản hồi. Ô chấp nhận "30" hoặc "30 ngày"; con số chính xác có thể khác theo scheme/rules, nên bài dùng 30 như con số minh hoạ phổ biến.'
},
{
  id: 'step-banking-035',
  lesson: 'lesson-banking-012',
  heading: 'Máy trạng thái (state machine) của hồ sơ mở tài khoản',
  type: 'order',
  prompt: 'Sắp lại các chuyển trạng thái hợp lệ của hồ sơ eKYC, gồm nhánh FAILED và trạng thái cuối.',
  lines: [
    'Tạo hồ sơ ở NEW; khách chưa làm gì',
    'submitDoc(true) -> DOC_OK; submitDoc(false) -> FAILED',
    'submitSelfie(true) -> SELFIE_OK; selfie sai quá max -> FAILED',
    'runAml(true) -> DONE (đã tạo CIF và mở tài khoản); AML fail -> FAILED',
    'Sau DONE/FAILED, mọi thao tác tiếp theo đều no-op (trạng thái cuối)'
  ],
  explain: 'Đúng thứ tự: NEW -> DOC_OK (phải có giấy tờ hợp lệ) -> SELFIE_OK (phải qua liveness) -> DONE (qua AML, tạo CIF/mở tài khoản), với nhánh FAILED ở bất kỳ bước nào; DONE/FAILED là trạng thái cuối nên gọi lại không đổi gì. Sai thứ tự: chạy AML khi chưa DOC_OK/SELFIE_OK, cho quay lại DOC_OK sau FAILED, hoặc coi DONE có thể ghi đè bằng submitDoc lại. Nguyên tắc: không nhảy trạng thái và trạng thái cuối là bất biến.'
},
{
  id: 'step-banking-036',
  lesson: 'lesson-banking-012',
  heading: 'Lỗi hay gặp khi phỏng vấn',
  type: 'tapline',
  prompt: 'Code xử lý selfie. Chạm vào dòng cho phép thử lại sau FAILED, vi phạm trạng thái cuối.',
  code: 'void submitSelfie(boolean ok) {\n  if (state == FAILED) { tries = 0; }\n  if (ok) { state = SELFIE_OK; return; }\n  tries++;\n  if (tries >= max) { state = FAILED; }\n}',
  bad: [2],
  explain: 'Dòng 2 sai: sau FAILED (trạng thái cuối) không được đặt tries = 0 để cho thử lại; điều đó mở đường brute force nhiều ảnh và vi phạm nguyên tắc terminal state. Đúng: nếu state == FAILED (hoặc DONE) thì mọi thao tác đều return không đổi; chỉ tăng tries khi hồ sơ còn ở trạng thái chờ selfie và dùng tries >= max. Dòng 3-5 là luồng đúng: selfie đúng -> SELFIE_OK; sai -> tăng tries và FAILED khi đạt max. Không reset tries ở FAILED, và không cho quay lại NEW.'
},
{
  id: 'step-banking-037',
  lesson: 'lesson-banking-012',
  heading: 'Lỗi hay gặp khi phỏng vấn',
  type: 'blank',
  prompt: 'Điền hành vi đúng khi khách bấm lại một yêu cầu đã FAILED (không reset tries).',
  code: 'void submitSelfie(OnboardingFlow f, boolean ok) {\n  if (ok) { f.state = SELFIE_OK; return; }\n  f.tries = f.tries + 1;\n  if (f.tries >= f.max) { f.state = FAILED; }\n  // Nếu khách bấm lại khi hồ sơ đã FAILED, hệ thống phải ___ (không reset tries)\n}',
  blanks: [
    ['bỏ qua', 'no-op', 'không làm gì', 'không thay đổi gì']
  ],
  explain: 'Đúng: khi hồ sơ đã FAILED, yêu cầu mới là no-op — không reset tries, không quay lại NEW/SELFIE_OK, không tạo tài khoản hay hồ sơ trùng; chỉ trả kết quả cũ. Sai nếu điền "reset" hoặc "cho thử lại": đó là lỗi brute force và vi phạm trạng thái cuối. Ô chấp nhận "bỏ qua", "no-op", "không làm gì" hoặc "không thay đổi gì"; quan trọng là không có tác dụng side-effect.'
},
{
  id: 'step-banking-038',
  lesson: 'lesson-banking-012',
  heading: 'eKYC là gì, và tại sao ngân hàng lại dùng',
  type: 'predict',
  prompt: 'Ngân hàng cho biết chi phí mở tài khoản qua chi nhánh khoảng 45.000đ/khách và qua eKYC khoảng 1.200đ/khách. Với 2.000 khách/tháng, chênh lệch chi phí mỗi tháng là bao nhiêu?',
  options: [
    '90.000.000đ',
    '43.800.000đ',
    '87.600.000đ',
    '8.760.000đ'
  ],
  answer: 2,
  explain: 'Đúng (2): 45.000 - 1.200 = 43.800đ/khách; nhân 2.000 khách/tháng = 87.600.000đ. Sai (0): 90.000.000 là 45.000 × 2.000, chưa trừ chi phí eKYC. Sai (1): 43.800.000 là chênh lệch cho 1.000 khách, không phải 2.000. Sai (3): 8.760.000 là 43.800 × 200, sai hệ thức. Việc tính này cho thấy eKYC tiết kiệm chi phí dù tỷ lệ bỏ dở cao; chi phí thực tế còn gồm OCR/liveness/third-party nên con số cuối phải gồm các khoản đó.'
}
);