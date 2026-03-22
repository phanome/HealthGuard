#!/bin/bash
echo "Starting Health Guard Servers..."

# Kill existing processes on these ports to prevent EADDRINUSE
echo "Cleaning up old processes..."
lsof -ti :8080 | xargs kill -9 2>/dev/null || true
lsof -ti :5500 | xargs kill -9 2>/dev/null || true
lsof -ti :5173 | xargs kill -9 2>/dev/null || true

# 1. Start Python AI Server
echo "-> Starting Python FastAPI (port 5500)..."
cd Server
# Create venv if missing
if [ ! -d ".venv" ]; then
    python3 -m venv .venv
fi
source .venv/bin/activate
pip install -r requirements.txt
python3 server.py &
PYTHON_PID=$!
cd ..

# 2. Start Node.js Backend
echo "-> Starting Node Express (port 8080)..."
cd Health_Gaurd-Backend
npm install
npm run dev &
NODE_PID=$!
cd ..

# 3. Start React Frontend
echo "-> Starting React Frontend (port 5173)..."
cd Health_Gaurd-Frontend
npm install
npm run dev &
REACT_PID=$!
cd ..

echo " "
echo "====================================="
echo "✅ All servers started successfully!"
echo "🐍 Python FastAPI : http://localhost:5500"
echo "🟢 Node Express   : http://localhost:8080"
echo "⚛️  React Frontend : http://localhost:5173"
echo "====================================="
echo "Press Ctrl+C to gracefully stop all servers"

# Trap Ctrl+C (SIGINT) to kill all background processes
trap "echo 'Stopping all servers...'; kill $PYTHON_PID $NODE_PID $REACT_PID; exit" SIGINT

# Wait indefinitely until interrupted
wait
