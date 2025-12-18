# 🎓 AI-Powered Adaptive Learning System

A full-stack adaptive learning platform that uses **Gemini AI** and **Machine Learning** to personalize education in real-time.

## 🌟 Features

- **AI-Powered Tutor**: Gemini generates explanations tailored to your struggle level
- **Real-Time Risk Detection**: ML algorithms predict when students need help
- **Adaptive Content**: Lessons automatically adjust difficulty based on performance
- **Secure Authentication**: Supabase Auth with Row Level Security
- **Beautiful UI**: Glassmorphic design with dark/light theme toggle

## 🏗️ Tech Stack

### Backend
- **FastAPI** (Python) – REST API
- **Gemini AI** – Content generation
- **Scikit-learn** – Risk prediction
- **Supabase** – PostgreSQL database with RLS

### Frontend
- **React 18** + **TypeScript**
- **Vite** – Fast build tool
- **Tailwind CSS** – Utility-first styling
- **React Router** – Client-side routing
- **Supabase JS** – Authentication & data fetching

## 🚀 Quick Start

### Prerequisites
- Python 3.10+
- Node.js 18+
- Supabase account
- Gemini API key

### 1. Database Setup

1. Go to [Supabase Dashboard](https://supabase.com/dashboard)
2. Create a new project (or use existing: `ptltgkqhbkkgonifgydn`)
3. Go to **SQL Editor** → **New Query**
4. Copy and run: `backend/db/security_policies.sql`

This creates tables, RLS policies, and an auth trigger that auto-creates student profiles.

### 2. Backend Setup

```bash
cd backend
python -m venv venv
.\venv\Scripts\activate  # Windows
source venv/bin/activate  # Mac/Linux

pip install -r requirements.txt

# Create .env file
echo "GEMINI_API_KEY=your-key-here" > .env

# Run server
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

### 3. Frontend Setup

```bash
cd frontend
npm install

# Create .env file
echo "VITE_SUPABASE_URL=https://ptltgkqhbkkgonifgydn.supabase.co" > .env
echo "VITE_SUPABASE_ANON_KEY=your-anon-key" >> .env

# Run dev server
npm run dev
```

Visit `http://localhost:5173`

## 📁 Project Structure

```
adaptive-learning/
├── backend/
│   ├── app/
│   │   ├── main.py           # FastAPI app + routes
│   │   ├── models.py         # Pydantic schemas
│   │   ├── services/
│   │   │   ├── gemini.py     # AI tutor logic
│   │   │   └── predictor.py  # Risk detection ML
│   │   └── mock_data.py      # Dev fallbacks
│   ├── db/
│   │   └── security_policies.sql  # Supabase RLS
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── pages/
│   │   │   ├── Landing.tsx   # Public homepage
│   │   │   ├── Login.tsx     # Auth
│   │   │   ├── Signup.tsx
│   │   │   ├── Home.tsx      # Dashboard (protected)
│   │   │   └── StudyRoom.tsx # AI tutor interface
│   │   ├── components/
│   │   │   ├── DashboardLayout.tsx
│   │   │   ├── Sidebar.tsx
│   │   │   └── ProtectedRoute.tsx
│   │   ├── context/
│   │   │   ├── AuthContext.tsx
│   │   │   └── ThemeContext.tsx
│   │   └── lib/
│   │       └── supabase.ts   # DB client
│   └── package.json
└── README.md
```

## 🧪 Testing

```bash
cd backend
pip install pytest httpx
python -m pytest tests/ -v
```

## 📚 Key Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/` | Health check |
| GET | `/api/student/status` | Mock student data |
| POST | `/api/ai/generate` | Generate adaptive lesson |
| POST | `/api/ai/explain` | Get struggle-aware explanation |

## 🔐 Security

- ✅ CORS restricted to localhost origins
- ✅ Row Level Security on all Supabase tables
- ✅ JWT-based authentication via Supabase Auth
- ✅ API keys stored in environment variables

## 🎨 UI Features

- **Landing Page**: Marketing homepage with features
- **Dashboard**: Risk meter, course progress, gamification stats
- **Study Room**: Brain power slider + typewriter AI output
- **Theme Toggle**: Seamless dark/light mode switch

## 📖 Documentation

See [DEPLOYMENT.md](./DEPLOYMENT.md) for production deployment guide.

## 🤝 Contributing

This is a hackathon/demo project. For production use:
- Add proper error boundaries
- Implement rate limiting
- Add comprehensive tests
- Set up CI/CD pipeline

## 📄 License

MIT License - feel free to use for learning/hackathons!


