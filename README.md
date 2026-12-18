# VanTanTheDEV — Commercial Software Booking & Delivery Platform

Nền tảng thương mại dịch vụ phát triển phần mềm, đặt hàng dự án theo mốc, thanh toán VietQR tự động, theo dõi tiến độ thời gian thực và hệ thống phân tích truy cập (Web Analytics) tích hợp sẵn — được xây dựng và vận hành bởi **VanTanTheDEV Software Studio** (Sáng lập & Điều hành: **Nguyễn Văn Tấn**).

![React 19](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript&logoColor=white)
![Express 5](https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white)
![Node.js 24](https://img.shields.io/badge/Node.js-24.x-339933?logo=nodedotjs&logoColor=white)
![SQLite WAL](https://img.shields.io/badge/SQLite-WAL%20Mode-003B57?logo=sqlite&logoColor=white)
![Vite 7](https://img.shields.io/badge/Vite-7-646CFF?logo=vite&logoColor=white)

---

## Mục lục

- [Tổng quan & Điểm nổi bật](#-tổng-quan--điểm-nổi-bật)
- [Hệ thống Web Analytics tích hợp](#-hệ-thống-web-analytics-tích-hợp)
- [Kiến trúc & Cấu trúc thư mục](#-kiến-trúc--cấu-trúc-thư-mục)
- [Công nghệ sử dụng](#-công-nghệ-sử-dụng)
- [Cài đặt & Chạy Local](#-cài-đặt--chạy-local)
- [Hướng dẫn Triển khai (Production Deployment)](#-hướng-dẫn-triển-khai-production-deployment)
- [Biến môi trường (.env)](#-biến-môi-trường-env)
- [Danh mục API chính](#-danh-mục-api-chính)
- [Bảo mật & Quyền riêng tư](#-bảo-mật--quyền-riêng-tư)
- [Liên hệ & Bản quyền](#-liên-hệ--bản-quyền)

---

## Tổng quan & Điểm nổi bật

VanTanTheDEV Platform là hệ thống **Commercial Service Marketplace & Client Delivery Portal** hoàn chỉnh, phục vụ toàn bộ vòng đời dự án phần mềm: từ khám phá dịch vụ, ước tính chi phí, đặt hàng, thanh toán, cộng tác triển khai đến phân tích lưu lượng và vận hành quản trị.

### Tính năng chính

- **Danh mục 08 Dịch vụ Thương mại & Ma trận Gói giải pháp:**
  - Bao phủ 5 nhóm chuyên môn (`Web Development`, `Mobile Development`, `Software Development`, `UI/UX`, `Maintenance`).
  - So sánh trực quan 3 cấp gói (**Basic**, **Standard**, **Premium**) cho từng dịch vụ, phân tách minh bạch **Đã bao gồm** vs **Không bao gồm**, cùng 07 **Tiện ích mở rộng (Add-ons)**.
  - Tìm kiếm nhanh toàn trang với **Command Palette** (`Ctrl + K` / `Cmd + K`).
- **Kiến trúc Resilient Catalog (`shared/catalog.ts`):**
  - Đồng bộ một nguồn dữ liệu chuẩn duy nhất giữa Backend SQLite Seeder và Frontend Initial/Fallback State.
  - Đảm bảo **100% thẻ dịch vụ, bảng gói giải pháp và thanh thông báo hiển thị đầy đủ ngay lập tức** ở mọi môi trường triển khai (Full-stack Node, Vercel, Split Frontend/Backend, hoặc Static Hosting), sau đó tự động cập nhật dữ liệu mới nhất từ CMS/API khi backend sẵn sàng.
- **Công cụ Ước tính Dự án & Quy trình Đặt hàng 5 bước:**
  - Công cụ **Project Estimator** (`/custom-project`) tính toán chi phí tham khảo theo loại sản phẩm, module nâng cao, số màn hình và bảo hành mở rộng, liên kết trực tiếp tới đúng gói dịch vụ (`/book/:slug`).
  - Quy trình đặt dịch vụ 5 bước (`/book/:slug`): Chọn gói -> Mô tả yêu cầu -> Chọn Add-ons -> Áp mã giảm giá (Coupon) & Phương thức thanh toán -> Xác nhận tạo đơn (`VT-YYYY-XXXXX`).
- **Thanh toán VietQR & Hóa đơn điện tử:**
  - Sinh mã QR chuyển khoản liên ngân hàng tự động qua chuẩn `img.vietqr.io` kèm số tiền và mã đơn hàng.
  - Hỗ trợ gửi mã đối soát giao dịch (`payment-proof`), webhook thanh toán (`/api/payments/vietqr/webhook`) và xuất/in hóa đơn thương mại.
- **Client Workspace (`/dashboard`):**
  - Theo dõi lộ trình 06 mốc tiến độ (`pending` -> `confirmed` -> `in_progress` -> `waiting_customer` -> `revision` -> `completed`).
  - Trao đổi trực tiếp với đội ngũ kỹ sư, quản lý tài liệu/sản phẩm bàn giao (`Deliverables`), danh sách yêu thích, thông báo và đánh giá sau nghiệm thu.
- **Admin Control Center (`/admin`):**
  - Tổng quan KPI doanh thu, đơn hàng, khách hàng và lưu lượng truy cập 7 ngày.
  - Quản trị đơn hàng & duyệt thanh toán 1-chạm, bật/tắt/chỉnh giá dịch vụ, quản lý khách hàng, mã giảm giá, kiểm duyệt đánh giá, xử lý lead liên hệ, cấu hình CMS Settings và Nhật ký kiểm toán (**Audit Logs**).

---

## Hệ thống Web Analytics tích hợp

Nền tảng đi kèm công cụ **First-Party Web Analytics** lưu trữ trực tiếp trên SQLite và hiển thị tại **`/admin/analytics`**, đồng thời hỗ trợ kết nối song song với các nền tảng bên thứ ba qua biến môi trường.

### Chỉ số & Thông tin phân tích thu thập

| Nhóm chỉ số | Chi tiết theo dõi |
|---|---|
| **Lưu lượng & Phiên** | Lượt xem trang (`page_view`), Khách truy cập duy nhất (ẩn danh hóa bằng `SHA-256`), Tổng số phiên (`session_id`), Số trang/phiên, Tỷ lệ thoát (`Bounce Rate`), Khách đang truy cập trong 5 phút gần nhất (`Active Now`). |
| **Nguồn truy cập & Chiến dịch** | Phân tích Referrer domain (`Direct`, `google.com`, `github.com`, v.v.) và tự động lưu thuộc tính chiến dịch UTM (`utm_source`, `utm_medium`, `utm_campaign`) xuyên suốt phiên. |
| **Thiết bị & Môi trường** | Phân loại thiết bị (`desktop`, `mobile`, `tablet`), Trình duyệt (`Chrome`, `Edge`, `Safari`, `Firefox`, `Opera`), Hệ điều hành (`Windows`, `macOS`, `iOS`, `Android`, `Linux`), độ phân giải màn hình, ngôn ngữ trình duyệt và mã quốc gia từ CDN header (`CF-IPCountry` / `x-vercel-ip-country`). |
| **Hiệu năng tải trang** | Đo lường thực tế qua `PerformanceNavigationTiming` (`TTFB`, `DOM Ready`, `Page Load ms`). |
| **Phễu chuyển đổi & Sự kiện** | Theo dõi hành trình từ xem trang -> xem chi tiết dịch vụ (`view_service`) -> ước tính dự án (`estimator_cta`) -> đặt dịch vụ (`booking_step`) -> tạo đơn (`order_created`) / gửi liên hệ (`contact_submit`) / mở VietQR (`vietqr_open`). |
| **Xuất báo cáo & Lọc Bot** | Tự động lọc bot/crawler phổ biến và hỗ trợ xuất dữ liệu ra file **CSV chuẩn UTF-8 BOM** ngay trong trang Admin Analytics. |

### Tích hợp bên thứ ba (Tùy chọn)

Ngoài hệ thống phân tích tích hợp sẵn, chỉ cần khai báo biến môi trường khi build frontend để tự động kích hoạt thêm:
- **Google Analytics 4 (GA4):** đặt `VITE_GA_MEASUREMENT_ID=G-XXXXXXXXXX`
- **Vercel Web Analytics:** đặt `VITE_ENABLE_VERCEL_ANALYTICS=true`
- **Umami Analytics:** đặt `VITE_UMAMI_WEBSITE_ID` (và `VITE_UMAMI_SRC` nếu self-host)

---

## Kiến trúc & Cấu trúc thư mục

```text
.
├── api/
│   └── index.ts                 # Entrypoint Vercel Serverless cho Express API (/api/*)
├── public/
│   └── _redirects               # Quy tắc SPA fallback cho Netlify / Cloudflare Pages
├── server/
│   ├── create-admin.ts          # CLI tạo/cập nhật tài khoản Admin bảo mật
│   ├── db.ts                    # Kết nối SQLite (node:sqlite WAL), auto-migration & seeder
│   ├── index.ts                 # Express 5 API server, Helmet CSP, Auth, Analytics & Static SPA
│   ├── schema.sql               # Lược đồ bảng dữ liệu SQLite (users, orders, analytics_events...)
│   └── seed.ts                  # Script kiểm tra seed catalog
├── shared/
│   └── catalog.ts               # Single Source of Truth cho 8 dịch vụ, 24 gói, addons & settings
├── src/
│   ├── components/
│   │   └── AdminAnalytics.tsx   # Giao diện bảng điều khiển Analytics trong Admin Portal
│   ├── analytics.ts             # Client Telemetry, Web Vitals, UTM & GA4/Vercel/Umami hooks
│   ├── api.ts                   # Fetch wrapper hỗ trợ Dual Auth + VITE_API_BASE_URL
│   ├── App.tsx                  # Toàn bộ routing, public pages, booking, client & admin workspace
│   ├── main.tsx                 # React 19 entry point
│   ├── pages.css                # Stylesheet cho public pages, booking, modals
│   ├── styles.css               # Design tokens, header, hero, footer, base system
│   └── workspace.css            # Stylesheet cho Client Dashboard, Admin & Analytics
├── .env.example                 # Mẫu cấu hình biến môi trường
├── index.html                   # HTML shell, Google Fonts & Google Identity SDK
├── package.json                 # Scripts, dependencies & Node 24.x engine constraint
├── tsconfig.json                # TypeScript config cho Frontend + Shared
├── tsconfig.server.json         # TypeScript config cho Backend + Shared
├── vercel.json                  # Cấu hình build, API rewrite & SPA rewrite trên Vercel
└── vite.config.ts               # Vite 7 config & dev proxy /api -> localhost:3001
```

---

## Công nghệ sử dụng

- **Frontend:** React 19, TypeScript, React Router 7, Vite 7, Lucide Icons, Pure CSS Design System.
- **Backend:** Node.js `24.x` (`node:sqlite`, `node:crypto`), Express 5, Helmet 8, Zod 4.
- **Database:** SQLite native (`DatabaseSync`) bật `WAL` mode, `foreign_keys = ON`, transaction-safe.
- **Auth & Payments:** `scrypt` password hashing, HttpOnly Cookie + Bearer Token dual session, Google Identity Services (OAuth), VietQR standard API.

---

## Cài đặt & Chạy Local

### Yêu cầu hệ thống
- **Node.js `>= 22.14.0` hoặc `24.x`** (khuyến nghị `24.x` để sử dụng `node:sqlite` ổn định không cần cờ experimental).
- **npm** đi kèm Node.js.

### Các bước khởi chạy

1. **Cài đặt dependencies:**
   ```bash
   npm install
   ```

2. **Tạo file môi trường (tùy chọn):**
   ```bash
   cp .env.example .env
   ```

3. **Chạy môi trường phát triển (Frontend Vite + Backend Express hot-reload):**
   ```bash
   npm run dev
   ```
   - Frontend dev server: `http://localhost:5173` (proxy `/api` sang `3001`)
   - Backend API server: `http://localhost:3001`

4. **Kiểm tra kiểu dữ liệu & Build Production:**
   ```bash
   npm run typecheck
   npm run build
   npm start
   ```
   Hệ thống production lắng nghe tại `http://0.0.0.0:3001` (hoặc theo biến `PORT`).

### Tài khoản quản trị mặc định (Seed lần đầu)

- **Email:** `admin@vantanthedev.com`
- **Mật khẩu:** `Admin@2026!`

> **Khuyến nghị bảo mật:** Khi triển khai thực tế, hãy đổi mật khẩu admin ngay sau lần đăng nhập đầu tiên hoặc chạy `npm run admin:create` để thiết lập tài khoản quản trị riêng với mật khẩu tối thiểu 12 ký tự.

---

## Hướng dẫn Triển khai (Production Deployment)

### Phương án 1: Full-stack Node Server (Khuyên dùng — Render, Railway, Fly.io, VPS, Docker)

Phù hợp nhất để lưu trữ dữ liệu SQLite bền vững lâu dài (đơn hàng, tài khoản, analytics, CMS settings):

- **Runtime:** Node `24.x` (đã khai báo trong `package.json` `engines`)
- **Build Command:** `npm run build`
- **Start Command:** `npm start`
- **Lưu trữ bền vững:** Gắn Persistent Disk / Volume và trỏ `DATA_DIR=/var/data` (hoặc thư mục mount bền vững) để giữ nguyên cơ sở dữ liệu SQLite sau mỗi lần redeploy.
- **Biến môi trường:**
  ```env
  NODE_ENV=production
  PORT=3001
  DATA_DIR=/var/data
  PUBLIC_BASE_URL=https://yourdomain.com
  ANALYTICS_SALT=your-random-32-char-secret
  ```

### Phương án 2: Tách Frontend (Vercel / Netlify) + Backend (Render / Railway / VPS)

Nếu bạn host giao diện tĩnh trên CDN và chạy API Node riêng:
1. Deploy Backend theo **Phương án 1**, thêm domain frontend vào `ALLOWED_ORIGINS`:
   ```env
   ALLOWED_ORIGINS=https://your-frontend.vercel.app,https://yourdomain.com
   ```
2. Deploy Frontend (`npm run build`, thư mục `dist/`), cấu hình biến build-time:
   ```env
   VITE_API_BASE_URL=https://your-backend.onrender.com
   VITE_GA_MEASUREMENT_ID=G-XXXXXXXXXX
   ```

### Phương án 3: Deploy trọn gói lên Vercel

Repo đã được cấu hình sẵn `vercel.json` và `api/index.ts`:
- Toàn bộ route giao diện SPA được rewrite về `/index.html` (không bị 404 khi tải lại trang con).
- Mọi request `/api/*` được chuyển vào Serverless Function `api/index.ts`.
- Catalog dịch vụ fallback (`shared/catalog.ts`) đảm bảo giao diện luôn hiển thị đầy đủ không thiếu card.

> **Lưu ý về Vercel Serverless:** Trên môi trường serverless không có ổ đĩa bền vững, `server/db.ts` tự động dùng thư mục tạm `/tmp/vantanthedev-data` nên dữ liệu đơn hàng/analytics mới phát sinh có thể bị reset khi container serverless khởi động lại. Với dữ liệu giao dịch cần lưu trữ lâu dài, hãy dùng **Phương án 1** hoặc **Phương án 2**.

---

## Biến môi trường (.env)

| Biến | Phạm vi | Mặc định | Mô tả |
|---|---|---|---|
| `NODE_ENV` | Backend | `development` | Đặt `production` khi chạy thật để bật Helmet CSP và tối ưu cookie. |
| `PORT` | Backend | `3001` | Cổng lắng nghe HTTP server (`0.0.0.0`). |
| `DATA_DIR` | Backend | `./data` | Thư mục lưu tệp `vantanthedev.sqlite` (tự fallback `/tmp` nếu read-only). |
| `PUBLIC_BASE_URL` | Backend | — | URL HTTPS chính thức của hệ thống; tự bật `upgrade-insecure-requests` trong CSP khi bắt đầu bằng `https://`. |
| `FORCE_HTTPS` | Backend | — | Đặt `true` nếu muốn ép `upgrade-insecure-requests` trong CSP. |
| `ALLOWED_ORIGINS` | Backend | — | Danh sách domain frontend được phép gọi API mutating, phân tách bởi dấu phẩy. |
| `ANALYTICS_SALT` | Backend | *(fallback built-in)* | Chuỗi salt bí mật dùng băm SHA-256 ẩn danh IP người truy cập. |
| `VITE_API_BASE_URL` | Frontend | *(same-origin)* | Base URL backend khi deploy tách frontend/backend (ví dụ `https://api.yourdomain.com`). |
| `VITE_GOOGLE_CLIENT_ID` | Frontend | — | Google OAuth Client ID cho Google Sign-In. |
| `VITE_GA_MEASUREMENT_ID` | Frontend | — | Mã đo lường Google Analytics 4 (`G-XXXXXXXXXX`). |
| `VITE_ENABLE_VERCEL_ANALYTICS` | Frontend | `false` | Đặt `true` để nạp Vercel Web Analytics trên Vercel. |
| `VITE_UMAMI_WEBSITE_ID` | Frontend | — | Website ID nếu tích hợp Umami Analytics. |
| `VITE_UMAMI_SRC` | Frontend | `https://cloud.umami.is/script.js` | Đường dẫn script Umami tùy chỉnh. |

---

## Danh mục API chính

- **Public:**
  - `GET /api/health` — Kiểm tra trạng thái máy chủ
  - `GET /api/settings` — Lấy cấu hình hiển thị công khai & VietQR
  - `GET /api/services` & `GET /api/services/:slug` — Danh sách và chi tiết dịch vụ kèm gói & add-ons
  - `GET /api/reviews` — Danh sách đánh giá đã kiểm duyệt
  - `POST /api/contact` — Tiếp nhận yêu cầu tư vấn từ trang Liên hệ
  - `POST /api/coupons/verify` — Kiểm tra và tính chiết khấu mã giảm giá
- **Analytics:**
  - `POST /api/analytics/collect` — Ghi nhận `page_view`, `event`, và `web_vitals`
  - `GET /api/admin/analytics?range=24h|7d|30d|all` — Thống kê tổng hợp cho Admin Dashboard
  - `GET /api/admin/analytics/export?range=...` — Xuất báo cáo CSV
- **Authentication:**
  - `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/google`, `POST /api/auth/logout`, `GET /api/auth/me`
  - `POST /api/auth/forgot-password`, `POST /api/auth/reset-password`
- **Customer Workspace (Authenticated):**
  - `GET /api/me/orders`, `POST /api/orders`, `GET /api/me/orders/:id`
  - `POST /api/me/orders/:id/payment-proof`
  - `GET/POST /api/me/orders/:id/messages`, `GET/POST /api/me/orders/:id/files`
  - `POST /api/me/orders/:id/reviews`, `GET/POST/DELETE /api/me/favorites`, `GET /api/me/invoices`, `GET/PATCH/POST /api/me/notifications`
- **Admin Operations (Admin Role):**
  - `GET /api/admin/summary`, `GET/PATCH /api/admin/orders`, `POST /api/admin/orders/:id/confirm-payment`
  - `GET/PATCH /api/admin/services`, `GET/PATCH /api/admin/customers/:id/suspend`
  - `GET/POST/PATCH/DELETE /api/admin/coupons`, `GET/PATCH /api/admin/reviews`, `GET/PATCH /api/admin/inquiries`
  - `GET/PATCH /api/admin/settings`, `GET /api/admin/audit`
- **Webhook:**
  - `POST /api/payments/vietqr/webhook` — Đối soát thanh toán tự động qua VietQR

---

## Bảo mật & Quyền riêng tư

- Mật khẩu băm bằng thuật toán **`scrypt`** kèm salt ngẫu nhiên 16-byte cho từng người dùng và so sánh bằng `timingSafeEqual`.
- Xác thực kép hỗ trợ song song cookie **`HttpOnly; SameSite=Lax`** và **`Authorization: Bearer <token>`**.
- Bảo vệ endpoint thay đổi dữ liệu bằng kiểm tra `Content-Type: application/json`, đối chiếu `Origin` / `ALLOWED_ORIGINS` và rate limiting theo IP + route.
- Hệ thống Analytics không lưu địa chỉ IP thô hay thông tin nhận dạng cá nhân; `visitor_hash` được sinh từ `SHA-256(salt + ngày + IP + User-Agent)` và tự động loại bỏ các tham số nhạy cảm (`token`, `password`, `code`) khỏi URL trước khi ghi nhận.
- Xuất CSV đã xử lý chống lỗi CSV Formula Injection.

---

## Liên hệ & Bản quyền

- **Đơn vị phát triển:** VanTanTheDEV Software Studio
- **Sáng lập, CEO & Giám đốc Vận hành (COO):** Nguyễn Văn Tấn
- **Email:** `contact@vantanthedev.com` · **Hỗ trợ:** `support@vantanthedev.com`
