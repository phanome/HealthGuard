# HealthGuard AI

HealthGuard is a full-stack, AI-powered health monitoring application. It allows users to securely track their symptoms, receive intelligent lifestyle enhancement plans, and scan medical reports to automatically extract and analyze data. 

## Architecture & Tech Stack

The architecture is split into three robust tiers:
1. **Frontend**: React (Vite) + TailwindCSS
2. **Backend (API & Auth)**: Node.js + Express + MongoDB
3. **AI Engine (OCR & Inference)**: Python + FastAPI + PyTesseract + Groq AI

Start at [server.js](Health_Gaurd-Backend/server.js). The [backend walkthrough](Health_Gaurd-Backend/README.md) traces login, profile history and AI requests from React through Express to MongoDB or Python.

## Getting Started

### 1. Prerequisites
- Node.js (v18+)
- Python (v3.10+)
- Tesseract OCR and Poppler (on macOS run `brew install tesseract poppler`)
- MongoDB Database (Local or Atlas)
- Groq API key

### 2. Environment Setup
Copy the `.env.example` files in each sub-directory to `.env` and fill in your credentials:

- `Health_Gaurd-Frontend/.env`
- `Health_Gaurd-Backend/.env`
- `Server/.env`

Express needs a working MongoDB connection and a JWT secret before it starts. Set `GROQ_API_KEY` in `Server/.env` or on the Render service `healthguard-ai`. The model is set to `openai/gpt-oss-20b` in `Server/server.py`.

### 3. Running the App
We've provided a simple bash script to boot the entire stack consistently:
```bash
chmod +x start.sh
./start.sh
```

This starts:
- React Frontend on port `5173`
- Node.js Proxy on port `8080`
- Python FastAPI on port `5500`

Press `Ctrl+C` in the terminal to gracefully terminate all 3 apps simultaneously.
