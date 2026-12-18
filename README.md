# RoutePulse — AI-Powered Tour Planner & Real-Time Travel Companion

A full-stack monorepo web application built with **Java 21 / Spring Boot 3.5**, **Spring AI (Google Gemini API)**, **PostgreSQL**, **Razorpay (India Test/Mock Mode)**, and **React (Vite + TypeScript + Tailwind CSS + Recharts)**.

---

## Monorepo Structure

```text
tourplanner/
├── database/
│   └── init.sql          # PostgreSQL DDL schema + seed data (admin, travelers, fallback places, ledger)
├── backend/              # Spring Boot 3.5 + Spring AI + Spring Security JWT + JPA
├── frontend/             # React + Vite + TypeScript + Tailwind CSS + Recharts (User & Admin Web Portals)
└── mobile/               # React Native (Expo + TypeScript) Mobile App with Native GPS Companion
```

---

## Key Features

1. **Modular JWT Authentication (`ROLE_USER`, `ROLE_ADMIN`)**
   - Registration & Login returning signed JWT tokens (`jjwt 0.12.5`).
   - `auth_provider` & `provider_id` fields ready for future OAuth2/SSO expansion.
2. **AI Tour Planning + Automatic PostgreSQL Fallback**
   - Uses Spring AI `ChatClient` connected to Google Gemini's OpenAI-compatible endpoint (`gemini-2.0-flash`).
   - **Crucial Fallback:** If `GEMINI_API_KEY` is missing, times out (`AI_TIMEOUT_SECONDS`), or fails, `TourPlanningService` automatically triggers `FallbackItineraryService` to generate a structured day-by-day itinerary from `tourist_places` in PostgreSQL.
3. **Real-Time Travel Companion & Alerts**
   - Users log GPS coordinates (`POST /api/tours/{id}/location`) during an active trip.
   - Computes Haversine distance against planned city spots and evaluates schedule delays to generate actionable alerts (`location_logs`).
4. **Hybrid Payment Model (Razorpay India Ready)**
   - **Per-Tour Unlock:** Pay ₹499 (UPI / GPay / PhonePe / Cards) after reviewing a generated itinerary to unlock live tracking & alerts.
   - **Pro Traveler Subscription:** Pay ₹1,499 to unlock all trips automatically.
   - Includes `/api/payments/webhook` and automatic `INCOME` entries in `financial_ledger`.
5. **Protected Admin Portal (`/admin`)**
   - **Balance Sheet & Financial Analytics:** Recharts Bar & Pie charts for Income, Expenses, and Net Profit + form to log manual expenses (Gemini API, hosting, refunds).
   - **User Reporting & Activity Logs:** Registered users, tour counts, GPS check-ins, and `activity_logs`.
   - **Transactions:** Full Razorpay payment history.

---

## Environment Variables

### Backend (`/backend`)
| Variable | Default | Description |
| :--- | :--- | :--- |
| `DB_URL` | `jdbc:postgresql://localhost:5432/tourplanner` | PostgreSQL JDBC URL |
| `DB_USERNAME` | `postgres` | PostgreSQL username |
| `DB_PASSWORD` | `postgres` | PostgreSQL password |
| `GEMINI_API_KEY` | `unconfigured-fallback-mode` | Google Gemini API key (Free Tier works). Leave unset to test rule-based fallback. |
| `GEMINI_MODEL` | `gemini-2.0-flash` | Gemini model ID |
| `AI_TIMEOUT_SECONDS` | `12` | Timeout before automatic fallback triggers |
| `JWT_SECRET` | *(dev default)* | Secret key (32+ chars) for signing JWTs |
| `RAZORPAY_KEY` | `rzp_test_mock_key_12345` | Razorpay Key ID |
| `RAZORPAY_SECRET` | `rzp_test_mock_secret_67890` | Razorpay Key Secret |
| `RAZORPAY_MOCK_MODE` | `true` | Set `false` when using live/test Razorpay signatures |

### Frontend (`/frontend`)
| Variable | Default | Description |
| :--- | :--- | :--- |
| `VITE_API_URL` | `/api` | Backend API base URL (proxied to `http://localhost:8080` in Vite dev) |

---

## Running Locally

### 1. Initialize PostgreSQL Database
```bash
createdb tourplanner
psql -d tourplanner -f database/init.sql
```

### 2. Run the Spring Boot Backend
```bash
cd backend
export DB_URL=jdbc:postgresql://localhost:5432/tourplanner
export DB_USERNAME=postgres
export DB_PASSWORD=postgres
export GEMINI_API_KEY=your_gemini_api_key   # Optional: omit to use PostgreSQL fallback
export JWT_SECRET=YourProductionSecretKeyAtLeast32CharsLong
export RAZORPAY_KEY=rzp_test_xxxxxxxxxx

mvn spring-boot:run
```
Backend runs on `http://localhost:8080`.

### 3. Run the React Web Frontend
```bash
cd frontend
npm install
npm run dev
```
Frontend runs on `http://localhost:5173`.

### 4. Run the React Native Mobile App (Expo)
```bash
cd mobile
npm install
# Optional for physical device: export EXPO_PUBLIC_API_URL=http://<YOUR_LOCAL_IP>:8080/api
npx expo start
```
The mobile app connects directly to the same Spring Boot REST APIs (`http://10.0.2.2:8080/api` on Android emulator, `http://localhost:8080/api` on iOS simulator) and uses `expo-location` for native GPS check-ins.

### 5. Seeded Demo Accounts (`database/init.sql`)
- **Admin Portal (`/admin`):** `admin@tourplanner.ai` / `Admin@123`
- **Traveler:** `arjun@traveler.in` / `User@123`
- **Pro Traveler:** `priya@traveler.in` / `User@123`
