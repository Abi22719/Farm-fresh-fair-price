# Farm Fresh Fair Price

Direct farmer-to-customer agricultural e-commerce platform built with **React 19 + Vite 6 + Tailwind CSS v4**, **Node.js + Express 5**, **MongoDB (Mongoose)**, and a **Python FastAPI** AI service (`scikit-learn` Fair Price estimation + `OpenCV` / `Pillow` leaf health screening).

---

## Key Features

- **Public Storefront & Customer Marketplace (`/`, `/marketplace`, `/products/:id`)**
  - Search, category filtering (Vegetables, Fruits, Grains, Pulses, Dairy, **Rescue Fresh Food**), farmer location & price range filters, sorting, pagination, wishlist, and farmer price comparison.
  - **Voice-Based Product Search**: Microphone-activated English (`en-IN`) & Tamil (`ta-IN`) Web Speech API parser alongside manual search.
- **Direct Checkout, Payments & Order Tracking (`/cart`, `/checkout`, `/track-order/:orderCode`)**
  - Stock-verified cart, coupons (`FAIR10`, `HARVEST5`), idempotent order creation (`idempotencyKey`), UPI / Card / Net Banking / COD options with HMAC-verified **Test Payment Mode** (card numbers & CVV are never stored in MongoDB).
  - 6-stage tracking (`pending` → `accepted` → `preparing` → `ready_for_pickup` → `out_for_delivery` → `completed`) with **Leaflet.js** map markers and authorized delivery partner dispatch updates.
- **Smart Food Rescue & Group Buying**
  - Expiring surplus discount deals and multi-buyer pooled orders with atomic stock reservation (`runWithOptionalTransaction`), expiry handling, and auto-order generation upon target achievement.
- **Farmer Seller Suite (`/dashboard/farmer`)**
  - Overview KPIs & sales line chart, multi-image product CRUD (Cloudinary + fallback presets), stock & low-stock alerts, visual harvest calendar & pre-booking, order acceptance/preparation workflows, **Group Buying** launcher, **Fair Price Analytics**, and **Plant Disease AI Screening**.
- **Admin Control Panel (`/dashboard/admin`)**
  - 12-section dashboard: Overview, Farmers (verification), Customers (active/suspend), Products, Product Approvals, Orders, Payments, Price Monitoring alerts, Complaints resolution, Sales Reports (with CSV export), Broadcast Notifications, and Platform Settings.
- **Role-Protected Auth, Notifications & Complaints (`/login`, `/register`, `/notifications`, `/complaints`)**
  - Separate Farmer/Customer/Admin portals, `bcrypt` password hashing, JWT authentication, optional OTP, forgot/reset password, role-scoped notifications, and complaint tracking (`CMP-...`).

---

## Project Folder Structure

```text
farm fresh fair price/
├── ai-service/
│   ├── main.py                      # FastAPI (/health, /predict-price, /analyze-leaf)
│   └── requirements.txt             # Python AI service dependencies
├── public/
│   └── images/                      # Farm photography & produce assets
├── server/
│   ├── data/                        # Seed reference & helper data
│   ├── middleware/
│   │   └── auth.js                  # requireAuth, requireRole, authenticateOptional
│   ├── routes/
│   │   ├── auth.js                  # Registration, Login, OTP, Forgot/Reset Password
│   │   ├── dashboard.js             # Customer, Farmer & Admin protected endpoints
│   │   └── features.js              # Group Buys, Payments, Tracking, Notifications, Complaints, AI proxy
│   ├── aiClient.js                  # Express <-> FastAPI bridge with fallback calculations
│   ├── auth.js                      # bcrypt, JWT sign/verify, validation helpers
│   ├── cloudinary.js                # Cloudinary multi-image upload configuration & stream helper
│   ├── db.js                        # MongoDB connect, seeding & runWithOptionalTransaction helper
│   ├── dev.js                       # Unified dev launcher (Express :3001 + Vite :5173 + FastAPI :8001)
│   ├── index.js                     # Main Express app entry, public catalog, orders & SPA fallback
│   └── models.js                    # Mongoose schemas (User, FarmerProfile, Product, Order, PaymentIntent, GroupBuy, Review, Complaint, Notification, etc.)
├── src/
│   ├── api/client.js                # Typed frontend API client
│   ├── components/
│   │   ├── farmer/                  # FarmerOverviewTab, AddProductForm, OrdersAndEarningsView, ProductsAndInventoryView, AnalyticsAndCalendarView, GroupBuysAndPlantHealthView, ReviewsNotificationsProfileView, charts
│   │   ├── AuthShell.jsx
│   │   ├── CartDrawer.jsx
│   │   ├── DashboardHeader.jsx
│   │   ├── FooterSection.jsx
│   │   ├── HeroSection.jsx
│   │   ├── Navbar.jsx
│   │   ├── ProductCard.jsx
│   │   ├── ProductModal.jsx
│   │   ├── ProtectedRoute.jsx
│   │   └── VoiceSearchButton.jsx
│   ├── context/
│   │   ├── AuthContext.jsx
│   │   └── ShopContext.jsx
│   ├── pages/
│   │   ├── AdminDashboard.jsx
│   │   ├── AuthPortalChoicePage.jsx
│   │   ├── CartPage.jsx
│   │   ├── CheckoutPage.jsx
│   │   ├── CustomerDashboard.jsx
│   │   ├── FarmerDashboard.jsx
│   │   ├── ForgotPasswordPage.jsx
│   │   ├── HomePage.jsx
│   │   ├── LoginPage.jsx
│   │   ├── MarketplacePage.jsx
│   │   ├── NotificationsAndComplaintsPage.jsx
│   │   ├── OrderConfirmationPage.jsx
│   │   ├── OrderTrackingPage.jsx
│   │   ├── ProductDetailsPage.jsx
│   │   ├── RegisterPage.jsx
│   │   └── ResetPasswordPage.jsx
│   ├── utils/validation.js
│   ├── App.jsx
│   ├── index.css
│   └── main.jsx
├── .env.example
├── index.html
├── package.json
├── vite.config.js
└── README.md
```

---

## Database Setup Instructions (MongoDB)

1. Install **MongoDB Community Server** (7.x or 8.x) locally or provision a **MongoDB Atlas** cluster.
2. Start your local MongoDB daemon listening on `mongodb://127.0.0.1:27017` (standalone or replica set).
3. On server startup (`server/index.js`), `connectDatabase()` in `server/db.js`:
   - Connects to `MONGODB_URI` (defaults to `mongodb://127.0.0.1:27017/farm_fresh_fair_price`).
   - Seeds categories, verified sample partner farmers, produce catalog, market reference price history, harvest schedules, rescue deals, group buying pools, reviews, and coupons (`FAIR10`, `HARVEST5`) if empty.
   - Creates an initial Admin account **only** when `ADMIN_EMAIL` and `ADMIN_PASSWORD` are set in `.env`.
   - Uses `runWithOptionalTransaction()` so MongoDB transactions run on replica sets and fall back cleanly on standalone local MongoDB instances.

---

## Installation & Environment Setup

1. **Copy environment template:**
   ```bash
   cp .env.example .env
   ```
   Edit `.env` to set `MONGODB_URI`, a strong `JWT_SECRET` (32+ chars), and optional keys (`ADMIN_EMAIL` / `ADMIN_PASSWORD` for seeding an admin account, `CLOUDINARY_*`, `PAYMENT_GATEWAY_KEY_SECRET`, `OTP_ENABLED` / SMS webhook).

2. **Install Node.js dependencies:**
   ```bash
   npm install
   ```

3. **Install Python AI service dependencies (Python 3.10+):**
   ```bash
   pip install -r ai-service/requirements.txt
   ```

---

## Running Frontend, Backend & AI Service

### Option A — Run All Services Together (Development)
Starts Express (`http://localhost:3001`), Vite (`http://localhost:5173`), and Python FastAPI (`http://127.0.0.1:8001` if Python is available):
```bash
npm run dev
```

### Option B — Run Services Separately
```bash
# Terminal 1: Python FastAPI AI service
python -m uvicorn main:app --app-dir ai-service --host 127.0.0.1 --port 8001

# Terminal 2: Express + MongoDB backend API
npm run dev:server

# Terminal 3: React Vite frontend (proxies /api -> localhost:3001)
npm run dev:client
```

### Production Build & Start
```bash
npm run build
npm start
```

---

## Backend API Reference

All routes are prefixed with `/api` unless noted. Protected endpoints require `Authorization: Bearer <jwt>`.

| Group | Method & Path | Access | Purpose |
| :--- | :--- | :--- | :--- |
| **Health** | `GET /api/health` | Public | Server & database connectivity check |
| **Auth** | `POST /api/auth/register` (`/customer`, `/farmer`) | Public | Register customer or farmer account |
| **Auth** | `POST /api/auth/login` (`/customer`, `/farmer`, `/admin`) | Public | Role-aware JWT login |
| **Auth** | `GET /api/auth/me`, `POST /api/auth/logout` | Auth | Validate session / logout |
| **Auth** | `POST /api/auth/otp/send`, `POST /api/auth/otp/verify` | Public | Optional SMS OTP verification (if `OTP_ENABLED=true`) |
| **Auth** | `POST /api/auth/forgot-password`, `POST /api/auth/reset-password` | Public | Password reset workflow |
| **Catalog** | `GET /api/categories`, `GET /api/products`, `GET /api/products/:id` | Public | Categories, filtered/paginated produce, product detail & price comparison |
| **Catalog** | `POST /api/products/:id/reviews` | Auth | Submit product + farmer rating (`verifiedPurchase` computed from orders) |
| **Catalog** | `GET/POST/DELETE /api/wishlist` | Auth | Persistent customer wishlist |
| **Cart / Orders** | `POST /api/coupons/validate`, `POST /api/orders`, `GET /api/orders/:orderCode` | Public/Auth | Coupon validation, idempotent order creation, order lookup |
| **Harvests** | `GET /api/harvests/upcoming`, `POST /api/harvests/:id/prebook` | Public | Upcoming harvests & pre-booking reservation |
| **Fair Price** | `GET /api/fair-price/analytics` | Public | Reference benchmarks & FastAPI AI suggested ranges |
| **Group Buys** | `GET /api/group-buys`, `POST /api/group-buys` | Public / Farmer+Admin | List pools / create group buying deal |
| **Group Buys** | `POST /api/group-buys/:id/join`, `POST /api/group-buys/:id/leave`, `PATCH /api/group-buys/:id/cancel` | Public/Auth / Farmer+Admin | Reserve/cancel quantity; cancel pool & release stock |
| **Payments** | `POST /api/payments/create-intent`, `POST /api/payments/verify` | Public/Auth | Initiate payment session & verify HMAC signature |
| **Payments** | `GET /api/payments/history` | Auth | Customer payment history & refund status |
| **Tracking** | `GET /api/tracking/:orderCode`, `PATCH /api/tracking/:orderCode/delivery` | Public / Farmer+Admin | 6-stage tracking, regional Leaflet coords & delivery partner updates |
| **Notifications** | `GET /api/notifications`, `PATCH /api/notifications/read`, `GET/PATCH /api/notifications/preferences` | Auth | Role-isolated notifications & preference controls |
| **Complaints** | `GET /api/complaints`, `POST /api/complaints`, `POST /api/complaints/upload-image` | Auth | Submit/track `CMP-...` complaints & upload evidence |
| **AI Proxy** | `POST /api/ai/plant-disease` | Auth | Upload crop leaf image -> FastAPI `/analyze-leaf` |
| **Dashboards** | `GET /api/dashboard/customer`, `GET /api/dashboard/farmer` | Customer / Farmer | Personalized order, earnings, analytics & inventory feeds |
| **Farmer** | `POST/PATCH/DELETE /api/dashboard/farmer/products`, `PATCH .../orders/:id/status`, `POST/PATCH .../harvests`, `POST .../reviews/:id/reply`, `PATCH .../profile`, `POST .../upload-images` | Farmer+Admin | Full seller management & Cloudinary multi-upload |
| **Admin** | `GET /api/dashboard/admin`, `PATCH .../farmers/:id/verify`, `PATCH .../products/:id/approval`, `PATCH .../customers/:id/status`, `PATCH .../complaints/:id`, `POST .../notifications/broadcast`, `GET .../reports` | Admin | Complete platform moderation, reporting & analytics |
| **FastAPI** | `GET /health`, `POST /predict-price`, `POST /analyze-leaf` (`:8001`) | Internal | `scikit-learn` price prediction & OpenCV plant foliage screening |
