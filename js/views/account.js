/* View "account" — owner: task T33. Contract: see AGENTS.md "Views" + mục 10 (App.auth / App.sync). */
(function () {
  'use strict';

  App.i18n.add({
    vi: {
      'acc.title': 'Tài khoản',
      'acc.subSignedIn': 'Hồ sơ, trạng thái đồng bộ, hạn mức AI và dữ liệu của bạn.',
      'acc.subSignedOut': 'Đăng nhập để đồng bộ tiến độ và dùng AI chấm điểm.',
      'acc.subLocal': 'Tiến độ đang lưu trong trình duyệt này — đây là nơi quản lý dữ liệu của bạn.',
      'acc.accountBtn': 'Tài khoản',
      'acc.accountBtnName': 'Tài khoản — {name}',
      'acc.accountBtnAria': 'Tài khoản: {name}',
      'acc.syncOff': 'Tắt', 'acc.syncIdle': 'Đã đồng bộ', 'acc.syncing': 'Đang đồng bộ…', 'acc.syncError': 'Lỗi đồng bộ',
      'acc.kindGrade': 'Chấm câu trả lời', 'acc.kindReview': 'Review code', 'acc.kindRun': 'Chạy code', 'acc.kindInterview': 'Phỏng vấn AI',
      'acc.errUnknown': 'lỗi không xác định',
      'acc.statKnown': 'Đã thuộc', 'acc.statReview': 'Cần ôn', 'acc.statUnknown': 'Chưa biết', 'acc.statUnseen': 'Chưa học',
      'acc.statDue': 'Đến hạn ôn', 'acc.streakDays': '{n} ngày', 'acc.streakLbl': 'Chuỗi ngày đạt mục tiêu',
      'acc.notConfiguredTitle': 'Chưa bật tài khoản trên máy chủ này',
      'acc.notConfiguredBody': 'Bản deploy hiện tại chưa cấu hình đăng nhập. Mọi tính năng ôn tập vẫn dùng được bình thường — tiến độ được lưu <b>trong trình duyệt này</b>, không gửi lên máy chủ.',
      'acc.offL1': 'Không cần đăng nhập: ngân hàng câu hỏi, flashcard, trắc nghiệm, thuật toán và phỏng vấn thử đều hoạt động.',
      'acc.offL2': 'Dữ liệu không rời khỏi máy của bạn.',
      'acc.offL3': 'Đổi trình duyệt, xoá dữ liệu site hoặc dùng máy khác thì tiến độ sẽ mất — hãy xuất tiến độ định kỳ.',
      'acc.exportLocal': 'Xuất tiến độ',
      'acc.readPrivacy': 'Đọc quyền riêng tư',
      'acc.localStatsTitle': 'Tiến độ đang có trên máy này',
      'acc.localStatsNote': '“Xuất tiến độ” tải về file JSON; dùng “Nhập tiến độ” ở chân trang để nạp lại trên máy khác.',
      'acc.signInTitle': 'Đăng nhập để đồng bộ tiến độ',
      'acc.signInSub': 'Đăng nhập miễn phí, không cần mật khẩu.',
      'acc.benefit1Title': 'Đồng bộ nhiều thiết bị', 'acc.benefit1Text': 'Máy tính và điện thoại dùng chung tiến độ, lịch ôn và chuỗi học.',
      'acc.benefit2Title': 'Dùng AI chấm điểm', 'acc.benefit2Text': 'Chấm câu trả lời tự luận, review code và luyện phỏng vấn — có hạn mức mỗi ngày.',
      'acc.benefit3Title': 'Giữ lịch sử lâu dài', 'acc.benefit3Text': 'Lịch sử trắc nghiệm và phỏng vấn thử nằm trên cloud, không mất khi xoá dữ liệu trình duyệt.',
      'acc.benefit4Title': 'Bạn chủ dữ liệu', 'acc.benefit4Text': 'Tải toàn bộ dữ liệu về máy hoặc xoá tài khoản bất cứ lúc nào.',
      'acc.googleBtn': 'Đăng nhập với Google',
      'acc.emailLabel': 'Hoặc nhận link đăng nhập qua email',
      'acc.emailLabelNoG': 'Nhận link đăng nhập qua email',
      'acc.emailBtn': 'Gửi link đăng nhập',
      'acc.pwTabIn': 'Đăng nhập', 'acc.pwTabUp': 'Tạo tài khoản', 'acc.pwTabReset': 'Quên mật khẩu',
      'acc.pwEmail': 'Email', 'acc.pwPassword': 'Mật khẩu', 'acc.pwNew': 'Mật khẩu mới (≥ 8 ký tự)', 'acc.pwConfirm': 'Nhập lại mật khẩu',
      'acc.pwShow': 'Hiện mật khẩu',
      'acc.pwBtnIn': 'Đăng nhập', 'acc.pwBtnUp': 'Tạo tài khoản', 'acc.pwBtnReset': 'Gửi link đặt lại mật khẩu',
      'acc.pwMismatch': 'Hai mật khẩu không khớp.', 'acc.pwWorking': 'Đang xử lý…',
      'acc.pwConfirmSent': 'Đã tạo tài khoản. Mở email gửi tới {email} để xác nhận, rồi quay lại đăng nhập.',
      'acc.pwResetSent': 'Nếu {email} có tài khoản, link đặt lại mật khẩu đã được gửi. Kiểm tra cả mục Spam.',
      'acc.pwFail': 'Không thành công: {err}',
      'acc.magicToggle': 'Đăng nhập không cần mật khẩu (link qua email)',
      'acc.pwCardTitle': 'Mật khẩu', 'acc.pwCardSub': 'Đặt mật khẩu để đăng nhập bằng email + mật khẩu trên thiết bị khác (Google / link email vẫn dùng được).',
      'acc.pwRecoveryTitle': '🔑 Đặt mật khẩu mới', 'acc.pwRecoverySub': 'Bạn vừa mở link đặt lại mật khẩu. Nhập mật khẩu mới để hoàn tất.',
      'acc.pwSave': 'Lưu mật khẩu', 'acc.pwSaved': 'Đã lưu mật khẩu mới.',
      'acc.agree': 'Bằng cách đăng nhập bạn đồng ý với <a href="#/legal/privacy">Quyền riêng tư</a> và <a href="#/legal/terms">Điều khoản</a>.',
      'acc.profileTitle': 'Hồ sơ',
      'acc.noName': 'Chưa có tên',
      'acc.displayName': 'Tên hiển thị',
      'acc.namePlaceholder': 'Tên của bạn',
      'acc.saveName': 'Lưu tên',
      'acc.syncTitle': 'Đồng bộ',
      'acc.syncNow': 'Đồng bộ ngay',
      'acc.lastSync': 'Lần cuối: {date}',
      'acc.neverSynced': 'Chưa đồng bộ lần nào',
      'acc.syncErrorMsg': 'Lỗi: {err}',
      'acc.quotaTitle': 'Hạn mức AI hôm nay',
      'acc.loading': 'Đang tải…',
      'acc.quotaAria': 'Hạn mức AI đã dùng hôm nay',
      'acc.loadingKinds': 'Đang tải số liệu…',
      'acc.usageNum': '{used} / {limit} lượt',
      'acc.quotaUsed': '{p}% hạn mức đã dùng',
      'acc.quotaUnlimited': 'Chưa giới hạn',
      'acc.kindsEmpty': 'Chưa có dữ liệu chi tiết.',
      'acc.quotaFail': 'Không tải được hạn mức',
      'acc.quotaNoData': 'Chưa có dữ liệu hạn mức.',
      'acc.dataTitle': 'Dữ liệu của tôi',
      'acc.dataL1': '<b>Tải xuống toàn bộ dữ liệu</b> — file JSON gồm tiến độ trên máy này và dữ liệu đã đồng bộ lên cloud.',
      'acc.dataL2': '<b>Đăng xuất</b> — dữ liệu trên máy vẫn giữ nguyên, chỉ ngừng đồng bộ và ngừng dùng AI.',
      'acc.exportAll': 'Tải xuống toàn bộ dữ liệu',
      'acc.signOut': 'Đăng xuất',
      'acc.dangerTitle': 'Vùng nguy hiểm',
      'acc.dangerBody': 'Xoá tài khoản sẽ xoá vĩnh viễn tài khoản và toàn bộ dữ liệu đồng bộ trên cloud. Không thể hoàn tác.',
      'acc.deleteBtn': 'Xoá tài khoản',
      'acc.deleteStep2': 'Bước 2/2 — xác nhận',
      'acc.deleteLocalChk': 'Xoá cả dữ liệu trên máy này',
      'acc.deleteWordHint': 'Nhập <code>{word}</code> để bật nút xoá:',
      'acc.deleteForever': 'Xoá vĩnh viễn',
      'acc.cancel': 'Huỷ',
      'acc.opening': 'Đang mở…',
      'acc.signInFail': 'Không đăng nhập được: {err}',
      'acc.emailInvalid': 'Email không hợp lệ — kiểm tra lại địa chỉ.',
      'acc.emailSending': 'Đang gửi link đăng nhập…',
      'acc.emailSent': 'Đã gửi, kiểm tra hộp thư {email} để đăng nhập.',
      'acc.emailFail': 'Không gửi được link: {err}',
      'acc.nameEmpty': 'Tên hiển thị không được để trống.',
      'acc.saving': 'Đang lưu…',
      'acc.nameSaved': 'Đã lưu tên hiển thị.',
      'acc.saveFail': 'Không lưu được: {err}',
      'acc.syncing': 'Đang đồng bộ…',
      'acc.syncDone': 'Đã đồng bộ xong.',
      'acc.syncFail': 'Không đồng bộ được: {err}',
      'acc.exporting': 'Đang tổng hợp dữ liệu…',
      'acc.exportDone': 'Đã tải file dữ liệu xuống máy.',
      'acc.exportFail': 'Không xuất được: {err}',
      'acc.signingOut': 'Đang đăng xuất…',
      'acc.signOutDone': 'Đã đăng xuất.',
      'acc.signOutFail': 'Không đăng xuất được: {err}',
      'acc.deleting': 'Đang xoá tài khoản…',
      'acc.deleteDone': 'Đã xoá tài khoản. Bạn có thể đăng nhập lại bất cứ lúc nào.',
      'acc.deleteFail': 'Không xoá được: {err}',
      'acc.payTitle': 'Gói & thanh toán',
      'acc.payFree': 'Free', 'acc.payPro': 'Pro',
      'acc.payExpires': 'Hết hạn {date} (còn {n} ngày)',
      'acc.payExpired': 'Gói Pro đã hết hạn {date}',
      'acc.payFreeNote': 'Đang dùng gói miễn phí.',
      'acc.payAi': 'Lượt AI hôm nay', 'acc.payAiVal': '{used} / {limit} lượt',
      'acc.payIv': 'Phỏng vấn AI', 'acc.payIvWeek': '{used} / {limit} phiên tuần này', 'acc.payIvMonth': '{used} / {limit} phiên tháng này',
      'acc.payIvLimitWeek': '{limit} phiên/tuần', 'acc.payIvLimitMonth': '{limit} phiên/tháng',
      'acc.payCredits': 'Phiên mua lẻ', 'acc.payCreditsVal': '{n} phiên, hạn {date}', 'acc.payNoCredits': 'Không có',
      'acc.payNoMigration': 'Máy chủ chưa bật gói trả phí, số liệu gói có thể chưa đầy đủ.',
      'acc.payUpgrade': 'Nâng cấp Pro', 'acc.payRenew': 'Gia hạn / mua thêm',
      'acc.payHistory': 'Lịch sử thanh toán',
      'acc.payColDate': 'Ngày', 'acc.payColProduct': 'Gói', 'acc.payColAmount': 'Số tiền', 'acc.payColStatus': 'Trạng thái',
      'acc.payNoOrders': 'Chưa có giao dịch nào.',
      'acc.payOrdersOff': 'Thanh toán chưa được bật trên máy chủ này.',
      'acc.payOrdersFail': 'Không tải được lịch sử thanh toán: {err}',
      'acc.payLoadFail': 'Không tải được thông tin gói: {err}',
      'acc.payStPending': 'Đang chờ', 'acc.payStPaid': 'Đã thanh toán', 'acc.payStFailed': 'Lỗi', 'acc.payStCancelled': 'Đã huỷ',
      'acc.prod.pro_1m': 'Pro 1 tháng', 'acc.prod.pro_3m': 'Pro 3 tháng', 'acc.prod.pro_12m': 'Pro 12 tháng', 'acc.prod.interview_5': 'Gói 5 phiên phỏng vấn',
      'acc.payRefund': 'Cần hoàn tiền hoặc thanh toán chưa được kích hoạt? Xem <a href="#/legal/terms">điều khoản thanh toán & hoàn tiền</a>.',
      'acc.prefsTitle': 'Hiển thị', 'acc.showAll': 'Hiện tất cả tính năng', 'acc.showAllHint': 'Mặc định menu chỉ hiện phần luyện phỏng vấn cốt lõi. Bật để hiện thêm nhóm “Khác” (thi thử, chứng chỉ, dự án, việc làm, freelance…). Các trang vẫn mở được bằng đường dẫn trực tiếp.',
      'acc.offlineTitle': 'Học offline',
      'acc.offlineDesc': 'Tải khoảng 12 MB (đã nén) một lần. Sau đó bạn có thể học mọi tính năng (ngân hàng câu hỏi, flashcard, trắc nghiệm, thuật toán, phỏng vấn thử…) khi mất mạng trên trình duyệt này. Nội dung mới sẽ tự cập nhật khi có mạng.',
      'acc.offlineSaveDataWarn': 'Trình duyệt báo "tiết kiệm dữ liệu" bật. Việc tải ~12 MB có thể vượt gói dữ liệu di động.',
      'acc.offlineBtn': 'Tải toàn bộ dữ liệu',
      'acc.offlineProgress': 'Đang tải {done}/{total}…',
      'acc.offlineDone': 'Đã tải xong, có thể học offline.',
      'acc.offlinePartial': 'Một số phần chưa tải được, bấm lại để thử tiếp.',
      'acc.offlineLoading': 'Đang tải…',
    },
    en: {
      'acc.title': 'Account',
      'acc.subSignedIn': 'Your profile, sync status, AI quota and data.',
      'acc.subSignedOut': 'Sign in to sync progress and use AI grading.',
      'acc.subLocal': 'Progress is saved in this browser — this page manages your data.',
      'acc.accountBtn': 'Account',
      'acc.accountBtnName': 'Account — {name}',
      'acc.accountBtnAria': 'Account: {name}',
      'acc.syncOff': 'Off', 'acc.syncIdle': 'Synced', 'acc.syncing': 'Syncing…', 'acc.syncError': 'Sync error',
      'acc.kindGrade': 'Answer grading', 'acc.kindReview': 'Code review', 'acc.kindRun': 'Code run', 'acc.kindInterview': 'AI interview',
      'acc.errUnknown': 'unknown error',
      'acc.statKnown': 'Known', 'acc.statReview': 'Review', 'acc.statUnknown': 'Don\'t know', 'acc.statUnseen': 'Not studied',
      'acc.statDue': 'Due for review', 'acc.streakDays': '{n} days', 'acc.streakLbl': 'Daily goal streak',
      'acc.notConfiguredTitle': 'Accounts are not enabled on this server',
      'acc.notConfiguredBody': 'This deployment has no sign-in configured. All study features work as usual — progress is saved <b>in this browser</b> and never sent to a server.',
      'acc.offL1': 'No sign-in needed: question bank, flashcards, quizzes, algorithms and mock interviews all work.',
      'acc.offL2': 'Your data never leaves your machine.',
      'acc.offL3': 'Switching browsers, clearing site data or using another device loses progress — export it regularly.',
      'acc.exportLocal': 'Export progress',
      'acc.readPrivacy': 'Read the privacy notice',
      'acc.localStatsTitle': 'Progress stored on this device',
      'acc.localStatsNote': '"Export progress" downloads a JSON file; use "Import progress" in the footer to load it on another machine.',
      'acc.signInTitle': 'Sign in to sync your progress',
      'acc.signInSub': 'Sign in for free, no password needed.',
      'acc.benefit1Title': 'Sync across devices', 'acc.benefit1Text': 'Desktop and phone share progress, schedule and streak.',
      'acc.benefit2Title': 'AI grading', 'acc.benefit2Text': 'Grade written answers, review code and practise interviews — with a daily quota.',
      'acc.benefit3Title': 'History kept safe', 'acc.benefit3Text': 'Quiz and mock history lives in the cloud and survives browser resets.',
      'acc.benefit4Title': 'You own your data', 'acc.benefit4Text': 'Download all your data or delete your account at any time.',
      'acc.googleBtn': 'Sign in with Google',
      'acc.emailLabel': 'Or get a sign-in link by email',
      'acc.emailLabelNoG': 'Get a sign-in link by email',
      'acc.emailBtn': 'Email me a sign-in link',
      'acc.pwTabIn': 'Sign in', 'acc.pwTabUp': 'Create account', 'acc.pwTabReset': 'Forgot password',
      'acc.pwEmail': 'Email', 'acc.pwPassword': 'Password', 'acc.pwNew': 'New password (8+ characters)', 'acc.pwConfirm': 'Repeat password',
      'acc.pwShow': 'Show password',
      'acc.pwBtnIn': 'Sign in', 'acc.pwBtnUp': 'Create account', 'acc.pwBtnReset': 'Email me a reset link',
      'acc.pwMismatch': 'Passwords do not match.', 'acc.pwWorking': 'Working…',
      'acc.pwConfirmSent': 'Account created. Open the email sent to {email} to confirm it, then sign in.',
      'acc.pwResetSent': 'If {email} has an account, a reset link is on its way. Check Spam too.',
      'acc.pwFail': 'Failed: {err}',
      'acc.magicToggle': 'Sign in without a password (email link)',
      'acc.pwCardTitle': 'Password', 'acc.pwCardSub': 'Set a password to sign in with email + password on other devices (Google / email link keep working).',
      'acc.pwRecoveryTitle': '🔑 Set a new password', 'acc.pwRecoverySub': 'You opened a password reset link. Enter a new password to finish.',
      'acc.pwSave': 'Save password', 'acc.pwSaved': 'New password saved.',
      'acc.agree': 'By signing in you agree to the <a href="#/legal/privacy">Privacy notice</a> and <a href="#/legal/terms">Terms</a>.',
      'acc.profileTitle': 'Profile',
      'acc.noName': 'No name yet',
      'acc.displayName': 'Display name',
      'acc.namePlaceholder': 'Your name',
      'acc.saveName': 'Save name',
      'acc.syncTitle': 'Sync',
      'acc.syncNow': 'Sync now',
      'acc.lastSync': 'Last: {date}',
      'acc.neverSynced': 'Never synced yet',
      'acc.syncErrorMsg': 'Error: {err}',
      'acc.quotaTitle': 'AI quota today',
      'acc.loading': 'Loading…',
      'acc.quotaAria': 'AI quota used today',
      'acc.loadingKinds': 'Loading usage…',
      'acc.usageNum': '{used} / {limit} turns',
      'acc.quotaUsed': '{p}% of quota used',
      'acc.quotaUnlimited': 'No limit',
      'acc.kindsEmpty': 'No breakdown yet.',
      'acc.quotaFail': 'Could not load quota',
      'acc.quotaNoData': 'Quota data unavailable.',
      'acc.dataTitle': 'My data',
      'acc.dataL1': '<b>Download all data</b> — a JSON file with local progress and everything synced to the cloud.',
      'acc.dataL2': '<b>Sign out</b> — local data is kept; only syncing and AI usage stop.',
      'acc.exportAll': 'Download all data',
      'acc.signOut': 'Sign out',
      'acc.dangerTitle': 'Danger zone',
      'acc.dangerBody': 'Deleting your account permanently removes it and all synced cloud data. This cannot be undone.',
      'acc.deleteBtn': 'Delete account',
      'acc.deleteStep2': 'Step 2/2 — confirm',
      'acc.deleteLocalChk': 'Also delete data on this device',
      'acc.deleteWordHint': 'Type <code>{word}</code> to enable the delete button:',
      'acc.deleteForever': 'Delete permanently',
      'acc.cancel': 'Cancel',
      'acc.opening': 'Opening…',
      'acc.signInFail': 'Sign-in failed: {err}',
      'acc.emailInvalid': 'Invalid email — check the address.',
      'acc.emailSending': 'Sending the sign-in link…',
      'acc.emailSent': 'Sent — check the inbox of {email} to sign in.',
      'acc.emailFail': 'Could not send the link: {err}',
      'acc.nameEmpty': 'Display name cannot be empty.',
      'acc.saving': 'Saving…',
      'acc.nameSaved': 'Display name saved.',
      'acc.saveFail': 'Could not save: {err}',
      'acc.syncing': 'Syncing…',
      'acc.syncDone': 'Sync finished.',
      'acc.syncFail': 'Sync failed: {err}',
      'acc.exporting': 'Collecting data…',
      'acc.exportDone': 'Data file downloaded.',
      'acc.exportFail': 'Export failed: {err}',
      'acc.signingOut': 'Signing out…',
      'acc.signOutDone': 'Signed out.',
      'acc.signOutFail': 'Sign-out failed: {err}',
      'acc.deleting': 'Deleting account…',
      'acc.deleteDone': 'Account deleted. You can sign in again at any time.',
      'acc.deleteFail': 'Deletion failed: {err}',
      'acc.payTitle': 'Plan & billing',
      'acc.payFree': 'Free', 'acc.payPro': 'Pro',
      'acc.payExpires': 'Expires {date} ({n} days left)',
      'acc.payExpired': 'Pro expired on {date}',
      'acc.payFreeNote': 'You are on the free plan.',
      'acc.payAi': 'AI turns today', 'acc.payAiVal': '{used} / {limit} turns',
      'acc.payIv': 'AI interviews', 'acc.payIvWeek': '{used} / {limit} sessions this week', 'acc.payIvMonth': '{used} / {limit} sessions this month',
      'acc.payIvLimitWeek': '{limit} sessions/week', 'acc.payIvLimitMonth': '{limit} sessions/month',
      'acc.payCredits': 'Session pack', 'acc.payCreditsVal': '{n} sessions, valid until {date}', 'acc.payNoCredits': 'None',
      'acc.payNoMigration': 'Paid plans are not enabled on this server yet; plan data may be incomplete.',
      'acc.payUpgrade': 'Upgrade to Pro', 'acc.payRenew': 'Renew / buy more',
      'acc.payHistory': 'Payment history',
      'acc.payColDate': 'Date', 'acc.payColProduct': 'Plan', 'acc.payColAmount': 'Amount', 'acc.payColStatus': 'Status',
      'acc.payNoOrders': 'No payments yet.',
      'acc.payOrdersOff': 'Payments are not enabled on this server.',
      'acc.payOrdersFail': 'Could not load payment history: {err}',
      'acc.payLoadFail': 'Could not load plan details: {err}',
      'acc.payStPending': 'Pending', 'acc.payStPaid': 'Paid', 'acc.payStFailed': 'Failed', 'acc.payStCancelled': 'Cancelled',
      'acc.prod.pro_1m': 'Pro 1 month', 'acc.prod.pro_3m': 'Pro 3 months', 'acc.prod.pro_12m': 'Pro 12 months', 'acc.prod.interview_5': '5 interview sessions pack',
      'acc.payRefund': 'Need a refund, or a payment was not activated? See the <a href="#/legal/terms">payment & refund terms</a>.',
      'acc.prefsTitle': 'Display', 'acc.showAll': 'Show all features', 'acc.showAllHint': 'By default the menu shows only the core interview prep. Turn on to also show the “More” group (mock exams, certifications, projects, jobs, freelance…). Pages still open by direct link.',
      'acc.offlineTitle': 'Offline study',
      'acc.offlineDesc': 'Download ~12 MB (compressed) once. After that you can use all features (question bank, flashcards, quizzes, algorithms, mock interviews…) offline in this browser. New content auto-updates when online.',
      'acc.offlineSaveDataWarn': 'Browser reports "data saver" is on. Downloading ~12 MB may exceed your mobile data plan.',
      'acc.offlineBtn': 'Download all data',
      'acc.offlineProgress': 'Downloading {done}/{total}…',
      'acc.offlineDone': 'Download complete, ready for offline study.',
      'acc.offlinePartial': 'Some parts failed to download, press again to retry.',
      'acc.offlineLoading': 'Downloading…',
    },
  });

  const tr = (key, vars) => App.t('acc.' + key, vars);
  const esc = App.esc;

  // App.auth / App.sync do js/core/auth.js cung cấp. Fallback để view không vỡ nếu file chưa nạp.
  const auth = App.auth || {
    enabled: false, user: null,
    onChange() { return function () {}; },
    profile: async () => ({}),
    usageToday: async () => ({}),
    exportData: async () => ({}),
    updateDisplayName: async () => {},
    signInWithGoogle: async () => {},
    signInWithEmail: async () => {},
    signOut: async () => {},
    deleteAccount: async () => {},
  };
  const sync = App.sync || {
    status: 'off', lastSyncAt: null, lastError: null,
    onStatus() { return function () {}; },
    now: async () => {},
  };

  // Nhãn + icon cho từng trạng thái đồng bộ (nhãn qua App.t, đổi theo ngôn ngữ).
  const SYNC_STATE = {
    off: { icon: '○', labelKey: 'syncOff', cls: 'off' },
    idle: { icon: '✓', labelKey: 'syncIdle', cls: 'ok' },
    syncing: { icon: '⟳', labelKey: 'syncing', cls: 'accent' },
    error: { icon: '⚠', labelKey: 'syncError', cls: 'bad' },
  };

  // Tên loại lượt AI hiển thị trong hạn mức (khóa App.t các loại đã biết).
  const KIND_LABEL = {
    grade: 'kindGrade',
    review: 'kindReview',
    run: 'kindRun',
    interview: 'kindInterview',
  };

  // Từ khoá xác nhận ở bước 2 của xoá tài khoản.
  const DELETE_WORD = 'XOA';

  /** Chữ cái đầu của tên (avatar, nút trên thanh trên cùng). */
  function initialOf(name) {
    const s = String(name || '').trim();
    return s ? s.charAt(0).toUpperCase() : '?';
  }

  /** Tên hiển thị: ưu tiên tên trong hồ sơ, fallback về email. */
  function displayName(user) {
    if (!user) return '';
    return String(user.name || '').trim() || String(user.email || '').trim();
  }

  /** Thông điệp lỗi ngắn gọn từ exception. */
  function errText(e) {
    const m = e && e.message ? String(e.message) : tr('errUnknown');
    return m;
  }

  /**
   * Vẽ nút 👤 trên thanh trên cùng: khi đã đăng nhập thì hiện chữ cái đầu của tên.
   * Chỉ sửa phần tử qua DOM, không đụng index.html.
   */
  function paintAccountBtn() {
    const btn = document.querySelector('.account-btn');
    if (!btn) return;
    const u = auth.user;
    const name = displayName(u);
    btn.textContent = u ? (name ? initialOf(name) : '👤') : '👤';
    btn.title = u ? tr('accountBtnName', { name: name }) : tr('accountBtn');
    btn.setAttribute('aria-label', u ? tr('accountBtnAria', { name: name }) : tr('accountBtn'));
  }

  /** Tải file JSON về máy. */
  function downloadJson(obj, filename) {
    const blob = new Blob([JSON.stringify(obj, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  /** Thẻ số liệu nhỏ. */
  function statCard(num, label, cls) {
    return '<div class="stat"><div class="num ' + (cls || '') + '">' + esc(String(num)) + '</div>' +
      '<div class="lbl">' + esc(label) + '</div></div>';
  }

  /** Tóm tắt tiến độ đang lưu trên máy này. */
  function localStatsHtml() {
    const s = App.stats();
    const due = App.dueItems().length;
    const streak = App.game ? App.game.streak() : App.store.streak();
    return '<div class="grid acc-stats">' +
      statCard(s.known, tr('statKnown'), 'ok') +
      statCard(s.review, tr('statReview'), 'warn') +
      statCard(s.unknown, tr('statUnknown'), 'bad') +
      statCard(s.unseen, tr('statUnseen')) +
      statCard(due, tr('statDue'), 'accent') +
      statCard(tr('streakDays', { n: streak }), tr('streakLbl')) +
      '</div>';
  }

  /** Một mục lợi ích khi đăng nhập. */
  function benefit(icon, title, text) {
    return '<div class="acc-benefit"><span class="acc-benefit-ico" aria-hidden="true">' + icon + '</span>' +
      '<div><b>' + esc(title) + '</b><p>' + esc(text) + '</p></div></div>';
  }
  /** Trạng thái 1 — server chưa cấu hình tài khoản. */
  function notConfiguredHtml() {
    return '<section class="card acc-card acc-off">' +
      '<h2>' + tr('notConfiguredTitle') + '</h2>' +
      '<p class="muted">' + tr('notConfiguredBody') + '</p>' +
      '<ul class="acc-list">' +
        '<li>' + tr('offL1') + '</li>' +
        '<li>' + tr('offL2') + '</li>' +
        '<li>' + tr('offL3') + '</li>' +
      '</ul>' +
      '<div class="row acc-actions">' +
        '<button type="button" class="btn primary" id="accExportLocal">' + tr('exportLocal') + '</button>' +
        '<a class="btn" href="#/legal/privacy">' + tr('readPrivacy') + '</a>' +
      '</div>' +
    '</section>' +
    '<section class="card acc-card">' +
      '<h2>' + tr('localStatsTitle') + '</h2>' +
      localStatsHtml() +
      '<p class="small muted acc-note">' + tr('localStatsNote') + '</p>' +
    '</section>';
  }

  /** Trạng thái 2 — đã cấu hình nhưng chưa đăng nhập. */
  function signedOutHtml() {
    return '<section class="card acc-card">' +
      '<h2>' + tr('signInTitle') + '</h2>' +
      '<p class="muted">' + tr('signInSub') + '</p>' +
      '<div class="acc-benefits">' +
        benefit('⟳', tr('benefit1Title'), tr('benefit1Text')) +
        benefit('🤖', tr('benefit2Title'), tr('benefit2Text')) +
        benefit('🗂', tr('benefit3Title'), tr('benefit3Text')) +
        benefit('🔒', tr('benefit4Title'), tr('benefit4Text')) +
      '</div>' +
      // hide Google when it is switched off in Supabase (App.auth.providers comes from /auth/v1/settings)
      (App.auth.providers && !App.auth.providers.google ? '' :
        '<div class="row acc-actions">' +
          '<button type="button" class="btn primary lg" id="accGoogle">' + tr('googleBtn') + '</button>' +
        '</div>') +
      pwFormHtml() +
      '<details class="acc-magic"><summary>' + tr('magicToggle') + '</summary>' +
      '<form class="acc-email" id="accEmailForm" novalidate>' +
        '<label class="field"><span>' + (App.auth.providers && !App.auth.providers.google ? tr('emailLabelNoG') : tr('emailLabel')) + '</span>' +
          '<input class="input" type="email" id="accEmail" placeholder="ban@example.com" autocomplete="email">' +
        '</label>' +
        '<button type="submit" class="btn" id="accEmailBtn">' + tr('emailBtn') + '</button>' +
      '</form></details>' +
      '<p class="small acc-msg" id="accEmailMsg" role="status"></p>' +
      '<p class="small muted">' + tr('agree') + '</p>' +
    '</section>';
  }

  /** Email + mật khẩu: 3 chế độ (đăng nhập / tạo tài khoản / quên mật khẩu). */
  function pwFormHtml() {
    const tab = (mode, label) => '<button type="button" class="chip" role="tab" data-pw-mode="' + mode + '" aria-selected="false">' + label + '</button>';
    return '<form class="acc-pw" id="accPwForm" data-mode="in" novalidate>' +
      '<div class="chips acc-pw-tabs" role="tablist">' + tab('in', tr('pwTabIn')) + tab('up', tr('pwTabUp')) + tab('reset', tr('pwTabReset')) + '</div>' +
      '<label class="field"><span>' + tr('pwEmail') + '</span><input class="input" type="email" name="email" autocomplete="email" placeholder="ban@example.com" required></label>' +
      '<label class="field" data-pw-show="in up"><span data-pw-label>' + tr('pwPassword') + '</span><input class="input" type="password" name="password" autocomplete="current-password"></label>' +
      '<label class="field" data-pw-show="up"><span>' + tr('pwConfirm') + '</span><input class="input" type="password" name="confirm" autocomplete="new-password"></label>' +
      '<label class="small acc-pw-toggle" data-pw-show="in up"><input type="checkbox" data-pw-reveal> ' + tr('pwShow') + '</label>' +
      '<button type="submit" class="btn primary lg" data-pw-submit>' + tr('pwBtnIn') + '</button>' +
      '<p class="small acc-msg" data-pw-msg role="status"></p>' +
    '</form>';
  }

  /** Đặt / đổi mật khẩu khi đã đăng nhập; recovery = vừa mở link đặt lại mật khẩu. */
  function pwCardHtml(recovery) {
    return '<section class="card acc-card' + (recovery ? ' acc-recovery' : '') + '" id="accPwCard">' +
      '<h2>' + (recovery ? tr('pwRecoveryTitle') : tr('pwCardTitle')) + '</h2>' +
      '<p class="muted small">' + (recovery ? tr('pwRecoverySub') : tr('pwCardSub')) + '</p>' +
      '<form class="acc-pw-set" id="accPwSet" novalidate>' +
        '<label class="field"><span>' + tr('pwNew') + '</span><input class="input" type="password" name="password" autocomplete="new-password"></label>' +
        '<label class="field"><span>' + tr('pwConfirm') + '</span><input class="input" type="password" name="confirm" autocomplete="new-password"></label>' +
        '<button type="submit" class="btn' + (recovery ? ' primary' : '') + '">' + tr('pwSave') + '</button>' +
      '</form><p class="small acc-msg" data-pw-set-msg role="status"></p></section>';
  }

  function wirePwForm(root) {
    const form = root.querySelector('#accPwForm');
    if (!form) return;
    const msg = form.querySelector('[data-pw-msg]');
    const btn = form.querySelector('[data-pw-submit]');
    const field = n => form.querySelector('[name="' + n + '"]');
    const setMode = mode => {
      form.dataset.mode = mode;
      form.querySelectorAll('[data-pw-mode]').forEach(b => { const on = b.dataset.pwMode === mode; b.classList.toggle('active', on); b.setAttribute('aria-selected', String(on)); });
      form.querySelectorAll('[data-pw-show]').forEach(el => { el.hidden = el.dataset.pwShow.split(' ').indexOf(mode) < 0; });
      field('password').setAttribute('autocomplete', mode === 'up' ? 'new-password' : 'current-password');
      form.querySelector('[data-pw-label]').textContent = mode === 'up' ? tr('pwNew') : tr('pwPassword');
      btn.textContent = mode === 'up' ? tr('pwBtnUp') : mode === 'reset' ? tr('pwBtnReset') : tr('pwBtnIn');
      setMsg(msg, '', null);
    };
    setMode('in');
    form.addEventListener('click', e => { const b = e.target.closest('[data-pw-mode]'); if (b) setMode(b.dataset.pwMode); });
    form.querySelector('[data-pw-reveal]').addEventListener('change', e => {
      field('password').type = field('confirm').type = e.target.checked ? 'text' : 'password';
    });
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const mode = form.dataset.mode, email = String(field('email').value || '').trim(), pw = field('password').value;
      if (mode === 'up' && pw !== field('confirm').value) { setMsg(msg, tr('pwMismatch'), 'bad'); return; }
      btn.disabled = true;
      setMsg(msg, tr('pwWorking'), null);
      try {
        if (mode === 'in') { await auth.signInWithPassword(email, pw); setMsg(msg, '', null); }   // auth.onChange repaints the page
        else if (mode === 'up') {
          const r = await auth.signUpWithPassword(email, pw);
          if (r && r.confirm) setMsg(msg, tr('pwConfirmSent', { email: email }), 'ok');
        } else { await auth.resetPassword(email); setMsg(msg, tr('pwResetSent', { email: email }), 'ok'); }
      } catch (err) {
        setMsg(msg, tr('pwFail', { err: errText(err) }), 'bad');
      } finally { btn.disabled = false; }
    });
  }

  function wirePwCard(root) {
    const form = root.querySelector('#accPwSet');
    if (!form) return;
    const msg = root.querySelector('[data-pw-set-msg]');
    const field = n => form.querySelector('[name="' + n + '"]');
    form.addEventListener('submit', async e => {
      e.preventDefault();
      if (field('password').value !== field('confirm').value) { setMsg(msg, tr('pwMismatch'), 'bad'); return; }
      const b = form.querySelector('button');
      b.disabled = true;
      setMsg(msg, tr('pwWorking'), null);
      try { await auth.updatePassword(field('password').value); form.reset(); setMsg(msg, tr('pwSaved'), 'ok'); }
      catch (err) { setMsg(msg, tr('pwFail', { err: errText(err) }), 'bad'); }
      finally { b.disabled = false; }
    });
  }

  /** Avatar: ảnh nếu có, nếu không thì chữ cái đầu. */
  function avatarHtml(user) {
    const name = displayName(user);
    if (user && user.avatar) {
      return '<img class="acc-avatar-img" src="' + esc(user.avatar) + '" alt="" referrerpolicy="no-referrer">';
    }
    return '<span class="acc-avatar-initial">' + esc(initialOf(name)) + '</span>';
  }

  /** Trạng thái 3 — đã đăng nhập. */
  function signedInHtml(user) {
    const name = displayName(user);
    return '<section class="card acc-card acc-profile">' +
      '<h2>' + tr('profileTitle') + '</h2>' +
      '<div class="acc-profile-row">' +
        '<div class="acc-avatar" id="accAvatar">' + avatarHtml(user) + '</div>' +
        '<div class="acc-profile-info">' +
          '<div class="acc-name-line">' +
            '<b id="accNameText">' + esc(name || tr('noName')) + '</b>' +
            '<span class="badge accent" id="accRoleBadge" hidden>admin</span>' +
          '</div>' +
          '<div class="small muted" id="accEmailText">' + esc(user.email || '') + '</div>' +
        '</div>' +
      '</div>' +
      '<form class="acc-name-form" id="accNameForm">' +
        '<label class="field"><span>' + tr('displayName') + '</span>' +
          '<input class="input" id="accNameInput" maxlength="60" placeholder="' + esc(tr('namePlaceholder')) + '" value="' + esc(name) + '">' +
        '</label>' +
        '<button type="submit" class="btn" id="accNameBtn">' + tr('saveName') + '</button>' +
      '</form>' +
      '<p class="small acc-msg" id="accNameMsg" role="status"></p>' +
    '</section>' +
    syncHtml() + quotaHtml() + planHtml() + dataHtml() + offlineHtml() + dangerHtml();
  }

  /** Card trạng thái đồng bộ. */
  function syncHtml() {
    const st = SYNC_STATE[sync.status] || SYNC_STATE.off;
    return '<section class="card acc-card">' +
      '<h2>' + tr('syncTitle') + '</h2>' +
      '<div class="row acc-sync-row">' +
        '<span class="acc-sync-icon acc-sync-' + st.cls + '" id="accSyncIcon" aria-hidden="true">' + st.icon + '</span>' +
        '<div class="acc-sync-info">' +
          '<b id="accSyncLabel">' + esc(tr(st.labelKey)) + '</b>' +
          '<div class="small muted" id="accSyncMeta">' + esc(lastSyncText()) + '</div>' +
        '</div>' +
        '<span class="spacer"></span>' +
        '<button type="button" class="btn" id="accSyncBtn">' + tr('syncNow') + '</button>' +
      '</div>' +
      '<p class="small acc-msg" id="accSyncMsg" role="status"></p>' +
    '</section>';
  }

  /** Mô tả lần đồng bộ gần nhất. */
  function lastSyncText() {
    return sync.lastSyncAt ? tr('lastSync', { date: App.fmtDate(sync.lastSyncAt) }) : tr('neverSynced');
  }

  /** Card hạn mức AI hôm nay (số liệu nạp bằng usageToday()). */
  function quotaHtml() {
    return '<section class="card acc-card">' +
      '<h2>' + tr('quotaTitle') + '</h2>' +
      '<div class="row acc-quota-head">' +
        '<b id="accQuotaNum">' + tr('loading') + '</b>' +
        '<span class="spacer"></span>' +
        '<span class="small muted" id="accQuotaNote"></span>' +
      '</div>' +
      '<div class="progress acc-quota-bar" id="accQuotaBar" role="progressbar" aria-label="' + esc(tr('quotaAria')) + '"' +
        ' aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i style="width:0%"></i></div>' +
      '<div class="acc-quota-kinds" id="accQuotaKinds"><span class="small muted">' + tr('loadingKinds') + '</span></div>' +
    '</section>';
  }

  /** Card gói & thanh toán (T3137): số liệu nạp sau bằng App.pay.plan() / App.pay.orders(). */
  function planHtml() {
    return '<section class="card acc-card acc-plan" id="accPlan">' +
      '<div class="row acc-plan-head"><h2>' + tr('payTitle') + '</h2><span class="spacer"></span>' +
        '<span class="badge" id="accPlanBadge" hidden></span></div>' +
      '<p class="small muted" id="accPlanExp">' + tr('loading') + '</p>' +
      '<dl class="acc-plan-grid" id="accPlanGrid"></dl>' +
      '<p class="small muted" id="accPlanNote" hidden></p>' +
      '<div class="row acc-actions"><a class="btn primary" href="#/pricing" id="accPlanCta">' + tr('payUpgrade') + '</a></div>' +
      '<h3 class="acc-plan-sub">' + tr('payHistory') + '</h3>' +
      '<div id="accOrders"><span class="small muted">' + tr('loading') + '</span></div>' +
      '<p class="small muted acc-note">' + tr('payRefund') + '</p>' +
    '</section>';
  }

  const DAY_MS = 86400000;
  const vnd = n => (Number(n) || 0).toLocaleString('vi-VN') + 'đ';
  /** Ngày từ ms hoặc chuỗi ISO; không hợp lệ → '—'. */
  function dateText(v) {
    const ms = typeof v === 'number' ? v : Date.parse(v);
    return Number.isFinite(ms) ? App.fmtDate(ms) : '—';
  }
  // trạng thái đơn → [khoá nhãn, class badge]
  const ORDER_STATUS = { pending: ['payStPending', 'warn'], paid: ['payStPaid', 'ok'], failed: ['payStFailed', 'bad'], cancelled: ['payStCancelled', ''] };
  function productName(id) {
    const key = 'acc.prod.' + id;
    const t = App.t(key);
    return t && t !== key ? t : String(id || '—');
  }
  function planRow(label, value) {
    return '<div class="acc-plan-item"><dt>' + esc(label) + '</dt><dd>' + esc(value) + '</dd></div>';
  }
  /** Lỗi do bảng / view / cột chưa có (migration T3003 chưa chạy trong Supabase). */
  const isMissingSchema = e => /relation|does not exist|schema cache|column|could not find/i.test(String(e && e.message || ''));

  function ordersHtml(list) {
    if (!list.length) return '<p class="small muted">' + tr('payNoOrders') + '</p>';
    return '<div class="acc-orders-wrap"><table class="acc-orders"><thead><tr>' +
      '<th>' + tr('payColDate') + '</th><th>' + tr('payColProduct') + '</th><th class="num">' + tr('payColAmount') + '</th><th>' + tr('payColStatus') + '</th>' +
      '</tr></thead><tbody>' + list.map(o => {
        o = o || {};
        const st = ORDER_STATUS[o.status] || [null, ''];
        const label = st[0] ? tr(st[0]) : String(o.status || '—');
        return '<tr><td>' + esc(dateText(o.paid_at || o.created_at)) + '</td>' +
          '<td>' + esc(productName(o.product)) + '</td>' +
          '<td class="num">' + esc(vnd(o.amount)) + '</td>' +
          '<td><span class="badge' + (st[1] ? ' ' + st[1] : '') + '">' + esc(label) + '</span></td></tr>';
      }).join('') + '</tbody></table></div>';
  }

  /** Nạp gói hiện tại + lịch sử thanh toán. usageP: promise usageToday() dùng chung với card hạn mức. */
  async function loadPlan(root, usageP) {
    const pay = App.pay;
    const badge = root.querySelector('#accPlanBadge');
    const exp = root.querySelector('#accPlanExp');
    const grid = root.querySelector('#accPlanGrid');
    const note = root.querySelector('#accPlanNote');
    const cta = root.querySelector('#accPlanCta');
    const ordersBox = root.querySelector('#accOrders');
    if (!pay || typeof pay.plan !== 'function') {
      if (exp) exp.textContent = tr('payOrdersOff');
      if (ordersBox) ordersBox.innerHTML = '';
      return;
    }
    const settle = fn => Promise.resolve().then(fn).then(v => ({ v }), e => ({ e }));
    const [planR, usageR, ordersR] = await Promise.all([
      settle(() => pay.plan()),
      settle(() => usageP),
      settle(() => (typeof pay.orders === 'function' ? pay.orders(10) : [])),
    ]);

    if (planR.e || !planR.v) {
      if (exp) exp.textContent = tr('payLoadFail', { err: errText(planR.e) });
    } else {
      const p = planR.v;
      const pro = p.plan === 'pro';
      if (badge) { badge.hidden = false; badge.textContent = pro ? tr('payPro') : tr('payFree'); badge.className = 'badge' + (pro ? ' accent' : ''); }
      if (exp) {
        const ms = p.expiresAt == null ? NaN : Number(p.expiresAt);
        if (pro && Number.isFinite(ms)) exp.textContent = tr('payExpires', { date: dateText(ms), n: Math.max(0, Math.ceil((ms - Date.now()) / DAY_MS)) });
        else if (!pro && Number.isFinite(ms)) exp.textContent = tr('payExpired', { date: dateText(ms) });
        else exp.textContent = tr('payFreeNote');
      }
      if (cta) cta.textContent = pro ? tr('payRenew') : tr('payUpgrade');

      const rows = [];
      const u = usageR.e ? null : usageR.v;
      const aiLimit = u && Number(u.limit) > 0 ? Number(u.limit) : Number(p.aiDaily) || 0;
      if (u) rows.push(planRow(tr('payAi'), tr('payAiVal', { used: Number(u.used) || 0, limit: aiLimit || '∞' })));
      else if (aiLimit) rows.push(planRow(tr('payAi'), tr('payAiVal', { used: '—', limit: aiLimit })));
      const iv = p.interviews || {};
      const ivLimit = Number(iv.limit) || 0;
      const month = iv.per === 'month';
      const ivUsed = iv.used == null ? NaN : Number(iv.used);
      rows.push(planRow(tr('payIv'), Number.isFinite(ivUsed)
        ? tr(month ? 'payIvMonth' : 'payIvWeek', { used: ivUsed, limit: ivLimit })
        : tr(month ? 'payIvLimitMonth' : 'payIvLimitWeek', { limit: ivLimit })));
      const credits = Number(p.credits) || 0;
      rows.push(planRow(tr('payCredits'), credits > 0 ? tr('payCreditsVal', { n: credits, date: dateText(Number(p.creditsExpiresAt)) }) : tr('payNoCredits')));
      if (grid) grid.innerHTML = rows.join('');
      // used === null: view my_interview_usage chưa có → migration T3003 chưa chạy
      if (note) { note.hidden = Number.isFinite(ivUsed); note.textContent = Number.isFinite(ivUsed) ? '' : tr('payNoMigration'); }
    }

    if (!ordersBox) return;
    if (ordersR.e) {
      ordersBox.innerHTML = '<p class="small muted">' + esc(isMissingSchema(ordersR.e) ? tr('payOrdersOff') : tr('payOrdersFail', { err: errText(ordersR.e) })) + '</p>';
    } else {
      ordersBox.innerHTML = ordersHtml(Array.isArray(ordersR.v) ? ordersR.v : []);
    }
  }

  /** Card dữ liệu của tôi. */
  function dataHtml() {
    return '<section class="card acc-card">' +
      '<h2>' + tr('dataTitle') + '</h2>' +
      '<ul class="acc-list">' +
        '<li>' + tr('dataL1') + '</li>' +
        '<li>' + tr('dataL2') + '</li>' +
      '</ul>' +
      '<div class="row acc-actions">' +
        '<button type="button" class="btn" id="accExportAll">' + tr('exportAll') + '</button>' +
        '<button type="button" class="btn" id="accSignOut">' + tr('signOut') + '</button>' +
      '</div>' +
      '<p class="small acc-msg" id="accDataMsg" role="status"></p>' +
    '</section>';
  }

  /** Card hiển thị: bật/tắt chế độ tập trung (menu chỉ phần cốt lõi). */
  function prefsHtml() {
    return '<section class="card acc-card">' +
      '<h2>' + tr('prefsTitle') + '</h2>' +
      '<label class="row"><input type="checkbox" id="accShowAll"' + (App.showAll && App.showAll() ? ' checked' : '') + '> <span>' + tr('showAll') + '</span></label>' +
      '<p class="small muted">' + tr('showAllHint') + '</p>' +
    '</section>';
  }

  /** Card học offline. */
  function offlineHtml() {
    return '<section class="card acc-card">' +
      '<h2>' + tr('offlineTitle') + '</h2>' +
      '<p class="muted">' + tr('offlineDesc') + '</p>' +
      '<div class="row acc-actions">' +
        '<button type="button" class="btn primary" id="accOfflineBtn">' + tr('offlineBtn') + '</button>' +
      '</div>' +
      '<div class="progress acc-offline-progress" id="accOfflineProgress" role="progressbar" aria-label="' + esc(tr('offlineLoading')) + '" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" hidden><i></i></div>' +
      '<p class="small acc-msg" id="accOfflineMsg" role="status"></p>' +
    '</section>';
  }

  /** Vùng nguy hiểm: xoá tài khoản (xác nhận 2 bước). */
  function dangerHtml() {
    return '<section class="card acc-card acc-danger">' +
      '<h2>' + tr('dangerTitle') + '</h2>' +
      '<p class="small muted">' + tr('dangerBody') + '</p>' +
      '<div id="accDelStep1"><button type="button" class="btn bad" id="accDeleteBtn">' + tr('deleteBtn') + '</button></div>' +
      '<div id="accDelStep2" hidden>' +
        '<div class="acc-del-box">' +
          '<p class="acc-del-title"><b>' + tr('deleteStep2') + '</b></p>' +
          '<label class="acc-check"><input type="checkbox" id="accDelLocal"> ' + tr('deleteLocalChk') + '</label>' +
          '<p class="small">' + tr('deleteWordHint', { word: DELETE_WORD }) + '</p>' +
          '<input class="input acc-del-input" id="accDelWord" placeholder="' + DELETE_WORD + '" autocomplete="off" spellcheck="false">' +
          '<div class="row acc-actions">' +
            '<button type="button" class="btn bad" id="accDeleteConfirm" disabled>' + tr('deleteForever') + '</button>' +
            '<button type="button" class="btn ghost" id="accDeleteCancel">' + tr('cancel') + '</button>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<p class="small acc-msg" id="accDelMsg" role="status"></p>' +
    '</section>';
  }
  /** Ghi thông điệp trạng thái (kind: null | 'ok' | 'bad'). */
  function setMsg(el, text, kind) {
    if (!el) return;
    el.textContent = text;
    el.className = 'small acc-msg' + (kind ? ' acc-msg-' + kind : '');
  }

  /** Cập nhật riêng phần hồ sơ (tên/email/avatar) mà không cần vẽ lại cả trang. */
  function updateProfileUi(root, user) {
    const name = displayName(user);
    const nameText = root.querySelector('#accNameText');
    if (nameText) nameText.textContent = name || tr('noName');
    const emailText = root.querySelector('#accEmailText');
    if (emailText) emailText.textContent = (user && user.email) || '';
    const avatar = root.querySelector('#accAvatar');
    if (avatar) avatar.innerHTML = avatarHtml(user || {});
    const input = root.querySelector('#accNameInput');
    if (input && document.activeElement !== input) input.value = name;
    paintAccountBtn();
  }

  /** Cập nhật riêng dòng trạng thái đồng bộ. */
  function updateSyncUi(root) {
    const st = SYNC_STATE[sync.status] || SYNC_STATE.off;
    const icon = root.querySelector('#accSyncIcon');
    if (icon) { icon.textContent = st.icon; icon.className = 'acc-sync-icon acc-sync-' + st.cls; }
    const label = root.querySelector('#accSyncLabel');
    if (label) label.textContent = tr(st.labelKey);
    const meta = root.querySelector('#accSyncMeta');
    if (meta) meta.textContent = sync.lastError ? tr('syncErrorMsg', { err: sync.lastError }) : lastSyncText();
  }

  /** Nạp hồ sơ (role, tên hiển thị) — lỗi thì bỏ qua, coi như server chưa có dữ liệu. */
  async function loadProfile(root) {
    try {
      const p = await auth.profile();
      if (!p) return;
      const badge = root.querySelector('#accRoleBadge');
      if (badge) badge.hidden = p.role !== 'admin';
      const input = root.querySelector('#accNameInput');
      if (input && p.display_name && document.activeElement !== input && !input.value) {
        input.value = p.display_name;
      }
    } catch (e) { /* server chưa cấu hình: bỏ qua */ }
  }

  /** Nạp hạn mức AI hôm nay và vẽ thanh tiến độ. */
  async function loadUsage(root, usageP) {
    const num = root.querySelector('#accQuotaNum');
    const bar = root.querySelector('#accQuotaBar');
    const kinds = root.querySelector('#accQuotaKinds');
    const note = root.querySelector('#accQuotaNote');
    try {
      const u = await (usageP || auth.usageToday());
      if (!u) throw new Error(tr('quotaNoData'));
      const used = Number(u.used) || 0;
      const limit = Number(u.limit) || 0;
      const pct = limit > 0 ? Math.max(0, Math.min(100, Math.round(used / limit * 100))) : 0;
      const cls = pct >= 100 ? 'bad' : pct >= 80 ? 'warn' : 'accent';
      if (num) num.textContent = tr('usageNum', { used: used, limit: limit || '∞' });
      if (note) note.textContent = limit > 0 ? tr('quotaUsed', { p: pct }) : tr('quotaUnlimited');
      if (bar) {
        const fill = bar.querySelector('i');
        if (fill) { fill.className = cls; fill.style.width = pct + '%'; }
        bar.setAttribute('aria-valuenow', String(pct));
      }
      if (kinds) {
        const byKind = u.byKind || {};
        const keys = Object.keys(KIND_LABEL).concat(Object.keys(byKind).filter(k => !KIND_LABEL[k]));
        const rows = keys.map(k => '<div class="acc-quota-kind"><span>' + esc(KIND_LABEL[k] ? tr(KIND_LABEL[k]) : k) +
          '</span><b>' + esc(String(byKind[k] || 0)) + '</b></div>').join('');
        kinds.innerHTML = rows || '<span class="small muted">' + tr('kindsEmpty') + '</span>';
      }
    } catch (e) {
      if (num) num.textContent = tr('quotaFail');
      if (note) note.textContent = '';
      if (kinds) kinds.innerHTML = '<span class="small muted">' + esc(errText(e)) + '</span>';
      if (bar) { const fill = bar.querySelector('i'); if (fill) fill.style.width = '0%'; }
    }
  }
  /** Trạng thái 1: nút xuất tiến độ (bấm hộ nút #exportBtn có sẵn ở footer). */
  function wireNotConfigured(root) {
    const btn = root.querySelector('#accExportLocal');
    if (!btn) return;
    btn.addEventListener('click', () => {
      const exp = document.getElementById('exportBtn');
      if (exp) { exp.click(); return; }
      downloadJson(App.store.data, 'senior-java-prep-progress.json');
    });
  }

  /** Trạng thái 2: đăng nhập Google hoặc link qua email. */
  function wireSignedOut(root) {
    const out = root.querySelector('#accEmailMsg');
    const g = root.querySelector('#accGoogle');
    if (g) g.addEventListener('click', async () => {
      g.disabled = true;
      g.textContent = tr('opening');
      try {
        await auth.signInWithGoogle();
      } catch (e) {
        g.disabled = false;
        g.textContent = tr('googleBtn');
        setMsg(out, tr('signInFail', { err: errText(e) }), 'bad');
      }
    });

    const form = root.querySelector('#accEmailForm');
    if (!form) return;
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const input = root.querySelector('#accEmail');
      const btn = root.querySelector('#accEmailBtn');
      const email = String(input.value || '').trim();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
        setMsg(out, tr('emailInvalid'), 'bad');
        return;
      }
      btn.disabled = true;
      setMsg(out, tr('emailSending'), null);
      try {
        await auth.signInWithEmail(email);
        setMsg(out, tr('emailSent', { email: email }), 'ok');
        input.value = '';
      } catch (e) {
        setMsg(out, tr('emailFail', { err: errText(e) }), 'bad');
      } finally {
        btn.disabled = false;
      }
    });
  }

  /** Trạng thái 3: hồ sơ, đồng bộ, xuất dữ liệu, đăng xuất. */
  function wireSignedIn(root) {
    // Hồ sơ — sửa tên hiển thị.
    const nameForm = root.querySelector('#accNameForm');
    const nameMsg = root.querySelector('#accNameMsg');
    if (nameForm) nameForm.addEventListener('submit', async e => {
      e.preventDefault();
      const input = root.querySelector('#accNameInput');
      const btn = root.querySelector('#accNameBtn');
      const name = String(input.value || '').trim();
      if (!name) { setMsg(nameMsg, tr('nameEmpty'), 'bad'); return; }
      btn.disabled = true;
      setMsg(nameMsg, tr('saving'), null);
      try {
        await auth.updateDisplayName(name);
        if (auth.user) auth.user.name = name;
        updateProfileUi(root, auth.user);
        setMsg(nameMsg, tr('nameSaved'), 'ok');
      } catch (e) {
        setMsg(nameMsg, tr('saveFail', { err: errText(e) }), 'bad');
      } finally {
        btn.disabled = false;
      }
    });

    // Đồng bộ — bấm để đồng bộ ngay.
    const syncBtn = root.querySelector('#accSyncBtn');
    const syncMsg = root.querySelector('#accSyncMsg');
    if (syncBtn) syncBtn.addEventListener('click', async () => {
      syncBtn.disabled = true;
      setMsg(syncMsg, tr('syncing'), null);
      try {
        await sync.now();
        setMsg(syncMsg, tr('syncDone'), 'ok');
      } catch (e) {
        setMsg(syncMsg, tr('syncFail', { err: errText(e) }), 'bad');
      } finally {
        syncBtn.disabled = false;
      }
    });

    // Dữ liệu của tôi — tải xuống toàn bộ dữ liệu.
    const dataMsg = root.querySelector('#accDataMsg');
    const expBtn = root.querySelector('#accExportAll');
    if (expBtn) expBtn.addEventListener('click', async () => {
      expBtn.disabled = true;
      setMsg(dataMsg, tr('exporting'), null);
      try {
        const data = await auth.exportData();
        downloadJson(data, 'senior-java-prep-data-' + App.dayKey(Date.now()) + '.json');
        setMsg(dataMsg, tr('exportDone'), 'ok');
      } catch (e) {
        setMsg(dataMsg, tr('exportFail', { err: errText(e) }), 'bad');
      } finally {
        expBtn.disabled = false;
      }
    });

    // Học offline — tải toàn bộ dữ liệu để dùng khi mất mạng.
    const offlineBtn = root.querySelector('#accOfflineBtn');
    const offlineProgress = root.querySelector('#accOfflineProgress');
    const offlineMsg = root.querySelector('#accOfflineMsg');
    if (offlineBtn) offlineBtn.addEventListener('click', async () => {
      // Cảnh báo nếu trình duyệt bật "tiết kiệm dữ liệu".
      if (navigator.connection && navigator.connection.saveData) {
        setMsg(offlineMsg, tr('offlineSaveDataWarn'), 'warn');
      }
      offlineBtn.disabled = true;
      offlineProgress.hidden = false;
      offlineProgress.querySelector('i').style.width = '0%';
      offlineProgress.setAttribute('aria-valuenow', '0');
      setMsg(offlineMsg, tr('offlineLoading'), null);
      try {
        const allLoaded = await App.loadAllData((done, total) => {
          // Chỉ cập nhật DOM nếu phần tử vẫn còn trong document (người dùng chưa rời trang).
          if (!document.body.contains(offlineProgress)) return;
          const pct = total > 0 ? Math.round(done / total * 100) : 0;
          offlineProgress.querySelector('i').style.width = pct + '%';
          offlineProgress.setAttribute('aria-valuenow', String(pct));
          setMsg(offlineMsg, tr('offlineProgress', { done: done, total: total }), null);
        });
        if (!document.body.contains(offlineProgress)) return; // trang đã bị gỡ
        if (allLoaded) {
          setMsg(offlineMsg, tr('offlineDone'), 'ok');
        } else {
          setMsg(offlineMsg, tr('offlinePartial'), 'bad');
          offlineBtn.disabled = false;
        }
      } catch (e) {
        if (!document.body.contains(offlineProgress)) return;
        setMsg(offlineMsg, tr('offlinePartial'), 'bad');
        offlineBtn.disabled = false;
      }
    });

    // Đăng xuất.
    const outBtn = root.querySelector('#accSignOut');
    if (outBtn) outBtn.addEventListener('click', async () => {
      outBtn.disabled = true;
      setMsg(dataMsg, tr('signingOut'), null);
      try {
        await auth.signOut();
        setMsg(dataMsg, tr('signOutDone'), 'ok');
      } catch (e) {
        setMsg(dataMsg, tr('signOutFail', { err: errText(e) }), 'bad');
        outBtn.disabled = false;
      }
    });

    wireDelete(root);

    // Số liệu từ server (hồ sơ + hạn mức) nạp sau khi vẽ.
    loadProfile(root);
    const usageP = Promise.resolve().then(() => auth.usageToday());
    usageP.catch(() => {});   // each card shows the error itself
    loadUsage(root, usageP);
    loadPlan(root, usageP);
  }

  /** Xoá tài khoản — xác nhận 2 bước, bước 2 phải gõ đúng từ khoá. */
  function wireDelete(root) {
    const step1 = root.querySelector('#accDelStep1');
    const step2 = root.querySelector('#accDelStep2');
    const btn = root.querySelector('#accDeleteBtn');
    const word = root.querySelector('#accDelWord');
    const confirmBtn = root.querySelector('#accDeleteConfirm');
    const cancelBtn = root.querySelector('#accDeleteCancel');
    const localChk = root.querySelector('#accDelLocal');
    const msg = root.querySelector('#accDelMsg');
    if (!step1 || !step2 || !btn || !word || !confirmBtn) return;

    btn.addEventListener('click', () => {
      step1.hidden = true;
      step2.hidden = false;
      word.value = '';
      confirmBtn.disabled = true;
      if (word.focus) word.focus();
    });

    if (cancelBtn) cancelBtn.addEventListener('click', () => {
      step2.hidden = true;
      step1.hidden = false;
      word.value = '';
      confirmBtn.disabled = true;
    });

    word.addEventListener('input', () => {
      confirmBtn.disabled = String(word.value || '').trim().toUpperCase() !== DELETE_WORD;
    });

    confirmBtn.addEventListener('click', async () => {
      confirmBtn.disabled = true;
      setMsg(msg, tr('deleting'), null);
      try {
        const clearLocal = !!(localChk && localChk.checked);
        await auth.deleteAccount({ clearLocal: clearLocal });
        if (clearLocal) App.store.reset();
        setMsg(msg, tr('deleteDone'), 'ok');
        paintAccountBtn();
      } catch (e) {
        setMsg(msg, tr('deleteFail', { err: errText(e) }), 'bad');
        confirmBtn.disabled = false;
      }
    });
  }
  /**
   * Vẽ trang theo trạng thái hiện tại của App.auth.
   * @param {HTMLElement} root
   * @param {Function} repaint vẽ lại toàn bộ trang (dùng khi đăng nhập/đăng xuất)
   * @returns {Function} cleanup
   */
  function mount(root, repaint) {
    const unsubs = [];
    const user = auth.user;
    const recovery0 = !!auth.recovery;
    const sub = user ? tr('subSignedIn') :
      (auth.enabled ? tr('subSignedOut') : tr('subLocal'));

    root.innerHTML = '<div class="page-head"><div><h1>' + tr('title') + '</h1>' +
      '<p>' + esc(sub) + '</p></div></div>' +
      (auth.enabled ? (user ? (auth.recovery ? pwCardHtml(true) : '') + signedInHtml(user) + (auth.recovery || !auth.updatePassword ? '' : pwCardHtml(false)) : signedOutHtml()) : notConfiguredHtml());

    const head = root.querySelector('.page-head');
    if (head) head.insertAdjacentHTML('afterend', prefsHtml());
    const showAllBox = root.querySelector('#accShowAll');
    if (showAllBox) showAllBox.addEventListener('change', () => App.setShowAll(showAllBox.checked));

    // Nút tài khoản trên thanh trên cùng luôn khớp với trạng thái đăng nhập.
    paintAccountBtn();

    if (!auth.enabled) wireNotConfigured(root);
    else if (!user) { wireSignedOut(root); wirePwForm(root); }
    else { wireSignedIn(root); wirePwCard(root); }

    // Đăng nhập/đăng xuất: nếu chỉ đổi tên thì cập nhật tại chỗ, còn lại vẽ lại trang.
    unsubs.push(auth.onChange(u => {
      if (user && u && user.id === u.id && !!auth.recovery === recovery0) { updateProfileUi(root, u); return; }
      repaint();
    }));
    // Trạng thái đồng bộ thay đổi → cập nhật riêng dòng trạng thái.
    unsubs.push(sync.onStatus(() => updateSyncUi(root)));

    return () => {
      unsubs.forEach(fn => { try { fn(); } catch (e) { console.error(e); } });
    };
  }

  App.registerView('account', {
    get title() { return App.t('acc.title'); },
    render(root) {
      let dispose = null;
      const repaint = () => {
        if (dispose) { dispose(); dispose = null; }
        dispose = mount(root, repaint);
      };
      repaint();
      return () => { if (dispose) { dispose(); dispose = null; } };
    },
  });

  // Nút 👤 trên thanh trên cùng: hiện chữ cái đầu của tên khi đã đăng nhập.
  auth.onChange(paintAccountBtn);
  sync.onStatus(paintAccountBtn);
  paintAccountBtn();
})();
