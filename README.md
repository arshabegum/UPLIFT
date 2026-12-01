# UPLIFT – AI-Powered Employee Growth and Personal Companion Platform

UPLIFT is a full-stack SaaS web application built for employees to manage daily productivity, continuous skill development, learning credits and streaks, personal memories, technical notes, and AI-assisted guidance in one unified platform.

---

## Core Modules

1. **Employee Dashboard (`/dashboard`)**
   - **Work & Learning Progress**: Manage assigned work tasks, track learning activities, and visualize skill proficiency bars.
   - **Learning Credits & Achievements**: Configurable credits awarded automatically upon completing learning activities and assessments (`CreditTransaction` ledger + unlocked achievement badges).
   - **Learning Streak & Weekly Analytics**: Consecutive-day streak tracking, missed-day resets, 7-day activity calendar, and Recharts bar chart of learning minutes and credits.
   - **Daily Motivation**: One motivational quote per employee per calendar day, persisted in MongoDB across page refreshes.
   - **Daily To-Do List**: Date-organized task CRUD with priorities, completion summaries, and instant toggles.

2. **Digital Personal Diary (`/diary`)**
   - Warm, personal journal layout visually distinct from task management.
   - Six categories: `Appreciation`, `Achievements`, `Project Milestones`, `Learning Experiences`, `Personal Memories`, `Other`.
   - Multiple image uploads per entry (Cloudinary when configured, with automatic local disk fallback in `server/uploads/diary/`) and individual image removal.
   - Chronological browsing, category filtering, detail modal, edit, and delete.

3. **Digital Notes / Work Notebook (`/notes`)**
   - Clean, distraction-free two-pane technical notebook.
   - Create, edit, save, pin, tag, delete, and search notes by keyword across titles, content, and tags.
   - Displays creation and last-modified timestamps.

4. **AI Personal Companion (`/companion`)**
   - Powered by a configurable real Large Language Model API (`gemini`, `openai`, `groq`, `openrouter`, or any OpenAI-compatible `custom` endpoint).
   - Customizable companion name and conversation tone saved per employee in MongoDB.
   - Intent-aware system prompting supporting both friendly personal check-ins and technical assistance.
   - Persistent multi-conversation history, loading indicators, and graceful error handling.

5. **Authentication & Security (`/login`, `/register`, `/forgot-password`, `/settings`)**
   - Employee registration, login, JWT authentication, and bcrypt password hashing.
   - Secure password recovery flow (`POST /api/auth/forgot-password` + `POST /api/auth/reset-password`).
   - Employee profile settings and password change.
   - Strict per-employee data isolation on every protected endpoint (server always derives `employeeId` from the verified JWT).

---

## Technology Stack

- **Frontend**: React 18, TypeScript, Tailwind CSS, React Router, Lucide React, Recharts, Axios
- **Backend**: Node.js, Express.js, TypeScript, JWT, bcrypt, Multer, Zod, Nodemailer
- **Database**: MongoDB with Mongoose
- **Image Storage**: Cloudinary (optional; automatic local disk fallback when unconfigured)
- **AI Integration**: Server-side LLM integration (Gemini / OpenAI / Groq / OpenRouter / Custom)
- **Testing**: Vitest, Supertest, MongoDB Memory Server

---

## Project Structure

```text
UPLIFT/
├── client/                  # React + TypeScript + Tailwind frontend
│   └── src/
│       ├── components/      # Shared UI & route guards
│       ├── context/         # AuthContext & ToastContext
│       ├── features/        # dashboard/, diary/, notes/, companion/
│       ├── layouts/         # AppLayout (collapsible sidebar & top nav)
│       ├── pages/           # Login, Register, ForgotPassword, ProfileSettings
│       ├── services/        # Axios API client
│       └── types/           # Shared TypeScript interfaces
├── server/                  # Node.js + Express + Mongoose backend
│   └── src/
│       ├── config/          # env, database, learningConfig
│       ├── controllers/     # auth, dashboard, diary, notes, companion
│       ├── middleware/      # requireAuth, uploadMiddleware, errorHandler
│       ├── models/          # 14 Mongoose schemas
│       ├── routes/          # Express route modules
│       ├── scripts/         # Optional seed script
│       ├── services/        # learning, motivation, imageStorage, email, ai
│       ├── tests/           # Integration tests
│       ├── utils/           # AppError, dateUtils
│       └── validators/      # Zod request validation schemas
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

---

## Environment Variables

Copy `.env.example` to `.env` (at the repository root or `server/.env`) and configure:

| Variable | Required | Description |
| --- | --- | --- |
| `PORT` | No (default `5000`) | Backend Express server port |
| `NODE_ENV` | No (default `development`) | `development` or `production` |
| `CLIENT_URL` | Yes | Frontend URL for CORS (e.g. `http://localhost:5173`) |
| `MONGODB_URI` | Yes | MongoDB connection URI (local or MongoDB Atlas) |
| `JWT_SECRET` | Yes | Strong secret key for signing JWT tokens |
| `JWT_EXPIRES_IN` | No (default `7d`) | JWT token expiration |
| `AI_PROVIDER` | Yes for AI | `gemini`, `openai`, `groq`, `openrouter`, or `custom` |
| `AI_API_KEY` | Yes for AI | Secret API key for the selected LLM provider |
| `AI_MODEL` | Yes for AI | Model name (e.g. `gemini-2.5-flash`, `gpt-4o-mini`) |
| `AI_BASE_URL` | Optional | Custom endpoint URL (for `custom` or proxy endpoints) |
| `CLOUDINARY_CLOUD_NAME` | Optional | Cloudinary cloud name (falls back to local disk if omitted) |
| `CLOUDINARY_API_KEY` | Optional | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Optional | Cloudinary API secret |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_USER` / `SMTP_PASS` | Optional | SMTP credentials for sending password reset emails |
| `CREDITS_LEARNING_TASK` / `CREDITS_ASSESSMENT` / `CREDITS_COURSE` / `CREDITS_PRACTICE` | Optional | Configurable default learning credit rewards |

---

## Local Installation & Running

1. **Install dependencies**
   ```bash
   npm run install:all
   ```

2. **Configure environment**
   ```bash
   cp .env.example .env
   ```
   Update `MONGODB_URI`, `JWT_SECRET`, and `AI_API_KEY` in `.env`.

3. **Ensure MongoDB is running**
   Start your local MongoDB instance (`mongod`) or point `MONGODB_URI` to a MongoDB Atlas cluster.

4. **Run both backend and frontend in development mode**
   ```bash
   npm run dev
   ```
   - Frontend: `http://localhost:5173`
   - Backend API: `http://localhost:5000/api`

5. **Optional: Seed a demo employee account**
   ```bash
   npm run seed
   ```
   Creates demo account `alex.mercer@uplift.dev` / `Uplift@2026`.

6. **Run automated integration tests & production builds**
   ```bash
   npm test
   npm run build
   ```
