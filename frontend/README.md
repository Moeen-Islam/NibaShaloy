# Nibashaloy — Frontend Web App

Next.js (App Router) + Tailwind CSS frontend for **Nibashaloy**, a two-sided rental discovery, rent negotiation, hybrid utility invoicing, and admin portal application for **Dhaka, Khulna, and Chattogram**.

---

## Tech Stack

- **Framework:** Next.js (`^15.1.6`, App Router) & React (`^19.0.0`)
- **Styling:** Tailwind CSS (`^3.4.17`)
- **Icons:** Lucide React (`^0.469.0`)
- **HTTP Client:** Axios (`^1.7.9`)

---

## Prerequisites

1. **Node.js** (v18 or newer) — verify with `node -v`
2. **npm** — verify with `npm -v`
3. **Nibashaloy Backend API** running (default: `http://localhost:5000`)

---

## Setup After Cloning

### 1. Clone the Repository
```bash
git clone <your-frontend-repo-url>
cd <your-frontend-repo-folder>
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Configure Environment Variables
Copy `.env.example` to `.env.local`:
```bash
# Windows (PowerShell)
Copy-Item .env.example .env.local

# macOS / Linux
cp .env.example .env.local
```

Verify `.env.local` contains your backend URLs:
```env
NEXT_PUBLIC_API_URL=http://localhost:5000/api
NEXT_PUBLIC_BACKEND_URL=http://localhost:5000
```

### 4. Run the Application
- **Development server:**
  ```bash
  npm run dev
  ```
  Open **`http://localhost:3000`** in your browser.

- **Production build & start:**
  ```bash
  npm run build
  npm start
  ```

---

## Application Pages

| Route | Access | Purpose |
| :--- | :--- | :--- |
| `/` | Public | Hero search, featured available flats, How It Works, Why Nibashaloy |
| `/properties` | Public | Filter available flats by city, area, rent budget, bedrooms, and amenities |
| `/properties/[id]` | Public / Tenant | Flat gallery, owner info, direct chat, and negotiated rent bid form (blocked once rented) |
| `/login` & `/register` | Public | JWT login and Tenant / Landlord registration |
| `/dashboard/tenant` | Tenant | Rented flat info, submitted rent bids, itemized invoices + proof viewer, chat |
| `/dashboard/landlord` | Landlord | Property CRUD, availability toggle, bid acceptance, hybrid invoicing, chat |
| `/dashboard/admin` | Admin | All listings & rentals, Negotiations & PDF Vouchers, Owner/Renter User Database, Multi-Admin management |

---

## Folder Structure

```text
src/
├── app/
│   ├── page.js                 # Home page
│   ├── layout.js               # Root layout with AuthProvider, Navbar & Footer
│   ├── globals.css
│   ├── login/page.js
│   ├── register/page.js
│   ├── properties/
│   │   ├── page.js             # Search & filter catalog
│   │   └── [id]/page.js        # Property details + negotiation bid
│   └── dashboard/
│       ├── tenant/page.js
│       ├── landlord/page.js
│       └── admin/page.js
├── components/
│   ├── Navbar.js
│   ├── Footer.js
│   ├── PropertyCard.js
│   ├── PropertyFormModal.js
│   ├── BillProofModal.js
│   └── ChatPanel.js
├── context/
│   └── AuthContext.js
└── lib/
    └── api.js                  # Axios instance, BDT formatter, asset URL resolver
```
