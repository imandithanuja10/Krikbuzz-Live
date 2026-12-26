
# 🏏 Krikbuzz Live

**A Real-Time Cricket Experience Platform**

Krikbuzz Live is a full-stack cricket platform designed to bring fans closer to the game through live score updates, ball-by-ball commentary, match predictions, leaderboards, fan discussions, and match intelligence.

## 🚀 Live Demo

- **Frontend:** https://krikbuzz-live-ashy.vercel.app/
- **Backend:** https://krikbuzz-backend-x76q.onrender.com
- **GitHub:** https://github.com/imandithanuja10/Krikbuzz-Live

## ✨ Features

- **Live Match Centre:** Live scoreboard displaying runs, wickets, overs, and run rate.
- **Ball-by-Ball Feed:** Delivery updates using WebSockets.
- **Match Simulator:** Automatically generates deliveries for a continuous demo T20 match.
- **Prediction Arena:** Predict next-over scoring buckets and earn points.
- **Leaderboard:** Displays prediction scores and rankings.
- **FanVerse Chat:** Match discussions with message validation, moderation rules, and rate limiting.
- **Ask KRIK AI:** Answers supported questions using stored match statistics.
- **Responsive UI:** Mobile-friendly cricket dashboard.
- **Authentication:** User registration and login using JWT and bcrypt.
- **Admin Controls:** Protected simulator management endpoints.

## 🛠️ Tech Stack

| Layer | Technologies |
|---|---|
| Frontend | React, Vite, Tailwind CSS |
| Backend | Node.js, Express.js |
| Database | MongoDB, Mongoose |
| Authentication | JWT, bcrypt |
| Real-time | WebSockets (`ws`) |
| Charts | Recharts |
| Icons | Lucide React |
| Deployment | Vercel, Render |

## 📁 Project Structure

```text
Krikbuzz-Live/
├── backend/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── services/
│   ├── .env.example
│   ├── server.js
│   ├── test-websocket.mjs
│   └── test-demo-ws.mjs
├── frontend/
│   ├── public/
│   └── src/
│       ├── App.jsx
│       ├── App.css
│       └── index.css
├── ARCHITECTURE.md
├── README.md
└── .gitignore
```

## ⚙️ Run Locally

### Prerequisites

- Node.js and npm
- MongoDB Atlas account or local MongoDB
- Git

### 1. Clone the repository

```bash
git clone https://github.com/imandithanuja10/Krikbuzz-Live.git
cd Krikbuzz-Live
```

### 2. Configure the backend

```bash
cd backend
npm install
```

Create a `.env` file inside the `backend/` directory using `.env.example` as a reference.

Required environment variables:

```env
PORT=5000
CLIENT_URL=http://localhost:5173
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_private_jwt_secret
GEMINI_API_KEY=your_gemini_api_key
```

Replace the placeholder values with your own configuration. Never commit actual secrets.

Start the backend:

```bash
npm run dev
```

Backend runs at:

`http://localhost:5000`

### 3. Configure the frontend

Open another terminal:

```bash
cd frontend
npm install
```

Create a frontend `.env` file with:

```env
VITE_API_URL=http://localhost:5000
```

Start the frontend:

```bash
npm run dev
```

Open:

`http://localhost:5173`

## 🔌 Core API Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/health` | Server health |
| POST | `/api/auth/signup` | Register a user |
| POST | `/api/auth/login` | Authenticate a user |
| GET | `/api/matches` | List matches |
| GET | `/api/matches/:id/balls?since=0` | Retrieve ball history |
| POST | `/api/matches/:id/predictions` | Submit a prediction |
| GET | `/api/matches/:id/leaderboard` | View leaderboard |
| POST | `/api/matches/:id/chat` | Send a chat message |
| POST | `/api/matches/:id/ask` | Ask a match-related question |

## 🔄 WebSocket

Connection format:

```text
/ws?matchId=<matchId>&since=<lastSequence>
```

The WebSocket service supports:

- Live ball broadcasts.
- Match-specific subscriptions.
- Sequence-based replay of missed events after reconnecting.

## 🧪 Testing

Run the tests from the backend directory.

### 1. Demo WebSocket Test

```bash
node test-demo-ws.mjs
```

Verifies the demo match WebSocket connection and ball delivery.

### 2. WebSocket Replay and Multi-client Test

```bash
node test-websocket.mjs
```

Tests:

- Reconnect and missed-ball replay.
- Ordered sequence delivery.
- 50 simultaneous WebSocket clients receiving live ball updates.

### Additional Validation

- Frontend production build.
- Backend dependency security audit.
- Demo match API testing.
- Chat message validation and rate-limit testing.

## 📋 Feature Status

| Feature | Status |
|---|---|
| User authentication | Implemented |
| Live scoreboard | Implemented |
| Demo match simulator | Implemented |
| Ball-by-ball WebSocket updates | Implemented |
| Reconnect replay | Implemented |
| Predictions | Implemented |
| Leaderboard | Implemented |
| Fan chat | Implemented |
| Chat rate limiting | Implemented |
| Ask KRIK AI | Data-driven responses implemented |
| Gemini commentary | Optional integration; API availability required |
| External live cricket feed | Not integrated |

## 🤖 AI Usage Log

AI tools were used during development to assist with implementation, debugging, code review, and documentation.

- **AI-assisted development:** Used for planning, implementation guidance, debugging, and reviewing application components.
- **Gemini integration:** Optional commentary integration is available through environment configuration.
- **Fallback behaviour:** Rule-based commentary and data-driven match answers keep the demo functional when external AI services are unavailable.
- **Chat moderation:** Uses application-level validation and moderation rules, not a dedicated AI moderation model.

AI-generated suggestions were reviewed and tested during development.

## 🔐 Test Login

1. Open the deployed frontend.
2. Register a new account using the signup page.
3. Log in using the registered credentials.
4. Use the application as a fan.
5. Admin-only simulator controls require an account with the admin role.

No private test credentials or production secrets are included in this repository.

## 🏗️ Architecture

See [ARCHITECTURE.md](ARCHITECTURE.md) for:

- System architecture diagram.
- Component responsibilities.
- Data flow.
- Data storage overview.
- Design decisions and trade-offs.
- Current limitations.

## ⚠️ Project Scope and Limitations

- The current match is driven by a demo simulator and is not connected to an external live cricket data provider.
- Gemini features depend on API availability and quota.
- Ask KRIK AI currently uses data-driven responses for supported match questions.
- Chat moderation uses application-level rules.
- The deployed backend uses a free-tier hosting service, which may sleep when inactive. Uninterrupted availability is not guaranteed.

## 👩‍💻 Author

**Thanuja Imandi**

GitHub: [@imandithanuja10](https://github.com/imandithanuja10)

---

**Built with passion for cricket and technology.**
