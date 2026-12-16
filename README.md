# LeadPulse

AI-powered B2B lead enrichment and cold outreach Kanban CRM built with **React + Vite + Tailwind CSS**, **Node.js + Express**, **Google Gemini API**, and **Supabase PostgreSQL**.

## Features
- **Real URL Scraping & Gemini Enrichment (`POST /api/enrich`)**: Fetches target company URLs (with redirects, browser User-Agent, and 8s timeout), extracts readable text, and uses Gemini (`gemini-2.5-flash` with `gemini-3.5-flash-lite` fallback) to generate structured company intelligence (`companyName`, `industry`, `summary`, `fitScore`, `subjectLine`, `coldEmail`).
- **Supabase Persistence (`GET /api/leads`, `PATCH /api/leads/:id`, `DELETE /api/leads/:id`)**: All leads, edits, and Kanban stage transitions persist to `public.leads`.
- **Interactive Kanban CRM**: Drag-and-drop cards between `New Lead`, `Email Sent`, `Replied`, and `Meeting Booked`, filter by search query or minimum Fit Score, edit emails in a modal, copy or launch in your email client (`mailto:`), upload target URLs via `.csv`, and export all leads to CSV.

---

## 1. Supabase Setup
Run [`backend/schema.sql`](./backend/schema.sql) in your Supabase **SQL Editor** to create the `public.leads` table.

---

## 2. Local Development

### Backend
```bash
cd backend
cp .env.example .env
# Fill in GEMINI_API_KEY, SUPABASE_URL, SUPABASE_SERVICE_KEY
npm install
npm run dev
```

### Frontend
```bash
cd frontend
cp .env.example .env
# Optional: set VITE_API_URL (defaults to http://localhost:5000)
npm install
npm run dev
```

Open http://localhost:5173 in your browser.

---

## 3. Production Deployment

### Backend (Render / Railway / Fly.io)
- **Root Directory**: `backend`
- **Build Command**: `npm install`
- **Start Command**: `npm start`
- **Environment Variables**:
  - `PORT`: `5000` (or platform-assigned)
  - `GEMINI_API_KEY`: Your Google AI Studio key
  - `SUPABASE_URL`: Your Supabase project URL
  - `SUPABASE_SERVICE_KEY`: Your Supabase `service_role` key
  - `CORS_ORIGIN`: Your deployed frontend URL (e.g. `https://leadpulse.vercel.app`)

### Frontend (Vercel / Netlify)
- **Root Directory**: `frontend`
- **Build Command**: `npm run build`
- **Output Directory**: `dist`
- **Environment Variables**:
  - `VITE_API_URL`: Your deployed backend URL (e.g. `https://leadpulse-api.onrender.com`)
