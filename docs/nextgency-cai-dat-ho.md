# Nextgency cài đặt hộ khách hàng (dùng GitHub của Nextgency)

> Dành cho **nhân sự kỹ thuật Nextgency** cài Ads MCP lên VPS của khách hàng không tự cài được. Khách **không cần** tài khoản GitHub hay token.
>
> Khác với quy trình khách tự cài ([deploy-vps.md mục 0](deploy-vps.md#0-cài-nhanh-bằng-script-khuyến-nghị)) ở **một điểm**: token GitHub đặt trên VPS của khách là token của **tài khoản máy của Nextgency** (mỗi khách một token riêng). Script, lệnh `ads-mcp`, cấu hình và cập nhật giống hệt quy trình khách tự cài.
>
> Tài liệu này nằm trong repo, mà repo được tải về VPS của mọi khách: **không ghi thông tin khách hàng, IP, token vào đây**. Thông tin từng khách ghi ở sổ theo dõi nội bộ (mục 5).

## 1. Nguyên tắc (đọc trước khi làm)

| Nguyên tắc                                                                                              | Lý do                                                                                                                                                                                                                                                                                                                                                                  |
| ------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Không bao giờ** dùng token của tài khoản có quyền ghi vào repo phát hành `nextgency-vn/ads-mcp` (Owner / thành viên tổ chức `nextgency-vn`, người duy trì) hay tài khoản cá nhân của nhân viên | Token nằm dạng chữ thường trong `/opt/ads-mcp/.env` và `/root/.docker/config.json` trên VPS của khách. Ai có quyền root VPS (khách, nhà cung cấp VPS, kẻ chiếm được VPS) đều đọc được. Token `repo` của tài khoản có quyền ghi: đẩy được tag mới → workflow build và **ký** image → updater của **mọi khách** tự cài bản đó. Một VPS bị lộ = toàn bộ khách bị chiếm |
| Dùng **một tài khoản máy chỉ có quyền Read** (vd `nextgency-deploy`)                                    | Token bị lộ chỉ đọc được mã nguồn và kéo image, giống token của khách tự cài                                                                                                                                                                                                                                                                                           |
| **Mỗi khách một token**, đặt tên theo tên miền của khách                                                | Thu hồi riêng từng khách mà không ảnh hưởng khách khác                                                                                                                                                                                                                                                                                                                 |
| **Khách tự đặt mật khẩu admin và 2FA**                                                                  | Nextgency không giữ mật khẩu đăng nhập của khách (web giữ token quảng cáo có quyền chi tiền)                                                                                                                                                                                                                                                                           |
| File `.env` (khoá bí mật) **thuộc về khách**                                                            | Mất `.env` = mất toàn bộ token quảng cáo đã lưu và mọi link MCP. Mặc định giao cho khách giữ (mục 3.6)                                                                                                                                                                                                                                                                 |

## 2. Chuẩn bị một lần: tài khoản máy

1. Tạo tài khoản GitHub mới, vd `nextgency-deploy`, đăng ký bằng email nhóm kỹ thuật của công ty (không dùng email cá nhân). GitHub cho phép tài khoản máy (machine account) dùng cho tự động hoá; người tạo chịu trách nhiệm về tài khoản.
2. Bật **2FA**, cất mã khôi phục vào két mật khẩu của công ty.
3. **Owner của tổ chức `nextgency-vn`** (hoặc người có quyền Admin trên repo):
   - Tổ chức → **Settings → Personal access tokens**: phần **Tokens (classic)** phải để chế độ **cho phép** (GHCR chỉ nhận token classic).
   - Repo `nextgency-vn/ads-mcp` → **Settings → Collaborators and teams → Add people** → `nextgency-deploy`, vai trò **Read**. Chỉ thêm vào **repo** (outside collaborator), **không** mời làm thành viên tổ chức: thành viên có thể nhận quyền mặc định trên các repo khác của tổ chức.

   Đăng nhập `nextgency-deploy` và chấp nhận lời mời (<https://github.com/nextgency-vn/ads-mcp/invitations>; script cài cũng tự chấp nhận giúp được).
4. **Không** cho tài khoản này tạo repo, tham gia tổ chức hay được thêm vào repo nào khác. Token `repo` với tới mọi repo mà tài khoản có quyền, nên tài khoản phải "trống" thì token mới chỉ đọc được đúng repo phần mềm.
5. Kiểm tra quyền kéo image: <https://github.com/orgs/nextgency-vn/packages> → từng package (`ads-mcp`, `ads-mcp-updater`, có sau lần phát hành đầu tiên) → **Package settings**: phải bật _Inherit access from source repository_, hoặc thêm `nextgency-deploy` với quyền **Read**.

## 3. Mỗi khách hàng

### 3.1 Thông tin cần lấy từ khách

| Thông tin                          | Ghi chú                                                                                                                        |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| VPS                                | Ubuntu 22.04/24.04 hoặc Debian 12/13, ≥ 2 GB RAM, ≥ 20 GB ổ đĩa, IPv4 công khai                                                |
| Quyền vào VPS                      | Nên nhờ khách **thêm SSH public key của Nextgency** vào `root` (hoặc user có `sudo`), thay vì gửi mật khẩu root qua chat/email |
| Tên miền con                       | vd `mcp.tenkhach.vn` + quyền sửa DNS, hoặc khách tự tạo bản ghi theo hướng dẫn ở 3.3                                           |
| Tường lửa của nhà cung cấp VPS     | Mở cổng 22, 80, 443 (Security Group / Cloud Firewall)                                                                          |
| Email người nhận quyền quản trị    | Người sẽ là admin của hệ thống                                                                                                 |
| Email nhận thông báo Let's Encrypt | Email kỹ thuật của Nextgency hoặc của khách                                                                                    |

### 3.2 Tạo token riêng cho khách

1. Đăng nhập `nextgency-deploy`, mở <https://github.com/settings/tokens/new?scopes=repo,read:packages&description=ads-mcp> (đã tích sẵn `repo` + `read:packages`).
2. **Note**: `ads-mcp mcp.tenkhach.vn` (đúng tên miền của khách để nhận ra token khi cần thu hồi).
3. **Expiration**: 1 năm (chọn ngày cụ thể). Ghi ngày hết hạn vào sổ theo dõi (mục 5).
4. Generate, sao chép token và **dán thẳng vào script ở bước 3.4**. Không lưu token vào chat, email hay file trên máy tính. Cần lại thì tạo token mới.

### 3.3 Trỏ DNS

- Bản ghi **A**: `mcp.tenkhach.vn` → IPv4 của VPS. DNS ở Cloudflare thì để **DNS only** (mây xám). **Không** tạo bản ghi AAAA.
- Kiểm tra: `nslookup mcp.tenkhach.vn` ra đúng IP VPS.
- VPS không mở được cổng 80/443 (sau NAT, máy trong văn phòng): dùng Cloudflare Tunnel, chọn cách `2` ở bước 3.4 (xem [deploy-vps.md mục 10b.3](deploy-vps.md#10b3-tạo-tunnel-trong-dashboard-cloudflare)).

### 3.4 Chạy script cài

Trên máy Nextgency, chép script lên VPS rồi SSH vào:

```bash
scp scripts/install-ads-mcp.sh root@IP_VPS:/root/
ssh root@IP_VPS
sudo bash install-ads-mcp.sh
```

| Câu hỏi                                     | Trả lời                                            |
| ------------------------------------------- | -------------------------------------------------- |
| Tên miền                                    | `mcp.tenkhach.vn`                                  |
| Cách đưa web ra Internet                    | `1` (tự động), hoặc `2` nếu dùng Cloudflare Tunnel |
| Email                                       | Email nhận thông báo Let's Encrypt (3.1)           |
| Tên tài khoản GitHub                        | `nextgency-deploy`                                 |
| Token GitHub                                | Token vừa tạo cho khách này ở 3.2 (nhập ẩn)        |
| Tường lửa UFW / cập nhật tự động / xác nhận | Enter (Y)                                          |

Kết thúc, script in **MÃ CÀI ĐẶT**. Mã này chỉ dùng để tạo tài khoản admin đầu tiên. Bỏ qua dòng "sao lưu `.env`" trên màn hình lúc này: làm ở 3.6.

Kiểm tra trước khi bàn giao: `sudo ads-mcp doctor` không còn lỗi đỏ.

### 3.5 Tạo tài khoản admin cho khách

**Cách A (khuyến nghị): khách tự tạo, Nextgency hướng dẫn qua gọi video / chia sẻ màn hình.**

1. Khách mở `https://mcp.tenkhach.vn/setup`.
2. Nextgency đọc mã cài đặt (`sudo ads-mcp setup-key`) cho khách nhập (đọc qua cuộc gọi, không gửi bằng tin nhắn).
3. Khách tự nhập tên, email, mật khẩu, rồi bật **2FA** ngay (Tài khoản → Xác thực 2 lớp, quét QR bằng ứng dụng TOTP trên điện thoại khách, cất 10 mã dự phòng).

**Cách B: khách không tự làm được.** Nextgency tạo admin bằng lệnh, máy sinh mật khẩu tạm:

```bash
cd /opt/ads-mcp
sudo docker compose run --rm web node dist/cli.mjs create-admin --email admin@tenkhach.vn --name "Tên người quản trị"
```

Mật khẩu tạm chỉ in ra một lần. Báo cho khách **qua kênh khác** với email đăng nhập (vd gọi điện). Lần đăng nhập đầu, hệ thống bắt khách đổi mật khẩu; sau đó hướng dẫn khách bật 2FA.

Sau khi có admin (khách đăng nhập, hoặc Nextgency làm cùng khách):

- **Cài đặt → Bảo mật** → bật "Bắt buộc 2FA cho quản trị viên".
- **Cài đặt → Cập nhật** → **Kiểm tra ngay**: phải thấy bản mới nhất, không báo lỗi token.

### 3.6 Bàn giao file `.env` (khoá bí mật)

Từ máy Nextgency:

```bash
scp root@IP_VPS:/opt/ads-mcp/.env ./mcp.tenkhach.vn.env
```

- **Mặc định**: gửi file cho khách qua kênh an toàn (file nén có mật khẩu, mật khẩu báo qua cuộc gọi), dặn khách cất ở két mật khẩu hoặc USB riêng, **khác nơi** với VPS. Sau đó **xoá bản trên máy Nextgency**.
- **Khách không tự giữ được và đồng ý cho Nextgency giữ hộ** (ghi rõ trong biên bản bàn giao): lưu trong két mật khẩu của công ty, mỗi khách một mục, chỉ nhóm kỹ thuật được xem. Không lưu trong Google Drive, chat hay repo.

> [!WARNING]
> `.env` chứa token GitHub của Nextgency (`UPDATE_GITHUB_TOKEN`) và khoá giải mã toàn bộ token quảng cáo của khách. Ai có file này + bản sao lưu database thì đọc được hết.

### 3.7 Sao lưu ra ngoài VPS

Bản sao lưu tự động nằm ở `/opt/ads-mcp/backups` (trên cùng VPS). Thoả thuận với khách nơi đẩy bản sao ra ngoài VPS ([deploy-vps.md mục 12.2](deploy-vps.md#122-đẩy-bản-sao-lưu-ra-ngoài-vps-bắt-buộc)). Không có bước này thì hỏng VPS = mất dữ liệu.

### 3.8 Kết thúc phiên cài

- Khách muốn tự quản lý VPS: xoá SSH key của Nextgency khỏi `~/.ssh/authorized_keys`, nhắc khách đổi mật khẩu root nếu đã gửi qua chat. Token GitHub **vẫn giữ** (cần để cập nhật phần mềm).
- Nextgency tiếp tục hỗ trợ vận hành: giữ SSH key, ghi vào sổ theo dõi.
- Gửi khách **biên bản bàn giao** (không chứa bí mật): link web, email admin, phiên bản đã cài, nơi giữ `.env`, nơi lưu bản sao lưu, ngày token GitHub hết hạn, đầu mối hỗ trợ. Kèm hướng dẫn sử dụng trong `docs/` (kết nối AI: [ket-noi-ai.md](ket-noi-ai.md); lấy token từng nền tảng: `huong-dan-lay-token-*.md`).
- Ghi một dòng vào sổ theo dõi (mục 5).

## 4. Sau bàn giao

| Việc                                                                       | Cách làm                                                                                                                                                                                                                                                                                 |
| -------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Gia hạn token** (trước ngày hết hạn 2 tuần)                              | Tạo token mới cho khách (3.2), SSH vào VPS chạy `sudo ads-mcp token`, dán token mới (lệnh tự kiểm tra, đăng nhập lại GHCR, ghi `.env`, khởi động lại web/worker), rồi xoá token cũ ở <https://github.com/settings/tokens>. Không SSH được: gọi khách chạy lệnh và đọc token qua cuộc gọi |
| Token đã hết hạn                                                           | Bản đang chạy **vẫn chạy bình thường**; chỉ không kiểm tra được và không cài được bản mới. Làm như gia hạn                                                                                                                                                                               |
| **Nghi lộ token** (VPS bị chiếm, nhân sự khách nghỉ việc mang theo `.env`) | Xoá token ngay ở <https://github.com/settings/tokens>, tạo token mới, `sudo ads-mcp token`                                                                                                                                                                                               |
| **Ngừng hợp đồng / hết giấy phép**                                         | Xoá token của khách: VPS không tải được bản mới nữa. Lưu ý: bản **đang chạy vẫn tiếp tục chạy**. Xoá token không phải cơ chế khoá phần mềm                                                                                                                                               |
| **Khách muốn tự quản lý** bằng GitHub riêng                                | Khách tạo tài khoản GitHub; Nextgency thêm vào repo với quyền Read; khách tạo token (deploy-vps.md mục 5.1) rồi chạy `sudo ads-mcp token`; Nextgency xoá token cũ. Từ đó khách theo quy trình khách tự cài                                                                               |
| Cập nhật phiên bản                                                         | Như khách tự cài: admin bấm cập nhật trong web (**Cài đặt → Cập nhật**). Bản phát hành yêu cầu lấy cấu hình mới: `sudo ads-mcp update-config`                                                                                                                                            |

Nhiều khách dùng chung một tài khoản máy: mỗi web tự kiểm tra bản mới 6 giờ một lần (cộng các lần admin bấm "Kiểm tra ngay"), nằm xa dưới giới hạn 5.000 request/giờ của GitHub cho một tài khoản. Tải image từ GHCR hiện không giới hạn băng thông (deploy-vps.md mục 14).

## 5. Sổ theo dõi khách hàng (nội bộ, ngoài repo)

Lưu ở bảng tính nội bộ của Nextgency (quyền xem hạn chế), **không** lưu trong repo. Mỗi khách một dòng:

| Khách | Tên miền | IP VPS | Note token (GitHub) | Ngày tạo token | Ngày hết hạn | Người cài | Phiên bản | Nơi giữ `.env` | Nơi lưu bản sao lưu | Nextgency còn SSH? | Ghi chú |
| ----- | -------- | ------ | ------------------- | -------------- | ------------ | --------- | --------- | -------------- | ------------------- | ------------------ | ------- |

Đặt nhắc lịch gia hạn token theo cột "Ngày hết hạn".
