\# 🏏 Krikbuzz Live



\*\*A Real-Time Cricket Experience Platform\*\*



Krikbuzz Live is a full-stack cricket platform designed to bring fans closer to the game through live score updates, ball-by-ball commentary, match predictions, leaderboards, fan discussions, and match intelligence.



\## ✨ Features



\- \*\*Live Match Centre\*\* – Live scoreboard, runs, wickets, overs and run rate.

\- \*\*Ball-by-Ball Feed\*\* – Real-time delivery updates using WebSockets.

\- \*\*Match Simulator\*\* – Demo T20 match simulation.

\- \*\*Prediction Arena\*\* – Predict next-over scoring buckets and earn points.

\- \*\*Leaderboard\*\* – Track prediction scores and rankings.

\- \*\*FanVerse Chat\*\* – Match discussions with message rate limiting and moderation.

\- \*\*Ask KRIK AI\*\* – Ask questions about match statistics using stored match data.

\- \*\*Responsive UI\*\* – Mobile-friendly cricket dashboard.



\## 🛠️ Tech Stack



| Layer | Technologies |

|---|---|

| Frontend | React, Vite, Tailwind CSS |

| Backend | Node.js, Express.js |

| Database | MongoDB, Mongoose |

| Authentication | JWT, bcrypt |

| Real-time | WebSockets (`ws`) |

| Charts | Recharts |

| Icons | Lucide React |



\## 📁 Project Structure



```text

Krikbuzz-Live/

├── backend/

│   ├── middleware/

│   ├── models/

│   ├── routes/

│   ├── services/

│   ├── server.js

│   └── test-websocket.mjs

├── frontend/

│   ├── public/

│   └── src/

│       ├── App.jsx

│       ├── App.css

│       └── index.css

└── .gitignore

```



\## 🚀 Run Locally



\### 1. Clone the repository



```bash

git clone https://github.com/imandithanuja10/Krikbuzz-Live.git

cd Krikbuzz-Live

```



\### 2. Start the backend



```bash

cd backend

npm install

```



Create a `.env` file inside `backend/`:



```env

PORT=5000

CLIENT\_URL=http://localhost:5173

MONGODB\_URI=your\_mongodb\_connection\_string

JWT\_SECRET=your\_private\_jwt\_secret

GEMINI\_API\_KEY=your\_gemini\_api\_key

```



Start the backend:



```bash

npm run dev

```



\### 3. Start the frontend



Open another terminal:



```bash

cd frontend

npm install

npm run dev

```



Open `http://localhost:5173` in your browser.



\## 🔌 Core API Endpoints



| Method | Endpoint | Purpose |

|---|---|---|

| GET | `/api/health` | Server health |

| POST | `/api/auth/signup` | Register |

| POST | `/api/auth/login` | Login |

| GET | `/api/matches` | List matches |

| GET | `/api/matches/:id/balls?since=0` | Ball history |

| POST | `/api/matches/:id/predictions` | Submit prediction |

| GET | `/api/matches/:id/leaderboard` | Prediction leaderboard |

| POST | `/api/matches/:id/chat` | Send chat message |

| POST | `/api/matches/:id/ask` | Ask about match |



\### WebSocket



```text

/ws?matchId=<matchId>\&since=<lastSequence>

```



The WebSocket service supports live ball broadcasts and reconnect replay.



\## 🧪 Testing



Run the WebSocket test:



```bash

cd backend

node test-websocket.mjs

```



\## 📌 Project Scope



The current implementation includes a demo cricket match simulator. It is not connected to an external live cricket data provider. Commentary currently has a rule-based fallback; Gemini integration is optional.



\## 👩‍💻 Author



\*\*Thanuja Imandi\*\*



GitHub: \[@imandithanuja10](https://github.com/imandithanuja10)



\---



\*Built with passion for cricket and technology.\*

