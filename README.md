# MentorConnect

> **Connecting students and early-career professionals with verified local industry mentors across Nashik—plus 24/7 Gemini AI career guidance and a live Admin CMS.**

---

## Overview

**MentorConnect** is a full-stack mentorship and industry networking platform built for Nashik's local ecosystem. Students can discover verified practitioners across 8 core industries, join field communities, schedule 1-on-1 sessions, chat with an AI Industry Mentor powered by Google Gemini, and track courses. Administrators manage user approvals, session moderation, audit logs, and live website content from a dedicated Admin Control Portal.

---

## Key Features

- **80+ Pre-Seeded Industry Mentors (8 Fields × 10 Mentors)**  
  Covers **Software**, **Agriculture**, **Mechanical**, **Design**, **Marketing**, **Finance**, **Healthcare**, and **Civil** with realistic profiles, skills, ratings, and experience.
- **Gemini AI Industry Mentor (`/ai-mentor`)**  
  Interactive career mentor backed by Google Gemini (`POST /api/ai-mentor/chat`) with industry-specific context, starter prompts, conversation history, and graceful local fallback.
- **Admin Control Portal & Live CMS (`/#/admin`)**  
  Dedicated admin gateway (`/admin` → `/admin/dashboard`) with user/mentor approval workflows, session moderation, audit logging, and a **Content Management System (CMS)** to update the public hero copy, announcement banner, and FAQs live.
- **Flexible Authentication**  
  Email + password sign-in, Google OAuth (`@react` + Google Identity Services), and email/phone OTP verification for new sign-ups.
- **Communities, Courses, Meetings & Messaging**  
  Field-based communities, mentor-led courses, 1-on-1 session scheduling, ratings, leaderboard, and direct messaging.
- **Bilingual Support**  
  Instant **English / मराठी** language toggle across the platform.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 18, TypeScript, Vite, Tailwind CSS, shadcn/ui, React Query, React Router (`HashRouter`) |
| **Backend** | Node.js, Express, MongoDB, Mongoose, JWT, Helmet, Express Validator |
| **AI & Auth** | Google Gemini API, Google OAuth 2.0 (GIS), Nodemailer (SMTP OTP), Firebase Phone Auth |
| **Deployment** | Vercel (Frontend via `vercel.json`) · Render (Backend via `render.yaml`) |

---

## Project Structure

```text
Local-Industry-Connect/
├── public/                 # Static assets & custom SVG favicon
├── src/
│   ├── components/         # UI primitives, layout, auth & mentor cards
│   ├── lib/                # API client, contexts (Auth, Mentors, Sessions, Messages), i18n
│   └── pages/              # Landing, Auth, Student/Mentor dashboards, AI Mentor, Admin Portal & CMS
├── server/
│   ├── config/             # MongoDB & environment configuration
│   ├── controllers/        # Auth, Users, CMS, AI Mentor, Sessions, Communities, Courses
│   ├── middleware/         # JWT protection, admin guard, file uploads, validation
│   ├── models/             # Mongoose schemas (User, CmsContent, Session, AuditLog, etc.)
│   ├── routes/             # Express REST API routes (/api/*)
│   ├── seed/               # Idempotent 80-mentor database seeder
│   └── server.js           # Express app entry point
├── render.yaml             # Render backend deployment blueprint
└── vercel.json             # Vercel SPA routing config
```

---

## Local Development Setup

### 1. Prerequisites
- **Node.js** 18+
- **MongoDB** running locally (`mongodb://localhost:27017/mentorconnect`) or a MongoDB Atlas URI

### 2. Backend Setup
```bash
cd server
npm install
cp .env.example .env
```
Configure `server/.env` with your `MONGO_URI`, `JWT_SECRET`, `GEMINI_API_KEY`, `GOOGLE_CLIENT_ID`, and `GOOGLE_CLIENT_SECRET`, then start the API server:
```bash
npm start
```
> On startup, the server automatically seeds **10 mentors per industry (80 total)** if they are not already present.

### 3. Frontend Setup
```bash
npm install
npm run dev
```
Open **http://localhost:8080/#/** in your browser.

---

## Key Routes

| Route | Purpose |
| :--- | :--- |
| `/#/` | Public website (CMS-controlled hero, announcement banner, industries & FAQs) |
| `/#/login` | Student, Mentor & Coordinator sign-in / sign-up (Email + Google OAuth) |
| `/#/dashboard` | Student home dashboard |
| `/#/student/explore` | Search & filter mentors across all 8 industries |
| `/#/ai-mentor` | 24/7 Gemini AI Industry Mentor |
| `/#/admin` | Separate Admin Control Portal & CMS |

---

## Deployment

### Backend on Render
1. Connect this repository on [Render](https://render.com) using **New Blueprint** (`render.yaml`) or a **Web Service** with `Root Directory = server`, `Build = npm install`, `Start = npm start`.
2. Add environment variables in Render: `MONGO_URI`, `JWT_SECRET`, `CORS_ORIGIN`, `GEMINI_API_KEY`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`.

### Frontend on Vercel
1. Import this repository on [Vercel](https://vercel.com) (Framework: **Vite**, Build: `npm run build`, Output: `dist`).
2. Add environment variable:
   ```env
   VITE_API_URL=https://<your-render-service>.onrender.com/api
   ```
3. Add your Vercel domain to **Authorized JavaScript origins** in Google Cloud Console for OAuth.
