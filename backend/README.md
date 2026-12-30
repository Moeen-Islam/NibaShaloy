# Nibashaloy — Backend API

Express.js + MongoDB (Mongoose) REST API for **Nibashaloy**, a two-sided rental property discovery, rent negotiation, hybrid utility invoicing, and admin management platform tailored for **Dhaka, Khulna, and Chattogram**.

---

## Tech Stack

- **Runtime & Framework:** Node.js, Express.js (`^4.21.2`)
- **Database:** MongoDB with Mongoose (`^8.9.5`)
- **Auth & Security:** JWT (`jsonwebtoken`), `bcryptjs`, AES-256-GCM credential helper
- **File Uploads:** `multer` (local disk storage; verification documents use MongoDB GridFS on Vercel)
- **PDF Generation:** `pdfkit` (Official Negotiation Voucher PDFs)
- **Other:** `cors`, `dotenv`, `nodemon` (dev)

---

## Prerequisites

Make sure the following are installed before starting:

1. **Node.js** (v18 or newer) — verify with `node -v`
2. **npm** (comes with Node.js) — verify with `npm -v`
3. **MongoDB** — either:
   - **MongoDB Atlas** (cloud connection string), or
   - **MongoDB Community Server** running locally on `127.0.0.1:27017`

---

## Setup After Cloning

### 1. Clone the Repository
```bash
git clone <your-backend-repo-url>
cd <your-backend-repo-folder>
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Configure Environment Variables
Copy `.env.example` to `.env`:
```bash
# Windows (PowerShell)
Copy-Item .env.example .env

# macOS / Linux
cp .env.example .env
```

Edit `.env` with your values:
```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/nibashaloy
JWT_SECRET=your_super_secret_jwt_key
CLIENT_URL=http://localhost:3000
```

> **MongoDB Atlas Note:** Include `/nibashaloy` before `?` in your Atlas URI (`mongodb+srv://<user>:<pass>@<cluster>.mongodb.net/nibashaloy?retryWrites=true&w=majority`). If your password contains special characters (like `#`, `@`, `:`), URL-encode them (e.g., `#` → `%23`).

### 4. Seed Base Accounts *(Optional)*
Creates the base Admin, Landlord, and Tenant accounts (`0` default flats):
```bash
npm run seed
```
*(Note: Even without running `npm run seed`, the server automatically creates a default Admin account `admin@nibashaloy.com` / `password123` on startup if no admin exists in the database.)*

### 5. Run the Server
- **Development mode (with auto-restart):**
  ```bash
  npm run dev
  ```
- **Production mode:**
  ```bash
  npm start
  ```

Verify the server is running by opening:
`http://localhost:5000/api/health` → `{"status":"ok","service":"Nibashaloy API"}`

---

## API Endpoints Overview

| Module | Base Path | Highlights |
| :--- | :--- | :--- |
| **Auth** | `/api/auth` | `POST /register`, `POST /login`, `GET /me` |
| **Properties** | `/api/properties` | Public search (`available` only), Landlord/Admin CRUD, `/toggle-status`, `/assign-tenant` |
| **Negotiations** | `/api/negotiations` | Tenant bids + document upload, Owner/Admin accept & reject, Admin PDF voucher (`/:id/voucher`) |
| **Invoices** | `/api/invoices` | Hybrid rent + variable utilities with bill proof uploads, status updates (`unpaid`/`paid`/`overdue`) |
| **Messages** | `/api/messages` | Property-linked 1-on-1 chat threads & polling endpoints |
| **Admin** | `/api/admin` | Admin-only overview, Owner & Renter user database, multi-admin creation, all listings & invoices |

---

## Folder Structure

```text
├── config/
│   └── db.js               # MongoDB connection setup
├── middleware/
│   ├── auth.js             # JWT protect & role guards (tenant, landlord, admin)
│   └── upload.js           # Multer disk upload config (/uploads)
├── models/
│   ├── User.js
│   ├── Property.js
│   ├── Negotiation.js
│   ├── Invoice.js
│   └── Message.js
├── routes/
│   ├── auth.js
│   ├── properties.js
│   ├── negotiations.js
│   ├── invoices.js
│   ├── messages.js
│   └── admin.js
├── utils/
│   └── passwordCrypto.js
├── uploads/                # Local image/document uploads (gitignored)
├── .env.example
├── seed.js
└── server.js
```
