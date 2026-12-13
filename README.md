# Focusa 🎯

A modern full-stack productivity web application designed for focused study sessions, task management, real-time study groups, and deep focus analytics.

[Run locally](#-getting-started) · [API overview](#-api-overview)

---

## ✨ Features

- **⏱️ Today (Focus Timer)**: Pomodoro-style customizable focus timer with session logs, breaks, and subject tracking.
- **📋 Tasks**: Create, edit, and organize daily tasks linked directly to study subjects.
- **👥 Study Groups**: Create or join study rooms with real-time participant status and active session sharing powered by WebSockets.
- **📊 Analysis & Insights**: Comprehensive productivity metrics featuring activity heatmaps, daily/weekly focus charts, streaks, and subject distributions.
- **👤 Profile & Settings**: Personalize your focus parameters, goals, and account details.

---

## 🛠️ Tech Stack

### Frontend (Client)
- **Framework**: React 18, Vite
- **Routing**: React Router DOM
- **Real-Time Communication**: Socket.io-client
- **Styling**: Vanilla CSS with modern design tokens and dark mode support

### Backend (Server)
- **Runtime**: Node.js
- **Framework**: Express 5
- **Database**: MongoDB with Mongoose
- **Real-Time Communication**: Socket.io
- **Authentication**: JSON Web Tokens (JWT) & bcrypt
- **Environment**: dotenv

---

## 📁 Project Structure

```
focusa-app/
├── client/                  # React + Vite frontend
│   ├── public/              # Static public assets
│   └── src/
│       ├── components/      # Reusable UI (Sidebar, Heatmap, ProtectedRoute, etc.)
│       ├── pages/           # Views (Today, Tasks, Groups, Analysis, Profile, Login/Register)
│       ├── styles/          # Design tokens and global CSS
│       ├── lib/             # API client & utility functions
│       ├── App.jsx          # Route configurations
│       └── main.jsx         # App entry point
├── server/                  # Express + Socket.IO backend
│   ├── controllers/         # Request handling logic (sessions, analysis, groups, tasks)
│   ├── middleware/          # JWT authentication middleware
│   ├── models/              # Mongoose models (User, FocusSession, Task, Group, etc.)
│   ├── routes/              # Express API route endpoints
│   ├── scripts/             # Data population & utility scripts (e.g. seedFakeData.js)
│   ├── socket.js            # Socket.io connection and real-time event handlers
│   └── index.js             # Server setup & DB connection
└── package.json             # Root package config
```

---

## 🚀 Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) (v18 or higher recommended)
- [MongoDB](https://www.mongodb.com/) (local instance or MongoDB Atlas URI)

### 1. Clone the Repository

```bash
git clone https://github.com/KillerMeritus/focusa-app.git
cd focusa-app
```

### 2. Configure the Backend

Navigate to the `server` directory and install dependencies:

```bash
cd server
npm install
```

Create a `.env` file in the `server` folder:

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret_key
```

Start the backend server:

```bash
node index.js
```

### 3. Configure the Frontend

In a new terminal window, navigate to the `client` directory:

```bash
cd client
npm install
npm run dev
```

The frontend application will run locally at `http://localhost:5173`.

---

## 📡 API Overview

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/users/register` | Register new user account |
| `POST` | `/api/users/login` | Log in and receive JWT token |
| `GET` / `POST` | `/api/sessions` | Fetch / create focus sessions |
| `GET` / `POST` | `/api/tasks` | Fetch / create tasks |
| `GET` / `POST` | `/api/subjects` | Fetch / create study subjects |
| `GET` / `POST` | `/api/groups` | List / create study groups |
| `GET` | `/api/analysis` | Fetch aggregated analytics and heatmap stats |

---

## 🧪 Testing with Mock Data

To quickly explore the **Analysis** page and charts without logging hundreds of sessions manually, run the built-in seed script:

```bash
cd server
node scripts/seedFakeData.js
```

---

## 📄 License

This project is licensed under the MIT License.
