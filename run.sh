#!/bin/bash

# Find absolute project root path (stores/)
PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

# Function to clean up background servers on exit
cleanup() {
    echo ""
    echo "Stopping servers..."
    kill $BACKEND_PID $FRONTEND_PID 2>/dev/null
    exit
}
trap cleanup INT TERM

echo "============================================="
echo "   Starting Wholesale Stores Panel"
echo "============================================="

# 1. Start Backend (Uvicorn) on Port 8005
echo "Starting Backend on http://localhost:8005..."
cd "$PROJECT_ROOT/backend"
if [ -d "venv" ]; then
    source venv/bin/activate
fi
uvicorn app.main:app --reload --port 8005 &
BACKEND_PID=$!

# 2. Start Frontend (Next.js) on Port 3005
echo "Starting Frontend on http://localhost:3005..."
cd "$PROJECT_ROOT/frontend"
npm run dev &
FRONTEND_PID=$!

echo "---------------------------------------------"
echo "Both services are running!"
echo "Press [Ctrl + C] to stop both servers at once."
echo "---------------------------------------------"

# Keep the script running to monitor background tasks
wait
