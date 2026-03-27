#!/bin/bash
# Start only the FastAPI backend (no venv — installs globally, works on Windows too)
set -e
ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT_DIR/backend"

if [ ! -f ".env" ]; then
  cp .env.example .env 2>/dev/null || true
  echo "⚠  Created .env — please add your HEYGEN_API_KEY"
fi

echo "Installing/updating Python dependencies..."
pip install -r requirements.txt --quiet

echo ""
echo "Starting EchoReel backend at http://localhost:8000"
echo "API docs at http://localhost:8000/docs"
uvicorn main:app --reload --host 0.0.0.0 --port 8000
