#!/bin/bash
# Start only the React frontend
set -e
ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT_DIR/frontend"

if [ ! -d "node_modules" ]; then
  npm install --legacy-peer-deps
fi

echo "Starting EchoReel frontend at http://localhost:5173"
npm run dev
