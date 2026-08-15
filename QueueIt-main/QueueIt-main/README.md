# 🎫 QueueIt — Virtual Queue Management System

> **Eliminate physical waiting lines at cafeterias, fitness centers, tech labs, hackathons, and campus events.**

QueueIt is a full-stack **MERN** (MongoDB, Express, React, Node.js) Virtual Queue Management System built with **real-time WebSockets**, **synthetic voice announcements**, **audio chimes**, **QR code ticket validation**, **interactive admin operations desk**, and **peak-hour throughput analytics**.

---

## 🌟 Key Features

### 🧍 User / Visitor Experience
- **Smart Discovery**: Browse active venues and counters (Cafeteria, Gym, Tech Lab, Hackathon Mentoring, Fest Pass Counter).
- **Instant Remote Queueing**: Join any service counter virtually and get assigned a digital token (e.g., `V-12`, `TM-4`).
- **Live Dynamic ETA**: Real-time position tracker (`#2 in line`) and estimated wait countdown that updates dynamically as line moves.
- **Auditory & Voice Alerts**:
  - Top 3 proximity chime warning when turn approaches.
  - Web Speech API synthetic voice caller: *"Token V-12, please proceed to Veg Meals & Thali Counter"*.
  - Celebratory harmonic chime + confetti burst when your turn arrives.
- **Interactive QR Ticket**: High-contrast QR code for instant counter validation.
- **"I'm Late" Self-Adjustment**: Push your spot back 3 positions if delayed without losing your queue registration.
- **Post-Service Reviews**: 5-star rating and feedback submission for continuous service improvement.

### 🧑‍💼 Admin & Venue Manager Experience
- **Live Operations Command Console**:
  - Single-click **[Call Next / Serve]**, **[Skip No-Show]**, **[Pause/Resume Line]**, and **[Reset Daily Counter]**.
  - Dynamic **"Now Serving"** status board.
  - Real-time customer waiting list with join timestamps and notes.
- **Manual Walk-In Entry**: Issue immediate queue tokens for offline visitors.
- **QR Ticket Scanner & Validator**: Fast token lookup and verification directly at the counter.

### 📊 Analytics & Reporting
- **KPI Metrics**: Total served today, average wait duration, average transaction speed, skip rate, CSAT rating.
- **Peak Congestion Graph**: Hourly footfall histogram (8:00 AM – 9:00 PM) for staff optimization.
- **CSV Data Export**: One-click download of all session logs and audit data.

### 🛡️ Super Admin Hub
- Create and manage multi-category campus venues.
- Add and configure specialized counters with custom token prefixes and average service times.

---

## 🚀 Quick Start Guide

### 1. Prerequisites
- **Node.js** (v18 or higher)
- **npm** (v9 or higher)

### 2. Backend Setup
```bash
cd server
npm install
npm run dev
```
*Note: The backend automatically falls back to an embedded in-memory MongoDB engine if a local or remote MongoDB instance is not detected, so it runs out-of-the-box with zero setup!*

The backend server will start at: `http://localhost:5000`

### 3. Frontend Setup
In a separate terminal window:
```bash
cd client
npm install
npm run dev
```

The frontend application will start at: `http://localhost:5173`

---

## 🎭 Preloaded Demo Accounts (1-Click Switcher)

The application includes a built-in **1-Click Persona Switcher** on the top navigation bar:

| Role | Account Name | Email | Password |
| :--- | :--- | :--- | :--- |
| **Student / User** | Alex Chen | `user@queueit.io` | `password123` |
| **Cafe Admin** | Chef Gordon | `cafe.admin@queueit.io` | `password123` |
| **Gym Admin** | Coach Marcus | `gym.admin@queueit.io` | `password123` |
| **Super Admin** | Sarah Connor | `superadmin@queueit.io` | `password123` |

---

## 🔌 API Endpoints Summary

### Authentication (`/api/auth`)
- `POST /api/auth/register` — Create new user account
- `POST /api/auth/login` — Authenticate user and receive JWT
- `GET /api/auth/me` — Retrieve logged-in user profile & history
- `POST /api/auth/demo-login` — 1-click test persona switcher

### Venues (`/api/venues`)
- `GET /api/venues` — List active venues with live counter loads
- `GET /api/venues/:id` — Get venue details and active queues
- `POST /api/venues` — Create new venue (Admin/SuperAdmin)
- `PUT /api/venues/:id` — Update venue configuration

### Queues (`/api/queues`)
- `POST /api/queues/:id/join` — Join queue and obtain digital token
- `GET /api/queues/:id/status` — Get live queue snapshot and ETA
- `DELETE /api/queues/:id/leave` — Leave active queue
- `POST /api/queues/:id/im-late` — Delay position by 3 spots
- `POST /api/queues/:id/rate` — Submit star rating and review

### Admin Console & Analytics (`/api/admin`)
- `GET /api/admin/queues/:id` — Get full queue list for manager desk
- `PATCH /api/admin/queues/:id/serve` — Call next customer & trigger voice chime
- `PATCH /api/admin/queues/:id/skip` — Skip current customer
- `PATCH /api/admin/queues/:id/pause` — Pause or resume line
- `POST /api/admin/queues/:id/walkin` — Issue manual walk-in token
- `POST /api/admin/queues/:id/validate-qr` — Verify token QR code
- `POST /api/admin/queues/:id/reset` — Reset daily token counter
- `GET /api/admin/stats/queue` — Fetch analytics KPIs, peak hours & CSV download
