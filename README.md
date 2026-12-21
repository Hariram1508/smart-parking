# 🅿️ Smart Parking Management System

Full-stack parking management app built with **React + Tailwind CSS** (frontend), **Node.js + Express.js + MongoDB** (backend).

## Features
- User register / login (JWT authentication, bcrypt password hashing)
- View parking slots with real-time availability for a chosen date-time range
- Filter slots by vehicle type (Car / Bike / EV charging)
- Book a slot; price auto-calculated (rate × hours)
- View and cancel your bookings
- Admin dashboard: stats, add/delete slots, put slots under maintenance, view all bookings
- Floor and vehicle-type filtering with 30-second live availability refresh
- Booking duration estimates, payment method selection, entry pass codes and refunds
- Saved vehicle profiles and dark mode
- Admin analytics for cancellations and vehicle-type demand

## Tech Stack
| Layer    | Tech |
|----------|------|
| Frontend | React 18, Vite, Tailwind CSS, React Router, Axios |
| Backend  | Node.js, Express.js, Mongoose, JWT, bcryptjs |
| Database | MongoDB (local or MongoDB Atlas) |

## Folder Structure
```
smart-parking/
├── server/          # Express API
│   ├── models/      # User, ParkingSlot, Booking
│   ├── routes/      # auth, slots, bookings, admin
│   ├── middleware/  # JWT auth + admin guard
│   ├── index.js
│   └── seed.js
└── client/          # React + Tailwind app
    └── src/
        ├── pages/       # Login, Dashboard, MyBookings, Admin
        ├── components/  # Navbar
        ├── context/     # AuthContext
        └── api.js
```

## Prerequisites
1. **Node.js 18+** → https://nodejs.org
2. **MongoDB** – either
   - Local: install MongoDB Community Server and run it (default `mongodb://127.0.0.1:27017`), or
   - Cloud: create a free cluster on MongoDB Atlas and copy its connection string.
3. A code editor (VS Code recommended)

## Step-by-Step Setup

### Step 1 – Extract the project
Unzip `smart-parking-system.zip` and open the `smart-parking` folder in VS Code.

### Step 2 – Set up the backend
```bash
cd smart-parking/server
npm install
```
Create the environment file by copying the example:
```bash
# Windows (PowerShell)
copy .env.example .env
# macOS / Linux
cp .env.example .env
```
Open `server/.env` and set:
```
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/smart_parking   # or your Atlas URI
JWT_SECRET=any_long_random_string_here
CLIENT_URL=http://localhost:5173
```

### Step 3 – Seed the database (admin + 20 parking slots)
```bash
npm run seed
```
You should see: `Admin created: admin@parking.com / admin123` and `20 parking slots created`.

### Step 4 – Start the backend
```bash
npm run dev      # development (auto-restart)
# or
npm start
```
Check it works: open http://localhost:5000/api/health → `{"status":"ok"}`

### Step 5 – Set up the frontend
Open a **new terminal**:
```bash
cd smart-parking/client
npm install
cp .env.example .env     # Windows: copy .env.example .env
npm run dev
```

### Step 6 – Open the app
Go to **http://localhost:5173**

- **Admin login:** `admin@parking.com` / `admin123`
- **Customer:** click *"New here? Create an account"* and register.

### Step 7 – Try the flow
1. Login as a customer → pick From/To date-time → click **Search Slots**.
2. Click a green slot → enter vehicle number → **Confirm Booking**.
3. Go to **My Bookings** to see/cancel it.
4. Login as admin → **Admin** page to add slots, set maintenance, and view revenue.

## API Endpoints
| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| POST | `/api/auth/register` | Public | Register user |
| POST | `/api/auth/login` | Public | Login, returns JWT |
| GET | `/api/auth/me` | User | Current user |
| GET | `/api/slots?start&end&type` | User | Slots with availability |
| POST | `/api/bookings` | User | Create booking |
| GET | `/api/bookings/my` | User | My bookings |
| PATCH | `/api/bookings/:id/cancel` | Owner/Admin | Cancel booking |
| GET | `/api/admin/stats` | Admin | Dashboard stats |
| GET | `/api/admin/bookings` | Admin | All bookings |
| POST | `/api/admin/slots` | Admin | Add slot |
| PATCH | `/api/admin/slots/:id` | Admin | Update status/price |
| DELETE | `/api/admin/slots/:id` | Admin | Delete slot |

## Common Problems
- **`MongoDB connection failed`** → MongoDB service not running, or wrong `MONGO_URI`.
- **CORS error in browser** → make sure `CLIENT_URL` in `server/.env` is `http://localhost:5173`.
- **`Invalid or expired token`** → logout and login again.
- **Slots not showing** → run `npm run seed` again.

## Deployment (optional)
- Backend: Render / Railway / Azure App Service (set env variables there).
- Frontend: deploy `client/` to Netlify / Vercel (`npm run build`, output directory `dist`).
  For Vercel, set the project Root Directory to `client`.
  Set `VITE_API_URL` in the deployment environment to your deployed backend URL plus `/api`;
  do not use the local `http://localhost:5000/api` value in production.

## Possible Enhancements
Payment gateway (Razorpay/Stripe), QR code entry passes, email notifications, live occupancy charts, and multi-floor maps.
