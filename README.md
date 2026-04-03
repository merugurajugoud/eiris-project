# EIRIS — Explainable Interview Rejection Inference System

## Stack
- Frontend: React + Vite + Tailwind CSS + React Router
- Backend: Node.js + Express + MongoDB + JWT + bcrypt

## Setup

### Backend
```bash
cd backend
# .env is already configured
npm install
npm run dev
```

### Frontend
```bash
cd frontend
npm install
npm run dev
```

- Frontend: http://localhost:3000
- Backend:  http://localhost:5000

## Features
- JWT authentication (register / login / protected routes)
- Passwords hashed with bcrypt
- Rule-based inference engine (experience, skills, education, interview score)
- Explainable rejection reasons per candidate
- Protected dashboard — requires login
