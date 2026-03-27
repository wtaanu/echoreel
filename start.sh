#!/bin/bash
# ─────────────────────────────────────────────────────────────────────────────
# EchoReel — Start Script
# Starts both the FastAPI backend and React frontend
# ─────────────────────────────────────────────────────────────────────────────

set -e

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BACKEND_DIR="$ROOT_DIR/backend"
FRONTEND_DIR="$ROOT_DIR/frontend"

GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

echo -e "${BLUE}"
echo "  ███████╗ ██████╗██╗  ██╗ ██████╗ ██████╗ ███████╗███████╗██╗     "
echo "  ██╔════╝██╔════╝██║  ██║██╔═══██╗██╔══██╗██╔════╝██╔════╝██║     "
echo "  █████╗  ██║     ███████║██║   ██║██████╔╝█████╗  █████╗  ██║     "
echo "  ██╔══╝  ██║     ██╔══██║██║   ██║██╔══██╗██╔══╝  ██╔══╝  ██║     "
echo "  ███████╗╚██████╗██║  ██║╚██████╔╝██║  ██║███████╗███████╗███████╗ "
echo "  ╚══════╝ ╚═════╝╚═╝  ╚═╝ ╚═════╝ ╚═╝  ╚═╝╚══════╝╚══════╝╚══════╝"
echo -e "${NC}"
echo -e "${GREEN}  AI Voice & Video Studio — Starting up...${NC}"
echo ""

# ── Check .env ────────────────────────────────────────────────────────────────
if [ ! -f "$BACKEND_DIR/.env" ]; then
  echo -e "${YELLOW}⚠ No .env found. Copying from .env.example...${NC}"
  cp "$BACKEND_DIR/.env.example" "$BACKEND_DIR/.env"
  echo -e "${YELLOW}  → Edit backend/.env and add your HEYGEN_API_KEY${NC}"
  echo ""
fi

# ── Check ffmpeg ──────────────────────────────────────────────────────────────
if ! command -v ffmpeg &>/dev/null; then
  echo -e "${RED}✗ ffmpeg not found. Install it:${NC}"
  echo "  Ubuntu/Debian: sudo apt-get install ffmpeg"
  echo "  macOS:         brew install ffmpeg"
  echo "  Windows:       https://ffmpeg.org/download.html"
  exit 1
fi

# ── Backend Setup ─────────────────────────────────────────────────────────────
echo -e "${BLUE}[1/4] Setting up Python backend...${NC}"
cd "$BACKEND_DIR"

if [ ! -d "venv" ]; then
  echo "  Creating virtual environment..."
  python3 -m venv venv
fi

source venv/bin/activate
echo "  Installing Python dependencies..."
pip install -q -r requirements.txt
deactivate

# ── Frontend Setup ────────────────────────────────────────────────────────────
echo -e "${BLUE}[2/4] Setting up React frontend...${NC}"
cd "$FRONTEND_DIR"

if [ ! -d "node_modules" ]; then
  echo "  Installing npm packages..."
  npm install --legacy-peer-deps
fi

# ── Start Backend ─────────────────────────────────────────────────────────────
echo -e "${BLUE}[3/4] Starting FastAPI backend on port 8000...${NC}"
cd "$BACKEND_DIR"
source venv/bin/activate
uvicorn main:app --reload --host 0.0.0.0 --port 8000 &
BACKEND_PID=$!
deactivate

sleep 2

# ── Start Frontend ────────────────────────────────────────────────────────────
echo -e "${BLUE}[4/4] Starting React frontend on port 5173...${NC}"
cd "$FRONTEND_DIR"
npm run dev &
FRONTEND_PID=$!

echo ""
echo -e "${GREEN}✓ EchoReel is running!${NC}"
echo ""
echo -e "  🌐 Frontend:  ${BLUE}http://localhost:5173${NC}"
echo -e "  🔌 Backend:   ${BLUE}http://localhost:8000${NC}"
echo -e "  📚 API Docs:  ${BLUE}http://localhost:8000/docs${NC}"
echo ""
echo -e "  ${YELLOW}Press Ctrl+C to stop all services${NC}"

# Trap Ctrl+C
cleanup() {
  echo ""
  echo -e "${YELLOW}Stopping services...${NC}"
  kill $BACKEND_PID 2>/dev/null || true
  kill $FRONTEND_PID 2>/dev/null || true
  echo -e "${GREEN}Stopped. Goodbye!${NC}"
  exit 0
}
trap cleanup SIGINT SIGTERM

wait
