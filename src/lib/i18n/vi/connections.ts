// Chuỗi giao diện tiếng Việt - nhóm "connections". Chỉ agent sở hữu nhóm này sửa file này.
export const connections = {
  /** screen-reader prefix of the "next step" line under a connection status message */
  statusHintLabel: "Việc cần làm:",

  list: {
    title: "Kết nối",
    metaTitle: "Kết nối",
    description:
      "Kết nối tài khoản quảng cáo, bot Telegram nhận thông báo, thư mục / sheet Google Drive và token Apify cho AI dùng.",
    /** per top tab (Quảng cáo · Telegram · Google Drive · Apify) */
    descriptionAds:
      "Dán token từ app developer để kết nối tài khoản quảng cáo cho AI xem chỉ số và điều khiển chiến dịch.",
    descriptionTelegram:
      "Thêm bot Telegram để nhận cảnh báo kết nối, thay đổi do AI thực hiện và tin nhắn từ AI.",
    descriptionDrive:
      "Khai báo thư mục ảnh, video hoặc Google Sheet kế hoạch để AI lấy file lên quảng cáo.",
    descriptionApify:
      "Thêm API token Apify để AI lấy dữ liệu sàn TMĐT, mạng xã hội, Google Maps… qua MCP; hệ thống tự xoay vòng token.",
    add: "Thêm kết nối",
    tabAll: "Tất cả nền tảng",
    /** top tab of the ad connections (the platform is a filter inside it) */
    tabAds: "Quảng cáo",
    filterPlatform: "Nền tảng",
    searchPlaceholder: "Tìm theo tên kết nối…",
    searchLabel: "Tìm kết nối",
    filterStatus: "Trạng thái",
    tableLabel: "Danh sách kết nối",
    colName: "Tên",
    colPlatform: "Nền tảng",
    colOwner: "Người tạo",
    colAccounts: "TKQC",
    colStatus: "Trạng thái",
    colExpires: "Hạn token",
    colChecked: "Kiểm tra lúc",
    noExpiry: "Không hạn",
    accountsOf: (enabled: number, total: number) =>
      `${enabled}/${total} đang bật`,
    emptyTitle: "Chưa có kết nối nào",
    emptyDescription:
      "Thêm kết nối đầu tiên để bắt đầu điều khiển quảng cáo từ AI.",
    /** Telegram channels exist but no ad connection (or none on this platform tab) */
    emptyAdsTitle: "Chưa có kết nối quảng cáo",
    emptyAdsPlatformTitle: (platform: string) => `Chưa có kết nối ${platform}`,
    emptyAdsDescription:
      "Thêm kết nối quảng cáo để AI xem chỉ số và điều khiển chiến dịch.",
    addAds: "Thêm kết nối quảng cáo",
    addAdsPlatform: (platform: string) => `Thêm kết nối ${platform}`,
    emptyFilteredTitle: "Không có kết nối phù hợp",
    emptyFilteredDescription: "Thử đổi từ khoá tìm kiếm hoặc bỏ bớt bộ lọc.",
    openDetail: (name: string) => `Mở kết nối ${name}`,
    tabsLabel: "Loại kết nối",
    /** short tab label on phones (< sm): four tabs must fit 360 px */
    tabDriveShort: "Drive",
  },

  new: {
    title: "Thêm kết nối",
    metaTitle: "Thêm kết nối",
    description:
      "Chọn nền tảng, dán thông tin từ app developer rồi kiểm tra trước khi lưu.",
    steps: {
      platform: "Chọn nền tảng",
      platformDesc: "Quảng cáo hoặc kênh thông báo",
      credentials: "Nhập thông tin",
      credentialsDesc: "Token và thông tin app",
      verify: "Kiểm tra & chọn tài khoản",
      verifyDesc: "Xác thực và đồng bộ TKQC",
    },
    choosePlatform: "Bạn muốn thêm loại kết nối nào?",
    choosePlatformHint:
      "Mỗi nền tảng có thể thêm nhiều kết nối. Bạn có thể đổi lại ở bước sau.",
    stepProgress: (n: number, total: number, title: string) =>
      `Bước ${n}/${total} · ${title}`,
    formTitle: (platform: string) => `Thông tin kết nối ${platform}`,
    formDescription:
      "Thông tin được mã hoá trước khi lưu và không bao giờ hiển thị lại.",
    nameLabel: "Tên kết nối",
    namePlaceholder: "Ví dụ: BM chính, TikTok Shop VN…",
    nameHelp: "Tên gợi nhớ để bạn và đồng nghiệp nhận ra kết nối này.",
    guideTitle: (platform: string) => `Cách lấy token ${platform}`,
    optional: "(tuỳ chọn)",
    comingSoon: "Sắp ra mắt",
    comingSoonCard: "Kết nối này sẽ có trong phiên bản tới.",
    comingSoonAria: (name: string) => `${name} - sắp ra mắt`,
    comingSoonTitle: (name: string) => `Kết nối ${name} chưa sẵn sàng`,
    comingSoonBody: (name: string) =>
      `Kết nối ${name} đang được hoàn thiện và sẽ có trong phiên bản cập nhật tới. Khi có bản mới, quản trị viên sẽ thấy thông báo ở Cài đặt → Cập nhật hệ thống. Hiện bạn có thể dùng Meta và OpenAI Ads.`,
    comingSoonClose: "Đã hiểu",
    /** step 1 groups */
    groupAds: "Quảng cáo",
    groupAdsHint: "Kết nối tài khoản quảng cáo để AI xem chỉ số và điều khiển chiến dịch.",
    groupNotify: "Kênh thông báo",
    groupNotifyHint: "Nhận cảnh báo kết nối, thay đổi do AI thực hiện và tin nhắn từ AI.",
    groupCreative: "Kho creative",
    groupCreativeHint: "Khai báo thư mục hoặc Google Sheet để AI lấy ảnh, video lên quảng cáo.",
    groupData: "Nguồn dữ liệu",
    groupDataHint: "Cho AI lấy dữ liệu sàn TMĐT, mạng xã hội, Google Maps… để phân tích (qua Apify).",
    /** Google Ads card label: YouTube ads run through a Google Ads connection */
    googleWithYoutube: "Google Ads (gồm YouTube)",
    /** YouTube ads run through the Google Ads connection (one card, one form) */
    youtube: {
      cardNote: "Quảng cáo YouTube (chiến dịch Video, Demand Gen) cũng chạy qua kết nối này.",
      noteTitle: "YouTube Ads chạy qua Google Ads",
      note: "Quảng cáo YouTube được quản lý trong tài khoản Google Ads, nên bạn chỉ cần tạo một kết nối Google Ads. Chiến dịch Video (YouTube) chỉ xem được qua API (báo cáo, danh sách); chiến dịch Demand Gen xem và điều chỉnh được (bật/tắt, ngân sách).",
      guideSummary:
        "YouTube không có API quảng cáo riêng: chiến dịch YouTube nằm trong tài khoản Google Ads, nên kết nối này dùng được cho cả quảng cáo YouTube.",
      guideWarning:
        "Chiến dịch Video (YouTube) chỉ xem được qua API - muốn sửa hãy vào Google Ads. Chiến dịch Demand Gen bật/tắt và đổi ngân sách được từ AI.",
    },
    telegram: {
      label: "Telegram",
      card: "Bot gửi cảnh báo và thông báo vào nhóm, kênh hoặc chat riêng",
    },
    drive: {
      label: "Google Drive",
      card: "Thư mục ảnh, video hoặc Google Sheet kế hoạch creative - AI lấy file từ đây khi lên quảng cáo",
    },
    apify: {
      label: "Apify",
      card: "API token Apify - AI lấy dữ liệu Shopee, TikTok, Facebook, Google Maps… rồi phân tích giúp bạn",
    },
    modeLabel: "Cách nhập",
    modeToken: "Dán access token",
    modeAuthCode: "Đổi auth_code",
    appIdLabel: "App ID",
    appIdPlaceholder: "Ví dụ: 7312345678901234567",
    appSecretLabel: "Secret của app",
    authCodeLabel: "auth_code",
    authCodePlaceholder:
      "Dán auth_code trên thanh địa chỉ sau khi advertiser đồng ý",
    authCodeHelp:
      "Mã chỉ dùng được 1 lần và hết hạn sau 1 giờ. Khi bạn bấm Đổi mã & lưu kết nối, hệ thống tự lấy token dài hạn từ TikTok và lưu ngay - token không hiện trên trình duyệt.",
    authCodeModeHint:
      "Sau khi advertiser bấm đồng ý ở link uỷ quyền của app, TikTok chuyển về địa chỉ chuyển hướng kèm ?auth_code=…. Nếu địa chỉ đó là trang này, ô auth_code được điền sẵn và mã được xoá khỏi thanh địa chỉ; nếu không, sao chép giá trị đó và dán vào đây.",
    authCodeSubmit: "Đổi mã & lưu kết nối",
    authCodeSuccess: "Đã đổi auth_code và lưu kết nối.",
    authCodeFailedTitle: "Không đổi được auth_code",
    verifyNow: "Kiểm tra kết nối",
    verifying: "Đang kiểm tra token và tìm tài khoản quảng cáo…",
    verifyingHint: "Việc này có thể mất vài giây. Vui lòng không đóng trang.",
    verifyFailedTitle: "Không kiểm tra được kết nối",
    verifyFailedHintsTitle: "Bạn có thể thử",
    verifyFailedHints: [
      "Kiểm tra token dán đủ, không thừa hoặc thiếu ký tự và đúng nền tảng đã chọn.",
      "Tạo token mới trong trang quản lý của nền tảng rồi dán lại (token cũ có thể đã hết hạn hoặc bị thu hồi).",
      'Nếu nền tảng đang bận, bấm "Kiểm tra lại" sau ít phút.',
    ],
    verifyOkTitle: "Token hợp lệ",
    tokenExpires: (date: string) => `Hết hạn: ${date}`,
    tokenNoExpiry: "Không có hạn sử dụng",
    scopes: "Quyền (scope)",
    warnings: "Lưu ý",
    accountsTitle: "Tài khoản quảng cáo tìm thấy",
    accountsDescription:
      "Bật những tài khoản được phép dùng trong MCP. Bạn có thể đổi lại sau trong trang chi tiết.",
    accountsCount: (n: number) => `${n} tài khoản`,
    accountsPicked: (on: number, total: number) =>
      `Đang bật ${on}/${total} tài khoản`,
    noAccounts:
      "Token hợp lệ nhưng chưa thấy tài khoản quảng cáo nào. Kiểm tra lại quyền đã cấp cho token.",
    enableAll: "Bật tất cả",
    disableAll: "Tắt tất cả",
    resetDefaults: "Mặc định",
    resetDefaultsLabel: "Đặt lại về trạng thái bật/tắt mặc định",
    /** shown when some found accounts start OFF (see isDefaultEnabled) */
    defaultOffNote: {
      both: "TKQC đã đóng/vô hiệu hoá/chờ duyệt và tài khoản quản lý (MCC) mặc định tắt. Bật tay những tài khoản bạn thật sự cần dùng trong MCP.",
      inactive:
        "TKQC đã đóng/vô hiệu hoá/chờ duyệt mặc định tắt. Bật tay những tài khoản bạn thật sự cần dùng trong MCP.",
      manager:
        "Tài khoản quản lý (MCC) mặc định tắt vì không chứa chiến dịch riêng. Bật tay nếu bạn thật sự cần dùng trong MCP.",
    },
    save: "Lưu kết nối",
    saved: "Đã lưu kết nối.",
    retry: "Kiểm tra lại",
    editCredentials: "Sửa thông tin",
    requiredField: (label: string) => `Vui lòng nhập ${label}.`,
  },

  detail: {
    metaTitle: "Chi tiết kết nối",
    overview: "Tổng quan",
    status: "Trạng thái",
    statusAlert: {
      // active: the last check failed for a transient reason (rate limit, 5xx, timeout) - the token is not at fault
      active: "Lần kiểm tra gần nhất chưa thành công",
      invalid: "Kết nối đang lỗi",
      expiring: "Token sắp hết hạn",
      disabled: "Kết nối đã bị tắt",
    },
    credential: "Token đang lưu",
    expires: "Hạn token",
    scopes: "Quyền (scope)",
    noScopes: "Nền tảng không trả về danh sách quyền",
    owner: "Người tạo",
    lastChecked: "Kiểm tra lần cuối",
    createdAt: "Ngày tạo",
    warnings: "Lưu ý từ lần kiểm tra gần nhất",
    recheck: "Kiểm tra lại",
    rechecked: "Đã kiểm tra lại kết nối.",
    sync: "Đồng bộ tài khoản",
    synced: (n: number) =>
      `Đã đồng bộ ${n} tài khoản quảng cáo. Tài khoản mới (nếu có) đang tắt - bật ở danh sách bên dưới.`,
    replace: "Thay token",
    rename: "Đổi tên",
    delete: "Xoá kết nối",
    accountsTitle: "Tài khoản quảng cáo",
    accountsDescription:
      "Chỉ tài khoản đang bật mới dùng được trong MCP. Tài khoản mới phát hiện sẽ ở trạng thái tắt cho tới khi bạn bật.",
    accountsTable: "Danh sách tài khoản quảng cáo",
    colAccount: "Tài khoản",
    colId: "ID",
    colCurrency: "Tiền tệ",
    colTimezone: "Múi giờ",
    colStatus: "Trạng thái",
    colEnabled: "Cho phép dùng",
    colSynced: "Đồng bộ lúc",
    managerBadge: "MCC",
    toggleAccount: (name: string) => `Cho phép dùng ${name} trong MCP`,
    accountToggled: (enabled: boolean) =>
      enabled ? "Đã bật tài khoản." : "Đã tắt tài khoản.",
    accountsBulkToggled: (n: number, enabled: boolean) =>
      enabled ? `Đã bật ${n} tài khoản.` : `Đã tắt ${n} tài khoản.`,
    bulkEnable: "Bật",
    bulkDisable: "Tắt",
    bulkNoChange: (enabled: boolean) =>
      enabled ? "Các mục đã chọn đều đang bật." : "Các mục đã chọn đều đang tắt.",
    noAccounts:
      'Chưa có tài khoản quảng cáo nào. Bấm "Đồng bộ tài khoản" để tải lại.',
    usedBy: "MCP đang dùng kết nối này",
    usedByNone: "Chưa có MCP nào dùng kết nối này.",
    usedByOther: (n: number) => `${n} MCP của người khác`,
  },

  pages: {
    title: "Trang Facebook",
    description:
      "Trang mà via của token quản lý (trực tiếp hoặc qua Business Manager). Trang đang bật mới chọn được trong MCP để đọc bài viết và chỉ số - chỉ đọc, không đăng hay sửa bài.",
    count: (enabled: number, total: number) => `${enabled}/${total} Trang đang bật`,
    table: "Danh sách Trang Facebook",
    colPage: "Trang",
    colFollowers: "Người theo dõi",
    colSource: "Nguồn",
    colAbilities: "Đọc được",
    colEnabled: "Cho phép dùng",
    sourceDirect: "Trực tiếp",
    sourceBm: (name: string) => `BM: ${name}`,
    abilityPosts: "Bài viết",
    abilityInsights: "Chỉ số",
    abilityAds: "Bài QC",
    abilityComments: "Bình luận",
    abilityMessages: "Tin nhắn",
    listOnly: "Chỉ liệt kê",
    listOnlyHelp:
      "Via không có vai trò trên Trang này nên không đọc được bài viết/chỉ số.",
    missingBadge: "Không còn thấy",
    missingHelp:
      "Lần đồng bộ gần nhất không thấy Trang này (via mất quyền hoặc Trang bị gỡ khỏi BM). MCP sẽ không dùng Trang này.",
    toggle: (name: string) => `Cho phép dùng Trang ${name} trong MCP`,
    toggled: (enabled: boolean) => (enabled ? "Đã bật Trang." : "Đã tắt Trang."),
    bulkToggled: (n: number, enabled: boolean) =>
      enabled ? `Đã bật ${n} Trang.` : `Đã tắt ${n} Trang.`,
    lastSync: "Đồng bộ Trang lúc",
    neverSynced:
      'Chưa đồng bộ Trang. Bấm "Đồng bộ tài khoản" để tải danh sách Trang (cần token có quyền pages_show_list).',
    syncFailedTitle: "Không đọc được danh sách Trang",
    syncFailedHelp:
      "Danh sách bên dưới là lần đồng bộ thành công trước đó. Tạo token mới có các quyền pages_show_list, pages_read_engagement, read_insights, business_management rồi bấm \"Thay token\".",
    syncWarnings: "Lưu ý từ lần đồng bộ Trang",
    missingScopes: (scopes: string) =>
      `Token thiếu quyền ${scopes} - tool Trang trong MCP sẽ không đọc được chỉ số/bài viết. Tạo token mới có các quyền này rồi bấm "Thay token".`,
    empty: "Token không quản lý Trang Facebook nào.",
    newDisabledNote:
      "Trang mới phát hiện sau lần đồng bộ đầu tiên sẽ ở trạng thái tắt cho tới khi bạn bật.",
  },

  rename: {
    title: "Đổi tên kết nối",
    description: "Tên chỉ dùng để hiển thị, không ảnh hưởng tới token.",
    submit: "Lưu tên",
    done: "Đã đổi tên kết nối.",
  },

  replace: {
    title: "Thay token",
    description:
      "Nhập lại toàn bộ thông tin kết nối. Token cũ không hiển thị lại - sau khi kiểm tra thành công, token mới sẽ thay thế token cũ.",
    currentHint: (hint: string) => `Token đang lưu: ${hint}`,
    passwordLabel: "Mật khẩu đăng nhập của bạn",
    passwordHelp:
      "Thay token là thao tác nhạy cảm nên cần xác nhận lại mật khẩu (và mã 2FA nếu đã bật).",
    submit: "Kiểm tra & thay token",
    done: "Đã thay token và đồng bộ lại tài khoản. Tài khoản mới phát hiện (nếu có) đang tắt - hãy bật nếu muốn dùng trong MCP.",
  },

  /** "Cần xác thực" (D6): the platform (Meta code 31) asks the account owner to verify before creating / editing ads */
  actionRequired: {
    badge: "Cần xác thực",
    tooltip:
      "Meta yêu cầu xác thực tài khoản: MCP vẫn đọc được dữ liệu nhưng không tạo/sửa được quảng cáo cho tới khi người sở hữu token xác thực trong Trình quản lý quảng cáo.",
    title: "Meta yêu cầu xác thực tài khoản",
    body: "Meta đang chặn tạo / sửa quảng cáo bằng token này cho tới khi người sở hữu token hoàn tất bước xác thực. Đọc số liệu vẫn chạy bình thường.",
    platformMessage: "Lời nhắn của Meta",
    accounts: "Tài khoản quảng cáo bị ảnh hưởng",
    since: (when: string) => `Phát hiện lần đầu: ${when}`,
    lastAt: (when: string) => `Gần nhất: ${when}`,
    howTo:
      "Cách xử lý: người sở hữu token (tài khoản Facebook đã tạo token) đăng nhập Trình quản lý quảng cáo (adsmanager.facebook.com), làm theo yêu cầu xác thực của Meta (xác minh danh tính / bảo mật). Không cần thay token. Lệnh tạo/sửa thành công tiếp theo sẽ tự gỡ cảnh báo; cảnh báo cũng tự hết sau 7 ngày không gặp lại lỗi.",
    dismiss: "Bỏ cảnh báo",
    dismissed: "Đã bỏ cảnh báo cần xác thực.",
    nothingToDismiss: "Kết nối này không còn cảnh báo cần xác thực.",
  },

  remove: {
    title: "Xoá kết nối?",
    description: (name: string) =>
      `Kết nối "${name}" và token đã lưu sẽ bị xoá. Các MCP đang dùng kết nối này vẫn tồn tại nhưng mất quyền truy cập các tài khoản của nó.`,
    affected: "MCP bị ảnh hưởng",
    loadingImpact: "Đang kiểm tra MCP đang dùng…",
    confirm: "Xoá kết nối",
    done: "Đã xoá kết nối.",
  },

  errors: {
    notFound: "Không tìm thấy kết nối hoặc bạn không có quyền xem.",
    tooManyChecks: (sec: number) => `Bạn kiểm tra kết nối quá nhanh. Vui lòng thử lại sau ${sec} giây.`,
    accountNotFound: "Không tìm thấy tài khoản quảng cáo trong kết nối này.",
    invalidInput: "Thông tin chưa hợp lệ. Vui lòng kiểm tra lại.",
    tokenInvalid:
      "Token không hợp lệ hoặc đã bị thu hồi. Hãy tạo token mới rồi dán lại.",
    tokenExpired: (date: string) =>
      `Token đã hết hạn từ ${date}. Hãy tạo token mới rồi bấm "Thay token".`,
    tokenExpiring: (days: number, date: string) =>
      `Token sẽ hết hạn sau ${days} ngày (${date}). Hãy thay token mới trước khi hết hạn.`,
    upstream:
      "Không kết nối được tới nền tảng quảng cáo. Vui lòng thử lại sau ít phút.",
    checkFailed: (msg: string) => `Không kiểm tra được: ${msg}`,
    wrongPassword: "Mật khẩu không đúng.",
    passwordRequired: "Vui lòng nhập mật khẩu để xác nhận.",
    nameRequired: "Vui lòng nhập tên kết nối.",
    nameTooLong: "Tên kết nối tối đa 100 ký tự.",
    platformRequired: "Vui lòng chọn nền tảng.",
    tiktokOnly: "Chỉ kết nối TikTok mới đổi được auth_code.",
    appIdRequired: "Vui lòng nhập App ID.",
    appIdFormat: "App ID chỉ gồm chữ số (tối đa 64 ký tự).",
    appSecretRequired: "Vui lòng nhập Secret của app.",
    authCodeRequired: "Vui lòng dán auth_code.",
    tooManyAccounts: "Quá nhiều tài khoản trong một lần cập nhật.",
    connectionDisabled: "Kết nối đã bị tắt.",
    pagesUnreadable: "Không đọc được danh sách Trang Facebook (Meta trả lỗi).",
    pageNotFound: "Không tìm thấy Trang trong kết nối này.",
    tooManyPages: "Quá nhiều Trang trong một lần cập nhật.",
    generic: "Đã có lỗi xảy ra. Vui lòng thử lại.",
  },
} as const
