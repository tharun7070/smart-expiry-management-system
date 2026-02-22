# 🛡️ ExpiryGuard Pro — Smart Expiry Management System

> **Production-ready AI-powered expiry tracking for retail stores, supermarkets, and warehouses.**

[![Node.js](https://img.shields.io/badge/Node.js-18+-339933?logo=node.js)](https://nodejs.org)
[![React](https://img.shields.io/badge/React-18-61DAFB?logo=react)](https://reactjs.org)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-15-4169E1?logo=postgresql)](https://postgresql.org)
[![Docker](https://img.shields.io/badge/Docker-Ready-2496ED?logo=docker)](https://docker.com)

---

## 📋 Table of Contents

- [Features](#features)
- [Architecture](#architecture)
- [Quick Start](#quick-start)
- [Environment Setup](#environment-setup)
- [Database Schema](#database-schema)
- [API Documentation](#api-documentation)
- [Project Structure](#project-structure)
- [Docker Deployment](#docker-deployment)
- [Demo Credentials](#demo-credentials)

---

## ✨ Features

### Core
| Feature | Status |
|---------|--------|
| Product inventory management | ✅ |
| Expiry date tracking with batch numbers | ✅ |
| Smart notifications (1 week, 3 days, 1 day, expired) | ✅ |
| Dashboard with analytics & KPIs | ✅ |
| Filter by expiry window | ✅ |
| Multi-store support | ✅ |
| Role-based login (Admin, Manager, Staff) | ✅ |
| Barcode/QR scan (API endpoint) | ✅ |

### Advanced
| Feature | Status |
|---------|--------|
| AI auto-discount suggestions | ✅ |
| Waste tracking reports | ✅ |
| Shelf location tagging | ✅ |
| Bulk import via CSV | ✅ |
| Expiry heatmap visualization | ✅ |
| Real-time notifications via Socket.IO | ✅ |
| Audit logs | ✅ |
| JWT with refresh token rotation | ✅ |

### Innovation
| Feature | Status |
|---------|--------|
| "Risk Board" — AI priority queue for staff | ✅ |
| Risk score (0-100) per batch | ✅ |
| AI recommended action per batch | ✅ |
| Sustainability score dashboard | ✅ |
| Expiry Rescue Mode (discount workflow) | ✅ |

---

## 🏗️ Architecture

```
┌──────────────────────────────────────────────────────────────────┐
│                        Nginx Reverse Proxy                       │
└────────────────────────┬─────────────────────┬───────────────────┘
                         │                     │
              ┌──────────▼──────┐    ┌─────────▼────────┐
              │  React Frontend │    │  Node.js Backend  │
              │   (Port 3000)   │    │   (Port 5000)     │
              └─────────────────┘    └─────────┬─────────┘
                                               │
                                    ┌──────────▼──────────┐
                                    │  PostgreSQL Database │
                                    │   (Port 5432)        │
                                    └─────────────────────┘
```

**Tech Stack:**
- **Frontend:** React 18, Recharts, Socket.IO client, React Router v6
- **Backend:** Node.js 18, Express 4, Socket.IO server
- **Database:** PostgreSQL 15
- **Auth:** JWT (access + refresh tokens with rotation)
- **Real-time:** Socket.IO WebSockets
- **Scheduler:** node-cron (hourly expiry checks)
- **Docker:** Multi-service docker-compose setup

---

## 🚀 Quick Start

### Prerequisites

- **Node.js** 18+
- **PostgreSQL** 15+
- **npm** or yarn

### 1. Clone / Setup

```powershell
# Navigate to project
cd D:\expiry
```

### 2. Setup Backend

```powershell
cd backend

# Install dependencies
npm install

# Copy environment config
copy .env.example .env
# Edit .env with your PostgreSQL credentials

# Run database migration (creates all tables)
npm run migrate

# Seed with sample data
npm run seed

# Start development server
npm run dev
```

Backend runs at: **http://localhost:5000**

### 3. Setup Frontend

```powershell
cd ..\frontend

# Install dependencies  
npm install

# Start React development server
npm start
```

Frontend runs at: **http://localhost:3000**

---

## ⚙️ Environment Setup

### Backend `.env`

```env
NODE_ENV=development
PORT=5000
FRONTEND_URL=http://localhost:3000

# PostgreSQL
DB_HOST=localhost
DB_PORT=5432
DB_NAME=expiry_management
DB_USER=postgres
DB_PASSWORD=your_password

# JWT (CHANGE IN PRODUCTION!)
JWT_SECRET=your_super_secret_jwt_key
JWT_REFRESH_SECRET=your_refresh_secret
JWT_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d

# Email (optional - for email alerts)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your@email.com
SMTP_PASS=your_app_password
```

### Frontend `.env`

```env
REACT_APP_API_URL=http://localhost:5000
REACT_APP_SOCKET_URL=http://localhost:5000
REACT_APP_APP_NAME=ExpiryGuard Pro
```

---

## 🗄️ Database Schema

```
stores           → Multi-store support
users            → Staff with roles (admin, manager, staff)
refresh_tokens   → JWT refresh token storage
categories       → Product categories with colors
products         → Product catalog with pricing
shelf_locations  → Physical shelf/aisle/bin locations
inventory_batches→ The core: batches with expiry dates, quantities, status
notifications    → In-app alert system
discount_suggestions → AI-generated markdown suggestions
waste_records    → Disposal tracking for reporting
audit_logs       → Full action history
temperature_readings → IoT-ready sensor data
```

---

## 📡 API Documentation

### Authentication

```
POST   /api/v1/auth/login          → Login, get tokens
POST   /api/v1/auth/refresh        → Refresh access token
POST   /api/v1/auth/logout         → Logout, invalidate token
GET    /api/v1/auth/me             → Get current user profile
PUT    /api/v1/auth/me             → Update profile
PUT    /api/v1/auth/change-password → Change password
```

### Dashboard

```
GET  /api/v1/dashboard/summary      → KPIs, expiry breakdown, category risk
GET  /api/v1/dashboard/heatmap      → Calendar heatmap data
GET  /api/v1/dashboard/trends       → 30-day batch & waste trends
GET  /api/v1/dashboard/risk-board   → AI priority list for staff
GET  /api/v1/dashboard/waste-report → Waste analytics (date range)
```

### Inventory

```
GET    /api/v1/inventory                  → List batches (with filters)
GET    /api/v1/inventory/:id              → Single batch detail
POST   /api/v1/inventory                  → Add batch
PUT    /api/v1/inventory/:id              → Update batch
DELETE /api/v1/inventory/:id              → Dispose (logs waste)
GET    /api/v1/inventory/scan/:barcode    → Barcode lookup
POST   /api/v1/inventory/bulk-import      → CSV batch import
```

**Inventory Query Parameters:**

| Param | Values |
|-------|--------|
| `expiry_window` | `expired`, `1day`, `3days`, `7days`, `30days`, `safe` |
| `status` | `active`, `expired`, `disposed` |
| `search` | product name, barcode, batch # |
| `category_id` | UUID |
| `sort_by` | `expiry_date`, `quantity`, `created_at` |
| `page` / `limit` | pagination |

### Products, Categories, Users, Stores

```
GET/POST/PUT/DELETE  /api/v1/products
GET/POST/PUT/DELETE  /api/v1/categories
GET/POST/PUT         /api/v1/users
GET/PUT              /api/v1/stores/my-store
GET/POST             /api/v1/stores/shelf-locations
GET/PATCH            /api/v1/notifications
GET/PATCH            /api/v1/notifications/discounts
```

---

## 📁 Project Structure

```
expiry/
├── backend/
│   ├── src/
│   │   ├── server.js             # Express + Socket.IO entry point
│   │   ├── config/
│   │   │   ├── database.js       # PostgreSQL connection pool
│   │   │   └── logger.js         # Winston logger
│   │   ├── database/
│   │   │   ├── migrate.js        # Schema migration (12 tables)
│   │   │   └── seed.js           # Sample data seeder
│   │   ├── middleware/
│   │   │   ├── auth.js           # JWT + RBAC middleware
│   │   │   ├── errorHandler.js   # Global error handler
│   │   │   └── audit.js          # Automatic audit logging
│   │   ├── controllers/
│   │   │   ├── authController.js
│   │   │   ├── inventoryController.js
│   │   │   ├── dashboardController.js
│   │   │   ├── productController.js
│   │   │   ├── notificationController.js
│   │   │   └── userController.js
│   │   ├── routes/
│   │   │   ├── index.js          # Route aggregator
│   │   │   ├── auth.js
│   │   │   ├── inventory.js
│   │   │   ├── products.js
│   │   │   ├── dashboard.js
│   │   │   ├── notifications.js
│   │   │   ├── users.js
│   │   │   ├── categories.js
│   │   │   └── stores.js
│   │   └── jobs/
│   │       └── cronJobs.js       # Hourly expiry checker + notifier
│   ├── .env
│   ├── Dockerfile
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── App.js                # Router + protected routes
│   │   ├── index.css             # Complete dark theme CSS system
│   │   ├── api/
│   │   │   ├── client.js         # Axios + token refresh interceptor
│   │   │   └── endpoints.js      # All API endpoint functions
│   │   ├── contexts/
│   │   │   ├── AuthContext.js    # Authentication state
│   │   │   └── SocketContext.js  # Real-time Socket.IO
│   │   ├── components/
│   │   │   ├── Layout/Layout.js  # App shell + sidebar
│   │   │   └── UI/
│   │   │       ├── ExpiryBadge.js
│   │   │       └── LoadingSpinner.js
│   │   └── pages/
│   │       ├── LoginPage.js
│   │       ├── DashboardPage.js  # Analytics hub
│   │       ├── InventoryPage.js  # Batch management
│   │       ├── ProductsPage.js   # Product catalog
│   │       ├── RiskBoardPage.js  # AI priority queue
│   │       ├── NotificationsPage.js
│   │       ├── WasteReportPage.js
│   │       ├── UsersPage.js
│   │       └── SettingsPage.js
│   ├── .env
│   ├── Dockerfile
│   └── package.json
│
├── docker/
│   └── nginx.conf
├── docker-compose.yml
└── README.md
```

---

## 🐳 Docker Deployment

```powershell
# Build and start all services
docker-compose up --build

# Run in background
docker-compose up -d --build

# Run migrations after startup
docker-compose exec backend npm run migrate
docker-compose exec backend npm run seed

# View logs
docker-compose logs -f backend
```

---

## 🧪 Demo Credentials

After running `npm run seed`:

| Role | Email | Password |
|------|-------|----------|
| 👑 Admin | admin@freshmart.in | password123 |
| 📊 Manager | manager@freshmart.in | password123 |
| 👤 Staff | staff@freshmart.in | password123 |

---

## 🔔 Smart Notification System

The cron job (`src/jobs/cronJobs.js`) runs **every hour** and:

1. Scans all active inventory batches
2. Sends in-app notifications for:
   - 🚨 **Expired** — immediate action required
   - ⛔ **1 day** — urgent clearance
   - ⚠️ **3 days** — apply discounts
   - 📢 **7 days** — monitor
3. Auto-generates AI discount suggestions
4. Emits **real-time Socket.IO events** to connected clients
5. At midnight: auto-marks expired batches
6. At 3am: cleans up expired refresh tokens

---

## 💡 Risk Score Algorithm

Each batch gets a dynamic risk score (0-100):

| Condition | Score |
|-----------|-------|
| Expired | 100 |
| Expiring today | 92 |
| 1-3 days | 75-90 |
| 4-7 days | 55-75 |
| 8-30 days | 30-55 |
| > 30 days | 10-30 |

---

## 🌱 Sustainability Score

`Score = 100 - (total_units_wasted / total_units_handled) × 100`

- **100** = Zero waste this month
- **< 60** = Needs attention
- Displayed as a beautiful SVG ring chart on the dashboard

---

## 🚀 Future Roadmap

- [ ] Flutter mobile app with camera barcode scanning
- [ ] Email/SMS notifications via SMTP/Twilio
- [ ] IoT temperature sensor integration
- [ ] Predictive AI using historical vendor + seasonal data
- [ ] Multi-language UI (Hindi, Tamil, Telugu, Kannada)
- [ ] Voice input for batch entry
- [ ] Advanced demand forecasting ML model

---

## 🛠️ Tech Versions

| Tech | Version |
|------|---------|
| Node.js | 18+ |
| Express | 4.18 |
| React | 18 |
| PostgreSQL | 15 |
| Socket.IO | 4.6 |
| Recharts | 2.x |

---

*Built with ❤️ for retail efficiency and zero waste.*
