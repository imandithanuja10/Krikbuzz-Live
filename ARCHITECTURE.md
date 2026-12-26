

\# Krikbuzz Live — Architecture



\## 1. System Overview



Krikbuzz Live is a full-stack cricket experience platform with a React frontend, Express API, MongoDB persistence, and WebSocket-based live ball updates.



```mermaid

flowchart TD

&#x20;   U\[Fan / Admin] --> FE\[React + Vite Frontend]

&#x20;   FE -->|REST API| API\[Express.js Backend]

&#x20;   FE <-->|WebSocket /ws| WS\[WebSocket Service]

&#x20;   API --> AUTH\[JWT Authentication]

&#x20;   API --> DB\[(MongoDB Atlas)]

&#x20;   SIM\[Demo Match Simulator] --> API

&#x20;   SIM --> DB

&#x20;   SIM --> WS

&#x20;   API --> P\[Predictions and Leaderboard]

&#x20;   API --> CHAT\[Fan Chat and Moderation]

&#x20;   API --> ASK\[Ask KRIK AI]

```



\## 2. Technology Stack



| Layer | Technology |

|---|---|

| Frontend | React, Vite, Tailwind CSS |

| Backend | Node.js, Express.js |

| Database | MongoDB, Mongoose |

| Authentication | JWT, bcrypt |

| Real-time communication | WebSocket (`ws`) |

| Charts | Recharts |

| Deployment | Vercel and Render |



\## 3. Main Components



\### Frontend

\- Displays the match scoreboard and ball-by-ball feed.

\- Provides prediction submission and leaderboard views.

\- Supports fan chat and Ask KRIK AI.

\- Connects to the backend through REST APIs and WebSockets.



\### Backend

\- Handles authentication and authorization.

\- Exposes match, prediction, leaderboard, chat, and question-answering APIs.

\- Runs the demo match simulator.

\- Broadcasts ball updates through WebSockets.



\### Database

MongoDB stores application data, including:

\- User accounts and roles.

\- Match information.

\- Ball-by-ball records.

\- User predictions and scores.

\- Fan chat messages.



\## 4. Data Flow



\### Live Match Updates

1\. The demo simulator generates a delivery.

2\. The delivery is stored in MongoDB.

3\. The WebSocket service broadcasts the ball event.

4\. Connected clients receive the update and refresh match information.



\### Predictions

1\. An authenticated fan submits a prediction.

2\. The backend validates the prediction and its lock period.

3\. The prediction is stored.

4\. Results are evaluated after the relevant over.

5\. The leaderboard reflects earned points.



\### Fan Chat

1\. An authenticated user submits a message.

2\. The backend applies validation, moderation, and rate limiting.

3\. Accepted messages are stored and returned to the client.



\### Ask KRIK AI

The current implementation answers supported match questions using stored match information. It includes a rule-based/data-driven response path. Gemini commentary integration is optional and depends on API availability and configuration.



\## 5. API and WebSocket



Important REST API routes:



\- `/api/auth`

\- `/api/matches`

\- `/api/matches/:id/balls`

\- `/api/matches/:id/predictions`

\- `/api/matches/:id/leaderboard`

\- `/api/matches/:id/chat`

\- `/api/matches/:id/ask`



WebSocket connection:



`/ws?matchId=<matchId>\&since=<lastSequence>`



The WebSocket service supports ball broadcasts and replay of missed events using sequence information.



\## 6. Design Trade-offs



\- \*\*MongoDB:\*\* Flexible document storage suits match events and user-generated content.

\- \*\*WebSockets:\*\* Provides low-latency updates without repeatedly requesting every ball.

\- \*\*REST APIs:\*\* Keeps authentication, predictions, chat, and other operations straightforward.

\- \*\*Demo simulator:\*\* Enables a continuously running demonstration without depending on an external cricket data provider.

\- \*\*Rule-based fallback:\*\* Keeps match commentary and answers usable when an external AI API is unavailable.

\- \*\*Polling for chat:\*\* Simpler to implement, but less immediate than WebSocket-based chat delivery.



\## 7. Current Limitations



\- The match is simulator-driven, not connected to an external live cricket feed.

\- Gemini functionality depends on API quota and configuration.

\- Chat moderation currently uses application-level rules rather than a dedicated AI moderation service.

\- Render free-tier services may sleep when inactive, so uninterrupted availability is not guaranteed.



