# 🎟️ TicketHub – Event Ticket Booking System

A full-stack event ticket booking app built as a TDD kata. Users can sign up, browse and search upcoming events, book tickets and cancel bookings. Admins can create, update and delete events and add seats.

**🌐 Live demo:** https://event-ticket-booking-sooty.vercel.app
Demo admin login: `admin@eventbooking.com` / `admin123` (or sign up as a normal user)

> The backend runs on Render's free plan, so the first request after a while can take ~50 seconds while the server wakes up.

The backend was built test-first (Red → Green → Refactor), which you can follow in the commit history.

## ✨ Features

**Users**
- Register and log in (JWT auth)
- Browse upcoming events, soonest first
- Search and filter by name, venue, category, date range and price range
- Book 1 or more tickets. The Book button is disabled when an event is sold out or has started
- "My Bookings" page with a Cancel button on bookings that can still be cancelled

**Admins**
- Add, edit and delete events
- Add seats to an event

**Business rules (all covered by tests)**
- Event codes are unique on both create and update (409 with a clear message)
- Ticket count must be a whole number ≥ 1 and ≤ seats available. Invalid requests are rejected and seats stay unchanged
- Past or started events can't be booked
- Every booking stores the user, event, tickets, total price (locked at booking time), booking date and status
- Only the person who booked can cancel, only before the event starts, and only once. Cancelling returns the seats

## 🛠️ Tech Stack

| Part | Tech |
|---|---|
| Backend | Node.js, TypeScript, Express 5 |
| Database | MongoDB (Atlas) with Mongoose |
| Auth | JWT + bcrypt password hashing |
| Backend tests | Vitest, Supertest, mongodb-memory-server |
| Frontend | React 19, TypeScript, Vite, Tailwind CSS v4, React Router |
| Frontend tests | Vitest, React Testing Library |

## 📁 Project Structure

```
event-ticket-booking/
├── backend/
│   ├── src/
│   │   ├── models/        # User, Event, Booking schemas
│   │   ├── services/      # business logic (auth, events, bookings)
│   │   ├── routes/        # thin HTTP layer
│   │   ├── middleware/    # auth, admin check, error handler
│   │   ├── utils/         # HttpError, validation helpers
│   │   ├── scripts/       # create-admin script
│   │   ├── app.ts         # express app (used by tests)
│   │   └── server.ts      # connects to MongoDB and starts the server
│   └── tests/             # API tests
├── frontend/
│   └── src/
│       ├── pages/         # Login/Register, Events, My Bookings, Admin
│       ├── components/    # EventCard, Navbar, Toast, ProtectedRoute
│       └── context/       # AuthContext
├── docs/                  # test reports and screenshots
└── prompts/               # AI chat history
```

## 🚀 Running Locally

**You need:** Node.js 20+ and a MongoDB connection string (a free MongoDB Atlas cluster works, or a local MongoDB).

### 1. Backend

```bash
cd backend
npm install
cp .env.example .env
```

Edit `backend/.env`:

```
MONGO_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/event-booking
JWT_SECRET=any-long-random-string
PORT=4000
```

Create an admin account, then start the server:

```bash
npm run create-admin -- "Admin" admin@eventbooking.com admin123
npm run dev
```

The API runs on **http://localhost:4000**.

### 2. Frontend

In a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open **http://localhost:5173**. Log in with the admin account to add events, or sign up as a normal user to book.

If your backend runs on a different URL, create `frontend/.env` with `VITE_API_URL=http://your-backend/api`.

## 🧪 Tests

```bash
cd backend && npm test               # API tests
cd backend && npm run test:coverage  # with coverage
cd frontend && npm test              # component tests
```

Backend tests run against a throwaway in-memory MongoDB (via `mongodb-memory-server`), so they never touch real data. The app itself always uses a real database.

**Results:** all backend and frontend tests passing.

| Coverage (backend) | Statements | Branches | Functions | Lines |
|---|---|---|---|---|
| All files | 92% | 90.1% | 100% | 91.97% |

Full reports are in [`docs/backend-test-report.txt`](docs/backend-test-report.txt) and [`docs/frontend-test-report.txt`](docs/frontend-